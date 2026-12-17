import { Account } from "../../models/account";
import { Id } from "../../types/id";

export interface AccountRepository {
  findOneById(selector: { id: Id; userId: Id }): Promise<Account | null>;
  findOneWithArchivedById(selector: {
    id: Id;
    userId: Id;
  }): Promise<Account | null>;
  findManyByUserId(userId: Id): Promise<Account[]>;
  findManyWithArchivedByIds(selector: {
    ids: readonly Id[];
    userId: Id;
  }): Promise<Account[]>;
  findManyWithArchivedByUserId(userId: Id): Promise<Account[]>;
  create(account: Readonly<Account>): Promise<void>;
  update(account: Readonly<Account>): Promise<Account>;
}
