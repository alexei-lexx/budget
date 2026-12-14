import { Result } from "effect";
import { AccountRepository } from "../ports/account-repository";
import { SUPPORTED_CURRENCIES } from "../types/currency";

export interface CurrencyService {
  computeSupportedCurrencies(params: {
    userId: string;
  }): Promise<Result.Result<string[], string>>;
}

export class CurrencyServiceImpl implements CurrencyService {
  constructor(private accountRepository: AccountRepository) {}

  async computeSupportedCurrencies({
    userId,
  }: {
    userId: string;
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
