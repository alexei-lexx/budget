import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const currentDir = dirname(fileURLToPath(import.meta.url));

export function readTypeDefs(): string {
  return readFileSync(join(currentDir, "schema.graphql"), {
    encoding: "utf-8",
  });
}
