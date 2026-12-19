import {
  TransactionFilterServiceInput,
  TransactionServiceConnection,
} from "../../ports/services/transaction-service";

/**
 * Value that the transactions query passes to TransactionConnection field resolvers
 */
export interface TransactionConnectionParent extends TransactionServiceConnection {
  filters?: TransactionFilterServiceInput;
}
