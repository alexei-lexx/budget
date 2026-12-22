import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { resolveTelegramWebhook } from "../../dependencies/inbound-adapters";

export async function telegramWebhookHandler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> {
  const handleUpdate = resolveTelegramWebhook();

  return handleUpdate({
    secretToken: event.headers["x-telegram-bot-api-secret-token"],
    body: event.body,
  });
}
