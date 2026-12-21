import { Result } from "effect";
import {
  Account,
  CreateAccountInput,
  UpdateAccountInput,
} from "../../models/account";
import { EntityScope } from "../../types/entity-scope";
import { Id } from "../../types/id";

export interface AccountService {
  findMany(
    userId: Id,
    scope: EntityScope,
  ): Promise<Result.Result<Account[], string>>;
  findManyWithArchivedByIds(params: {
    userId: Id;
    ids: readonly Id[];
  }): Promise<Result.Result<Account[], string>>;
  create(input: CreateAccountInput): Promise<Result.Result<Account, string>>;
  update(params: {
    id: Id;
    userId: Id;
    input: UpdateAccountInput;
  }): Promise<Result.Result<Account, string>>;
  delete(params: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Account, string>>;
}
