import { resolveMastra } from "../dependencies/mastra";

// The Mastra CLI loads this file and expects an export with this name.
export const mastra = resolveMastra();
