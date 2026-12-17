import { Result } from "effect";
import { AccountRepository } from "../ports/repositories/account-repository";
import { SUPPORTED_CURRENCIES } from "../types/currency";
import { Id } from "../types/id";

export interface CurrencyService {
  computeSupportedCurrencies(params: {
    userId: Id;
  }): Promise<Result.Result<string[], string>>;
}

export class CurrencyServiceImpl implements CurrencyService {
  constructor(private accountRepository: AccountRepository) {}

  async computeSupportedCurrencies({
    userId,
  }: {
    userId: Id;
  }): Promise<Result.Result<string[], string>> {
    const accounts = await this.accountRepository.findManyByUserId(userId);

    const userCurrencies = [
      ...new Set(accounts.map((account) => account.currency)),
    ].sort();

    const userCurrencySet = new Set(userCurrencies);
    const tail = SUPPORTED_CURRENCIES.filter(
      (code) => !userCurrencySet.has(code),
    );

    return Result.succeed([...userCurrencies, ...tail]);
  }
}
