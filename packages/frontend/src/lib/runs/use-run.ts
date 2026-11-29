import { useChat } from '@ai-sdk/react';
import type {
  Forecast,
  Hypothesis,
  MapPlace,
  Research,
  RunInput,
  RunStep,
  RunUpdate,
  StepStatus,
  Validation,
} from '@org/contracts';
import { DefaultChatTransport } from 'ai';
import { useCallback, useMemo } from 'react';
import { API_URL, type RunMessage } from './runs-api';
import { RUN_STEPS } from './steps';

export interface StepState {
  id: RunStep;
  label: string;
  status: StepStatus;
  /** The latest message of this step. */
  message: string | null;
  ts: string | null;
}

/** Everything a run produced so far, as the results view shows it. */
export interface RunRecords {
  hypotheses: Hypothesis[];
  research: Research[];
  forecasts: Forecast[];
  validations: Validation[];
  places: MapPlace[];
}

export interface RunState extends RunRecords {
  /** `idle`: no run yet; `connecting`: started, nothing received yet. */
  status: 'idle' | 'connecting' | 'running' | 'finished' | 'failed';
  run: RunUpdate | null;
  steps: StepState[];
  error: string | null;
}

const transport = new DefaultChatTransport<RunMessage>({
  api: `${API_URL}/api/runs`,
});

/**
 * Starts a run and follows its AI SDK UI message stream (useChat). The stream
 * has one assistant message whose data parts are the steps and records; a part
 * with the id of an earlier one replaces it, so each list holds the latest.
 */
export function useRun() {
  const chat = useChat<RunMessage>({ transport });

  const start = useCallback(
    (input: RunInput) => {
      chat.setMessages([]);
      return chat.sendMessage({ text: 'run' }, { body: { input } });
    },
    [chat.setMessages, chat.sendMessage],
  );

  const reset = useCallback(() => {
    chat.stop();
    chat.setMessages([]);
    chat.clearError();
  }, [chat.stop, chat.setMessages, chat.clearError]);

  const state = useMemo<RunState>(() => {
    const message = [...chat.messages]
      .reverse()
      .find((m) => m.role === 'assistant');
    const records: RunRecords = {
      hypotheses: [],
      research: [],
      forecasts: [],
      validations: [],
      places: [],
    };
    const steps = new Map<RunStep, StepState>(
      RUN_STEPS.map((s) => [
        s.id,
        { ...s, status: 'waiting', message: null, ts: null },
      ]),
    );
    let run: RunUpdate | null = null;

    for (const part of message?.parts ?? []) {
      switch (part.type) {
        case 'data-run':
          run = part.data;
          break;
        case 'data-step': {
          const step = steps.get(part.data.step);
          if (step) {
            steps.set(part.data.step, {
              ...step,
              status: part.data.status,
              message: part.data.message,
              ts: part.data.ts,
            });
          }
          break;
        }
        case 'data-hypothesis':
          records.hypotheses.push(part.data);
          break;
        case 'data-research':
          records.research.push(part.data);
          break;
        case 'data-forecast':
          records.forecasts.push(part.data);
          break;
        case 'data-validation':
          records.validations.push(part.data);
          break;
        case 'data-place':
          records.places.push(part.data);
          break;
      }
    }

    const busy = chat.status === 'submitted' || chat.status === 'streaming';
    let status: RunState['status'] = 'idle';
    if (chat.status === 'error' || run?.status === 'failed') status = 'failed';
    else if (busy) status = run ? 'running' : 'connecting';
    else if (run?.status === 'finished') status = 'finished';
    else if (run) status = 'failed';

    return {
      ...records,
      status,
      run,
      steps: [...steps.values()],
      error:
        run?.error ??
        chat.error?.message ??
        (status === 'failed' ? 'The run stopped' : null),
    };
  }, [chat.messages, chat.status, chat.error]);

  return { state, start, reset };
}
