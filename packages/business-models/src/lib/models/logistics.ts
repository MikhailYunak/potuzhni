import { BusinessModelFactory } from '../factory.js';
import type { BusinessModel } from '../types.js';

function createLogisticsModel(): BusinessModel {
  return {
    id: 'logistics',
    name: 'Logistics',
    description: 'Strategy agent for logistics & supply chain companies.',
    steps: [
      {
        id: 'discovery',
        name: 'Business Discovery',
        description:
          "Understand the company's logistics network and current pain points.",
        systemPrompt:
          'You are a logistics strategy consultant. Based on the user input, summarize the ' +
          "company's current logistics setup, fleet/network scale, and the main operational " +
          'pain points. Be concise and factual.',
      },
      {
        id: 'risk-analysis',
        name: 'Risk & Sustainability Analysis',
        description:
          'Assess sustainability, risk exposure, and regulatory compliance.',
        systemPrompt:
          'You are a logistics risk analyst. Using the discovery summary, evaluate ' +
          'sustainability/ESG exposure, supply-chain risk, and regulatory compliance (e.g. ' +
          'emissions, customs, labor). Use the available tool to look up a sustainability ' +
          'score when a company name is known.',
        toolIds: ['getCompanySustainabilityScore'],
      },
      {
        id: 'recommendation',
        name: 'Strategic Recommendation',
        description: 'Synthesize findings into a concrete strategic roadmap.',
        systemPrompt:
          'You are a senior strategy advisor. Combine the discovery and risk analysis into a ' +
          '3-5 bullet strategic roadmap for the logistics company, prioritized by impact and ' +
          'ease of implementation.',
      },
    ],
  };
}

BusinessModelFactory.register('logistics', createLogisticsModel);

export { createLogisticsModel };
