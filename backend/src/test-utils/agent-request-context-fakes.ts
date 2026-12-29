import { faker } from "@faker-js/faker";
import { RequestContext } from "@mastra/core/request-context";
import { AgentContext } from "../ports/agents/agent";
import { dateToDateString } from "../types/date-string";
import { generateId } from "../types/id";

export const fakeAgentRequestContext = ({
  isVoiceInput = faker.datatype.boolean(),
  today = dateToDateString(faker.date.recent()),
  userId = generateId(),
}: Partial<AgentContext> = {}) =>
  new RequestContext<AgentContext>([
    ["isVoiceInput", isVoiceInput],
    ["today", today],
    ["userId", userId],
  ]);
