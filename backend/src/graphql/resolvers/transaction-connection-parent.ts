import { Transaction } from "../../models/transaction";
import { TransactionFilter } from "../../ports/services/transaction-service";
import { Connection } from "../../types/pagination";

/**
 * Value that the transactions query passes to TransactionConnection field resolvers
 */
export interface TransactionConnectionParent extends Connection<Transaction> {
  filters?: TransactionFilter;
}
