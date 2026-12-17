import { Result } from "effect";
import { Id } from "../../types/id";

export interface CurrencyService {
  computeSupportedCurrencies(params: {
    userId: Id;
  }): Promise<Result.Result<string[], string>>;
}
