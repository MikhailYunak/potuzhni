import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type {
  LanguageModelMiddleware,
  LanguageModelUsage,
  ProviderMetadata,
} from 'ai';
import { type AgentRole, type BudgetRole, config } from '../config/config.js';

/** A part of a raw model stream (`ai` does not re-export the provider type). */
type StreamPart =
  Awaited<
    ReturnType<
      Parameters<
        NonNullable<LanguageModelMiddleware['wrapStream']>
      >[0]['doStream']
    >
  >['stream'] extends ReadableStream<infer P>
    ? P
    : never;

// Cost and limit accounting for one workflow run. getModel(role, budget) wraps the
// model so every LLM call is checked before it starts and its OpenRouter cost is
// recorded after it ends.
//
// The check runs before each call, so the call that crosses the limit still finishes;
// the next one throws BudgetExceededError. The workflow catches it, saves the run
// state with snapshot(), and can resume later with RunBudget.restore().

export type BudgetKind = 'run' | 'total';

export class BudgetExceededError extends Error {
  constructor(
    readonly kind: BudgetKind,
    readonly used: number,
    readonly limit: number,
  ) {
    super(`Budget exceeded (${kind}): used ${used} of ${limit}`);
    this.name = 'BudgetExceededError';
  }
}

export interface LlmCall {
  role: BudgetRole;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  /** As reported by OpenRouter usage accounting; 0 if the response had no cost. */
  costUsd: number;
  at: string;
}

export interface BudgetSnapshot {
  spentUsd: number;
  calls: LlmCall[];
}

export interface BudgetLimits {
  runUsd: number;
  totalUsd: number;
}

const defaultLimits = (): BudgetLimits => ({
  runUsd: config.budget.runUsd,
  totalUsd: config.budget.totalUsd,
});

/** Spend over all runs, kept in `<stateDir>/spend.json`. */
class TotalSpend {
  constructor(private readonly file: string) {}

  read(): number {
    if (!existsSync(this.file)) return 0;
    const data = JSON.parse(readFileSync(this.file, 'utf8')) as {
      totalUsd?: number;
    };
    return data.totalUsd ?? 0;
  }

  add(usd: number): void {
    if (usd <= 0) return;
    mkdirSync(path.dirname(this.file), { recursive: true });
    const totalUsd = this.read() + usd;
    writeFileSync(
      this.file,
      JSON.stringify(
        { totalUsd, updatedAt: new Date().toISOString() },
        null,
        2,
      ),
    );
  }
}

function costOf(metadata: ProviderMetadata | undefined): number {
  const usage = metadata?.openrouter?.usage as { cost?: unknown } | undefined;
  return typeof usage?.cost === 'number' ? usage.cost : 0;
}

export class RunBudget {
  private readonly state: BudgetSnapshot;
  private readonly total: TotalSpend;

  constructor(
    readonly limits: BudgetLimits = defaultLimits(),
    snapshot?: BudgetSnapshot,
    spendFile: string = config.paths.spendFile,
  ) {
    this.state = snapshot
      ? structuredClone(snapshot)
      : { spentUsd: 0, calls: [] };
    this.total = new TotalSpend(spendFile);
  }

  /** Continues a saved run with the current limits. */
  static restore(snapshot: BudgetSnapshot): RunBudget {
    return new RunBudget(defaultLimits(), snapshot);
  }

  get spentUsd(): number {
    return this.state.spentUsd;
  }

  /** Throws if the run or the overall budget is used up. */
  assertCanCall(): void {
    if (this.state.spentUsd >= this.limits.runUsd) {
      throw new BudgetExceededError(
        'run',
        this.state.spentUsd,
        this.limits.runUsd,
      );
    }
    const total = this.total.read();
    if (total >= this.limits.totalUsd) {
      throw new BudgetExceededError('total', total, this.limits.totalUsd);
    }
  }

  /** Records an AI SDK call; the cost comes from OpenRouter usage accounting. */
  recordCall(
    role: AgentRole,
    modelId: string,
    usage: Partial<LanguageModelUsage> | undefined,
    metadata: ProviderMetadata | undefined,
  ): void {
    this.recordCost(role, modelId, {
      inputTokens: usage?.inputTokens ?? 0,
      outputTokens: usage?.outputTokens ?? 0,
      costUsd: costOf(metadata),
    });
  }

  /** Records a call made outside the AI SDK, e.g. the JEV judge on the Decisions API. */
  recordCost(
    role: BudgetRole,
    modelId: string,
    call: Pick<LlmCall, 'inputTokens' | 'outputTokens' | 'costUsd'>,
  ): void {
    this.state.calls.push({
      role,
      modelId,
      ...call,
      at: new Date().toISOString(),
    });
    this.state.spentUsd += call.costUsd;
    this.total.add(call.costUsd);
  }

  snapshot(): BudgetSnapshot {
    return structuredClone(this.state);
  }

  /** AI SDK middleware that checks the budget before a call and records its cost after. */
  middleware(role: AgentRole, modelId: string): LanguageModelMiddleware {
    return {
      middlewareVersion: 'v2',
      wrapGenerate: async ({ doGenerate }) => {
        this.assertCanCall();
        const result = await doGenerate();
        this.recordCall(role, modelId, result.usage, result.providerMetadata);
        return result;
      },
      wrapStream: async ({ doStream }) => {
        this.assertCanCall();
        const { stream, ...rest } = await doStream();
        const record = new TransformStream<StreamPart, StreamPart>({
          transform: (part, controller) => {
            if (part.type === 'finish') {
              this.recordCall(role, modelId, part.usage, part.providerMetadata);
            }
            controller.enqueue(part);
          },
        });
        return { stream: stream.pipeThrough(record), ...rest };
      },
    };
  }
}
