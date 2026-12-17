import { Result } from "effect";
import { Transaction } from "../../models/transaction";
import { Id } from "../../types/id";
import { AgentTraceMessage } from "../agents/agent";

export interface CreateTransactionFromTextInput {
  isVoiceInput?: boolean;
  text: string;
  userId: Id;
}

export type CreateTransactionFromTextOutput = Result.Result<
  { transaction: Transaction; agentTrace: AgentTraceMessage[] },
  { message: string; agentTrace: AgentTraceMessage[] }
>;

export interface CreateTransactionFromTextService {
  call(
    input: CreateTransactionFromTextInput,
  ): Promise<CreateTransactionFromTextOutput>;
}
