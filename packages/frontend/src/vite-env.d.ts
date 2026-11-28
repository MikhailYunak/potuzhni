/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** 'false' uses the real /api/runs; anything else simulates runs in the browser. */
  readonly VITE_MOCK_RUNS?: string;
}
