export interface BusinessModelStep {
  id: string;
  name: string;
  description: string;
  /** System prompt the agent uses while running this step. */
  systemPrompt: string;
  /** IDs of tools (resolved by the backend's tool registry) available during this step. */
  toolIds?: string[];
}

export interface BusinessModel {
  id: string;
  name: string;
  description: string;
  steps: BusinessModelStep[];
}

export type BusinessModelSummary = Pick<
  BusinessModel,
  'id' | 'name' | 'description'
>;
