import { ChatMessage } from "../../models/chat-message";
import { Id } from "../../types/id";

/**
 * NOTE: ChatMessage does not follow the standard soft-deletion pattern.
 * Messages are immutable and expire automatically via DynamoDB TTL (expiresAt attribute).
 * There is no `isArchived` flag and no archive/delete method on this repository.
 */
export interface ChatMessageRepository {
  /**
   * Returns up to `limit` most recent messages for the given session,
   * in descending order (newest first).
   */
  findManyRecentBySessionId(
    selector: { userId: Id; sessionId: Id },
    limit: number,
  ): Promise<ChatMessage[]>;

  create(message: Readonly<ChatMessage>): Promise<void>;
}
