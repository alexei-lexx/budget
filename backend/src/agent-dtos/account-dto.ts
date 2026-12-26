import { z } from "zod";
import { Account } from "../models/account";

export const accountDtoSchema = z.object({
  currency: z.string(),
  id: z.string(),
  isArchived: z.boolean(),
  name: z.string(),
});

export type AccountDto = z.infer<typeof accountDtoSchema>;

export const toAccountDto = (account: Account): AccountDto => ({
  currency: account.currency,
  id: account.id,
  isArchived: account.isArchived,
  name: account.name,
});
