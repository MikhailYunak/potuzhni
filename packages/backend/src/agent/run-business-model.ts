import { type BusinessModel, BusinessModelFactory } from '@org/business-models';
import { generateText, stepCountIs } from 'ai';
import { model } from '../ai/model.js';
import { resolveTools } from '../ai/tool-registry.js';

export interface StepResult {
  stepId: string;
  stepName: string;
  output: string;
}

export interface RunBusinessModelResult {
  businessModelId: string;
  businessModelName: string;
  steps: StepResult[];
}

/**
 * Runs every step of a business model's workflow in sequence, feeding each
 * step's output into the next step's context.
 */
export async function runBusinessModel(
  businessModelId: string,
  userInput: string,
): Promise<RunBusinessModelResult> {
  const businessModel: BusinessModel =
    BusinessModelFactory.create(businessModelId);

  const steps: StepResult[] = [];
  let context = `User input:\n${userInput}`;

  for (const step of businessModel.steps) {
    const { text } = await generateText({
      model,
      system: step.systemPrompt,
      prompt: context,
      tools: resolveTools(step.toolIds),
      stopWhen: stepCountIs(5),
    });

    steps.push({ stepId: step.id, stepName: step.name, output: text });
    context += `\n\n--- ${step.name} ---\n${text}`;
  }

  return {
    businessModelId: businessModel.id,
    businessModelName: businessModel.name,
    steps,
  };
}
