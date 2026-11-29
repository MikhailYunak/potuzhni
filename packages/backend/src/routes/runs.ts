import {
  type RunDataParts,
  type RunInput,
  RunInputSchema,
} from '@org/contracts';
import {
  createUIMessageStream,
  pipeUIMessageStreamToResponse,
  type UIMessage,
  type UIMessageStreamWriter,
} from 'ai';
import { type Router as ExpressRouter, Router } from 'express';
import { newRunId, type RunEmitter, runPipeline } from '../pipeline/run.js';
import { loadReport } from '../pipeline/store.js';
import { errorText } from '../pipeline/util.js';

export type RunMessage = UIMessage<never, RunDataParts>;

export const runsRouter: ExpressRouter = Router();

/**
 * Sends every record as an AI SDK data part. A part with the id of an earlier
 * one replaces it on the client, so a step's row is updated in place. The run
 * goes on (and is saved) when the client goes away.
 */
function streamEmitter(writer: UIMessageStreamWriter<RunMessage>): RunEmitter {
  const write = (part: Parameters<typeof writer.write>[0]) => {
    try {
      writer.write(part);
    } catch {
      // The client disconnected.
    }
  };
  return {
    run: (data) => write({ type: 'data-run', id: 'run', data }),
    step: (data) => write({ type: 'data-step', id: `step-${data.step}`, data }),
    hypothesis: (data) => write({ type: 'data-hypothesis', id: data.id, data }),
    research: (data) =>
      write({
        type: 'data-research',
        id: `research-${data.hypothesisId}`,
        data,
      }),
    forecast: (data) => write({ type: 'data-forecast', id: data.id, data }),
    validation: (data) =>
      write({
        type: 'data-validation',
        id: `validation-${data.forecastId}`,
        data,
      }),
    place: (data) =>
      write({ type: 'data-place', id: `place-${data.forecastId}`, data }),
  };
}

/**
 * POST /api/runs: starts a run and streams it (AI SDK UI message stream).
 * Body: `{ input: RunInput }`, as sent by useChat with an extra body; a bare
 * RunInput works too (curl).
 */
runsRouter.post('/', (req, res) => {
  const body = (req.body ?? {}) as { input?: unknown };
  const parsed = RunInputSchema.safeParse(body.input ?? body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    res.status(400).json({
      error: issue ? `${issue.path.join('.')}: ${issue.message}` : 'Bad input',
    });
    return;
  }
  const input: RunInput = parsed.data;
  const runId = newRunId();

  const stream = createUIMessageStream<RunMessage>({
    execute: async ({ writer }) => {
      writer.write({ type: 'start' });
      const report = await runPipeline(input, streamEmitter(writer), runId);
      if (report.status === 'failed') {
        writer.write({
          type: 'error',
          errorText: report.error ?? 'Run failed',
        });
      }
      writer.write({ type: 'finish' });
    },
    onError: errorText,
  });
  pipeUIMessageStreamToResponse({
    response: res,
    stream,
    headers: { 'x-run-id': runId, 'access-control-expose-headers': 'x-run-id' },
  });
});

/** GET /api/runs/:id: the saved report, also while the run is going. */
runsRouter.get('/:id', async (req, res) => {
  try {
    const report = await loadReport(req.params.id);
    if (!report) {
      res.status(404).json({ error: 'No such run' });
      return;
    }
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: errorText(error) });
  }
});
