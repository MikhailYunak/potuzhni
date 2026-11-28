import type { BusinessModel, BusinessModelSummary } from './types.js';

type BusinessModelCreator = () => BusinessModel;

const registry = new Map<string, BusinessModelCreator>();

export const BusinessModelFactory = {
  /** Called once per business model module to make it available to the factory. */
  register(id: string, creator: BusinessModelCreator): void {
    registry.set(id, creator);
  },

  create(id: string): BusinessModel {
    const creator = registry.get(id);
    if (!creator) {
      throw new Error(
        `Unknown business model "${id}". Available: ${[...registry.keys()].join(', ')}`,
      );
    }
    return creator();
  },

  list(): BusinessModelSummary[] {
    return [...registry.values()].map((creator) => {
      const { id, name, description } = creator();
      return { id, name, description };
    });
  },
};
