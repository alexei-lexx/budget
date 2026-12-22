import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { createSingleton } from "../utils/dependency-injection";
import { requireEnv } from "../utils/require-env";

const isLocalEnvironment =
  process.env["NODE_ENV"] === "development" ||
  process.env["NODE_ENV"] === "test";

export const resolveDynClient = createSingleton(
  () =>
    new DynamoDBClient({
      region: requireEnv("AWS_REGION"),
      ...(isLocalEnvironment && {
        endpoint: requireEnv("DYNAMODB_ENDPOINT"),
        credentials: {
          accessKeyId: requireEnv("AWS_ACCESS_KEY_ID"),
          secretAccessKey: requireEnv("AWS_SECRET_ACCESS_KEY"),
        },
      }),
    }),
);

export const resolveDynDocumentClient = createSingleton(() =>
  DynamoDBDocumentClient.from(resolveDynClient()),
);
