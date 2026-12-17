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
  create(input: CreateAccountInput): Promise<Result.Result<Account, string>>;
  update(
    id: Id,
    userId: Id,
    input: UpdateAccountInput,
  ): Promise<Result.Result<Account, string>>;
  delete(id: Id, userId: Id): Promise<Result.Result<Account, string>>;
}
