import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

const isLocalEnvironment =
  process.env["NODE_ENV"] === "development" ||
  process.env["NODE_ENV"] === "test";

export function createDynamoDBClient(): DynamoDBClient {
  return new DynamoDBClient({
    region: process.env["AWS_REGION"] || "",
    ...(isLocalEnvironment && {
      endpoint: process.env["DYNAMODB_ENDPOINT"] || "",
      credentials: {
        accessKeyId: process.env["AWS_ACCESS_KEY_ID"] || "",
        secretAccessKey: process.env["AWS_SECRET_ACCESS_KEY"] || "",
      },
    }),
  });
}
