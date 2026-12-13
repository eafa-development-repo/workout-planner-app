import { getDatabase } from '../db/database';
import { ensureUserExists } from '../repositories/userRepository';
let bootstrapPromise: Promise<void> | null = null;
export function bootstrapDatabase(): Promise<void> {
  if (!bootstrapPromise) bootstrapPromise = (async () => { await getDatabase(); await ensureUserExists(); })().catch((error: unknown) => { bootstrapPromise = null; throw error; });
  return bootstrapPromise;
}
