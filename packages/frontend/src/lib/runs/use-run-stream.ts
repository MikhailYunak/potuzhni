import type { RunEvent, RunRoute, RunStatus, StepStatus } from '@org/contracts';
import { useEffect, useReducer } from 'react';
import { subscribeRunEvents } from './runs-api';
import { RUN_STEPS } from './steps';

export interface StepState {
  id: string;
  label: string;
  status: StepStatus;
  /** The latest message for this step. */
  message: string | null;
  ts: string | null;
}

export interface RunStreamState {
  /** `idle`: no run yet; `connecting`: subscribed, no event received yet. */
  status: 'idle' | 'connecting' | RunStatus;
  steps: StepState[];
  error: string | null;
  lastSeq: number;
}

type Action =
  | { type: 'reset'; route: RunRoute; connecting: boolean }
  | { type: 'event'; event: RunEvent }
  | { type: 'lost'; message: string };

function initialState(route: RunRoute, connecting = false): RunStreamState {
  return {
    status: connecting ? 'connecting' : 'idle',
    steps: RUN_STEPS[route].map((step) => ({
      ...step,
      status: 'waiting',
      message: null,
      ts: null,
    })),
    error: null,
    lastSeq: 0,
  };
}

function updateStep(
  steps: StepState[],
  event: RunEvent,
  status: StepStatus | null,
): StepState[] {
  if (!event.step) return steps;
  const patch = (step: StepState): StepState => ({
    ...step,
    status: status ?? step.status,
    message: event.message,
    ts: event.ts,
  });
  if (!steps.some((s) => s.id === event.step)) {
    // A step the UI does not know yet: show it under its own id.
    const added: StepState = {
      id: event.step,
      label: event.step,
      status: 'waiting',
      message: null,
      ts: null,
    };
    return [...steps, patch(added)];
  }
  return steps.map((s) => (s.id === event.step ? patch(s) : s));
}

function reducer(state: RunStreamState, action: Action): RunStreamState {
  switch (action.type) {
    case 'reset':
      return initialState(action.route, action.connecting);
    case 'lost':
      if (state.status === 'finished' || state.status === 'failed') {
        return state;
      }
      return { ...state, status: 'failed', error: action.message };
    case 'event': {
      const { event } = action;
      // Replays after a reconnect repeat events we already have.
      if (event.seq <= state.lastSeq) return state;
      const next = { ...state, lastSeq: event.seq };
      switch (event.type) {
        case 'step':
          return {
            ...next,
            status: 'running',
            steps: updateStep(state.steps, event, event.status),
          };
        case 'run.awaiting_export':
          return {
            ...next,
            status: 'awaiting_export',
            steps: updateStep(state.steps, event, 'paused'),
          };
        case 'run.finished':
          return { ...next, status: 'finished' };
        case 'run.error':
          return {
            ...next,
            status: 'failed',
            error: event.message,
            steps: updateStep(state.steps, event, 'failed'),
          };
        default:
          return next;
      }
    }
  }
}

/**
 * The live state of a run, built from its event stream. With no run it shows
 * the steps of `route` as a preview.
 */
export function useRunStream(
  runId: string | null,
  route: RunRoute,
): RunStreamState {
  const [state, dispatch] = useReducer(reducer, route, (r) => initialState(r));

  useEffect(() => {
    dispatch({ type: 'reset', route, connecting: runId !== null });
    if (!runId) return;
    return subscribeRunEvents(runId, {
      onEvent: (event) => dispatch({ type: 'event', event }),
      onError: (error) => dispatch({ type: 'lost', message: error.message }),
    });
  }, [runId, route]);

  return state;
}
