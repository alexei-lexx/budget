import { ConsoleLogger } from "../providers/console-logger";
import { createSingleton } from "../utils/dependency-injection";

export const resolveLogger = createSingleton(() => new ConsoleLogger());
