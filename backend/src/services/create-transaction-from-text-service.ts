import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";
import { Transaction } from "../models/transaction";
import {
  Agent,
  AgentContext,
  AgentTraceMessage,
  CREATE_TRANSACTION_TOOL_NAME,
} from "../ports/agents/agent";
import { Logger } from "../ports/providers/logger";
import { toDateString } from "../types/date-string";
import { Id, toId } from "../types/id";
import { TransactionService } from "./transaction-service";

const createdTransactionSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    data: z.object({
      id: z.string().min(1).transform(toId),
    }),
  }),
  z.object({
    success: z.literal(false),
    error: z.string(),
  }),
]);

interface CreateTransactionFromTextInput {
  isVoiceInput?: boolean;
  text: string;
  userId: Id;
}

type CreateTransactionFromTextOutput = Result.Result<
  { transaction: Transaction; agentTrace: AgentTraceMessage[] },
  { message: string; agentTrace: AgentTraceMessage[] }
>;

export interface CreateTransactionFromTextService {
  call(
    input: CreateTransactionFromTextInput,
  ): Promise<CreateTransactionFromTextOutput>;
}

export class CreateTransactionFromTextServiceImpl implements CreateTransactionFromTextService {
  private createTransactionAgent: Agent<AgentContext>;
  private logger: Logger;
  private transactionService: TransactionService;

  constructor({
    createTransactionAgent,
    logger,
    transactionService,
  }: {
    createTransactionAgent: Agent<AgentContext>;
    logger: Logger;
    transactionService: TransactionService;
  }) {
    this.createTransactionAgent = createTransactionAgent;
    this.logger = logger;
    this.transactionService = transactionService;
  }

  async call({
    userId,
    text,
    isVoiceInput = false,
  }: CreateTransactionFromTextInput): Promise<CreateTransactionFromTextOutput> {
    const normalizedText = text.trim();
    if (!normalizedText) {
      return Result.fail({ message: "Text is required", agentTrace: [] });
    }

    const response = await this.createTransactionAgent.invoke(
      { messages: [{ role: "user", content: normalizedText }] },
      {
        context: {
          userId,
          isVoiceInput,
          today: toDateString(Temporal.Now.plainDateISO().toString()),
        },
      },
    );

    const { answer: rawAnswer, agentTrace, toolExecutions } = response;
    const answer = rawAnswer?.trim();

    const lastCreateTransactionToolExecution = toolExecutions.findLast(
      (toolExecution) => toolExecution.tool === CREATE_TRANSACTION_TOOL_NAME,
    );

    if (!lastCreateTransactionToolExecution) {
      this.logger.error("Agent error", {
        error: "Agent did not attempt to create a transaction",
        agentAnswer: answer,
      });

      return Result.fail({
        message:
          "Agent did not attempt to create a transaction" +
          (answer ? `\n${answer}` : ""),
        agentTrace,
      });
    }

    let transactionDataJson;
    try {
      transactionDataJson = JSON.parse(
        lastCreateTransactionToolExecution.output,
      );
    } catch (error) {
      this.logger.error("Agent error", {
        error: error instanceof Error ? error.message : String(error),
        agentAnswer: answer,
        toolOutput: lastCreateTransactionToolExecution.output,
      });

      return Result.fail({
        message: "Response from agent is not valid JSON",
        agentTrace,
      });
    }

    const parsedTransactionData =
      createdTransactionSchema.safeParse(transactionDataJson);

    if (!parsedTransactionData.success) {
      this.logger.error("Agent error", {
        error: z.prettifyError(parsedTransactionData.error),
        agentAnswer: answer,
        toolOutput: lastCreateTransactionToolExecution.output,
      });

      return Result.fail({
        message: "Response from agent does not match expected format",
        agentTrace,
      });
    }

    // Tool responded with a failure
    if (!parsedTransactionData.data.success) {
      this.logger.error("Agent error", {
        error: parsedTransactionData.data.error,
        agentAnswer: answer,
        toolOutput: lastCreateTransactionToolExecution.output,
      });

      return Result.fail({
        message: "Agent failed to create transaction",
        agentTrace,
      });
    }

    const transactionId = parsedTransactionData.data.data.id;

    const transactionResult = await this.transactionService.getById(
      transactionId,
      userId,
    );

    if (Result.isFailure(transactionResult)) {
      return Result.fail({ message: transactionResult.failure, agentTrace });
    }

    return Result.succeed({
      transaction: transactionResult.success,
      agentTrace,
    });
  }
}
