import mission1Json from './mission1.json';
import mission4Json from './mission4.json';
import type { Mission } from './schema';

// The JSON files are checked by schema.ts (see schema.test.ts and the grimoire-guard hook).
export const mission1: Mission = mission1Json;
export const mission4: Mission = mission4Json;

/** The hint of one failure, by its id. */
export function hintFor(mission: Mission, failureId: string): string {
  for (const step of mission.steps) {
    const failure = step.failures.find((f) => f.id === failureId);
    if (failure) return failure.hint;
  }
  throw new Error(`Mission ${mission.id} has no failure "${failureId}".`);
}
