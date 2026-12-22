import { resolveJobRouter } from "../dependencies/inbound-adapters";
import { createSingleton } from "../utils/dependency-injection";
import { injectRuntimeEnv } from "./bootstrap";

// Handler runs per invocation; cache so warm-start invocations skip the SSM fetch.
const ensureRuntimeEnv = createSingleton(() => injectRuntimeEnv(process.env));

export const handler = async (rawEvent: unknown): Promise<void> => {
  await ensureRuntimeEnv();

  const routeJob = await resolveJobRouter();

  await routeJob(rawEvent);
};
