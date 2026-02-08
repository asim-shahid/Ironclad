import { IntegrationStrategy } from './types.js';
import { n8nStrategy } from './n8n.js';
import { keragonStrategy } from './keragon.js';

const strategies: Record<string, IntegrationStrategy> = {
  n8n: n8nStrategy,
  keragon: keragonStrategy,
};

export function getStrategy(type: 'n8n' | 'keragon'): IntegrationStrategy {
  const strategy = strategies[type];
  if (!strategy) {
    throw new Error(`Unknown integration type: ${type}`);
  }
  return strategy;
}
