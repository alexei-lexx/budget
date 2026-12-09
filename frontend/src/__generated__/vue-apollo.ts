import type * as Types from './graphql-types';

import gql from 'graphql-tag';
import * as VueApolloComposable from '@vue/apollo-composable';
import * as VueCompositionApi from 'vue';
export * from "./graphql-types";
export type ReactiveFunction<TParam> = () => TParam;
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AccountFieldsFragment = { __typename: 'Account', id: string, name: string, currency: string, initialBalance: number, balance: number };

export type CategoryFieldsFragment = { __typename: 'Category', id: string, name: string, type: Types.CategoryType, excludeFromReports: boolean };

export type TransactionFieldsFragment = { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined };

type AgentTraceFields_AgentTraceText_Fragment = { __typename: 'AgentTraceText', content: string };

type AgentTraceFields_AgentTraceToolCall_Fragment = { __typename: 'AgentTraceToolCall', toolName: string, input: string };

type AgentTraceFields_AgentTraceToolError_Fragment = { __typename: 'AgentTraceToolError', toolName: string, message: string };

type AgentTraceFields_AgentTraceToolResult_Fragment = { __typename: 'AgentTraceToolResult', toolName: string, output: string };

export type AgentTraceFieldsFragment =
  | AgentTraceFields_AgentTraceText_Fragment
  | AgentTraceFields_AgentTraceToolCall_Fragment
  | AgentTraceFields_AgentTraceToolError_Fragment
  | AgentTraceFields_AgentTraceToolResult_Fragment
;

export type TransferFieldsFragment = { __typename: 'Transfer', id: string, outboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }, inboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } };

export type EnsureUserMutationVariables = Exact<{ [key: string]: never; }>;


export type EnsureUserMutation = { ensureUser: { __typename: 'User', email: string } };

export type CreateAccountMutationVariables = Exact<{
  input: Types.CreateAccountInput;
}>;


export type CreateAccountMutation = { createAccount: { __typename: 'Account', id: string, name: string, currency: string, initialBalance: number, balance: number } };

export type UpdateAccountMutationVariables = Exact<{
  input: Types.UpdateAccountInput;
}>;


export type UpdateAccountMutation = { updateAccount: { __typename: 'Account', id: string, name: string, currency: string, initialBalance: number, balance: number } };

export type DeleteAccountMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteAccountMutation = { deleteAccount: boolean | null | undefined };

export type CreateCategoryMutationVariables = Exact<{
  input: Types.CreateCategoryInput;
}>;


export type CreateCategoryMutation = { createCategory: { __typename: 'Category', id: string, name: string, type: Types.CategoryType, excludeFromReports: boolean } };

export type UpdateCategoryMutationVariables = Exact<{
  input: Types.UpdateCategoryInput;
}>;


export type UpdateCategoryMutation = { updateCategory: { __typename: 'Category', id: string, name: string, type: Types.CategoryType, excludeFromReports: boolean } };

export type DeleteCategoryMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteCategoryMutation = { deleteCategory: { __typename: 'Category', id: string, name: string, type: Types.CategoryType, excludeFromReports: boolean } };

export type CreateTransactionMutationVariables = Exact<{
  input: Types.CreateTransactionInput;
}>;


export type CreateTransactionMutation = { createTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } };

export type CreateTransactionFromTextMutationVariables = Exact<{
  input: Types.CreateTransactionFromTextInput;
}>;


export type CreateTransactionFromTextMutation = { createTransactionFromText:
    | { __typename: 'CreateTransactionFromTextFailure', message: string, agentTrace: Array<
        | { __typename: 'AgentTraceText', content: string }
        | { __typename: 'AgentTraceToolCall', toolName: string, input: string }
        | { __typename: 'AgentTraceToolError', toolName: string, message: string }
        | { __typename: 'AgentTraceToolResult', toolName: string, output: string }
      > }
    | { __typename: 'CreateTransactionFromTextSuccess', transaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }, agentTrace: Array<
        | { __typename: 'AgentTraceText', content: string }
        | { __typename: 'AgentTraceToolCall', toolName: string, input: string }
        | { __typename: 'AgentTraceToolError', toolName: string, message: string }
        | { __typename: 'AgentTraceToolResult', toolName: string, output: string }
      > }
   };

export type UpdateTransactionMutationVariables = Exact<{
  input: Types.UpdateTransactionInput;
}>;


export type UpdateTransactionMutation = { updateTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } };

export type DeleteTransactionMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteTransactionMutation = { deleteTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } };

export type CreateTransferMutationVariables = Exact<{
  input: Types.CreateTransferInput;
}>;


export type CreateTransferMutation = { createTransfer: { __typename: 'Transfer', id: string, outboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }, inboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } } };

export type UpdateTransferMutationVariables = Exact<{
  input: Types.UpdateTransferInput;
}>;


export type UpdateTransferMutation = { updateTransfer: { __typename: 'Transfer', id: string, outboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }, inboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } } };

export type DeleteTransferMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteTransferMutation = { deleteTransfer: boolean | null | undefined };

export type UpdateUserSettingsMutationVariables = Exact<{
  input: Types.UpdateUserSettingsInput;
}>;


export type UpdateUserSettingsMutation = { updateUserSettings: { __typename: 'UserSettings', interfaceLanguage: string, transactionPatternsLimit: number, voiceInputLanguage: string | null | undefined, mcpToken: string } };

export type RegenerateMcpTokenMutationVariables = Exact<{ [key: string]: never; }>;


export type RegenerateMcpTokenMutation = { regenerateMcpToken: { __typename: 'UserSettings', interfaceLanguage: string, transactionPatternsLimit: number, voiceInputLanguage: string | null | undefined, mcpToken: string } };

export type ConnectTelegramBotMutationVariables = Exact<{
  token: string;
}>;


export type ConnectTelegramBotMutation = { connectTelegramBot: { __typename: 'TelegramBot', id: string, maskedToken: string } };

export type DisconnectTelegramBotMutationVariables = Exact<{ [key: string]: never; }>;


export type DisconnectTelegramBotMutation = { disconnectTelegramBot: boolean | null | undefined };

export type CreateTrendPresetMutationVariables = Exact<{
  input: Types.CreateTrendPresetInput;
}>;


export type CreateTrendPresetMutation = { createTrendPreset: { __typename: 'TrendPreset', id: string, periodUnit: Types.TrendPeriodUnit, lookback: number, currency: string, categoryIds: Array<string>, includeUncategorized: boolean | null | undefined } };

export type DeleteTrendPresetMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteTrendPresetMutation = { deleteTrendPreset: boolean | null | undefined };

export type AskAssistantMutationVariables = Exact<{
  input: Types.AssistantInput;
}>;


export type AskAssistantMutation = { askAssistant:
    | { __typename: 'AssistantFailure', message: string, sessionId: string, agentTrace: Array<
        | { __typename: 'AgentTraceText', content: string }
        | { __typename: 'AgentTraceToolCall', toolName: string, input: string }
        | { __typename: 'AgentTraceToolError', toolName: string, message: string }
        | { __typename: 'AgentTraceToolResult', toolName: string, output: string }
      > }
    | { __typename: 'AssistantSuccess', answer: string, sessionId: string, agentTrace: Array<
        | { __typename: 'AgentTraceText', content: string }
        | { __typename: 'AgentTraceToolCall', toolName: string, input: string }
        | { __typename: 'AgentTraceToolError', toolName: string, message: string }
        | { __typename: 'AgentTraceToolResult', toolName: string, output: string }
      > }
   };

export type GetAccountsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAccountsQuery = { accounts: Array<{ __typename: 'Account', id: string, name: string, currency: string, initialBalance: number, balance: number }> };

export type GetSupportedCurrenciesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSupportedCurrenciesQuery = { supportedCurrencies: Array<string> };

export type GetCategoriesQueryVariables = Exact<{
  type?: Types.CategoryType | null | undefined;
}>;


export type GetCategoriesQuery = { categories: Array<{ __typename: 'Category', id: string, name: string, type: Types.CategoryType, excludeFromReports: boolean }> };

export type GetTransactionsPaginatedQueryVariables = Exact<{
  pagination?: Types.PaginationInput | null | undefined;
  filters?: Types.TransactionFilterInput | null | undefined;
}>;


export type GetTransactionsPaginatedQuery = { transactions: { __typename: 'TransactionConnection', totalCount: number, edges: Array<{ __typename: 'TransactionEdge', cursor: string, node: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } }>, pageInfo: { __typename: 'PageInfo', hasNextPage: boolean, hasPreviousPage: boolean, startCursor: string | null | undefined, endCursor: string | null | undefined } } };

export type GetTransferQueryVariables = Exact<{
  id: string | number;
}>;


export type GetTransferQuery = { transfer: { __typename: 'Transfer', id: string, outboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }, inboundTransaction: { __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined } } | null | undefined };

export type GetTransactionPatternsQueryVariables = Exact<{
  type: Types.TransactionPatternType;
}>;


export type GetTransactionPatternsQuery = { transactionPatterns: Array<{ __typename: 'TransactionPattern', accountId: string, accountName: string, categoryId: string, categoryName: string }> };

export type GetByCategoryReportQueryVariables = Exact<{
  year: number;
  month?: number | null | undefined;
  type: Types.ReportType;
}>;


export type GetByCategoryReportQuery = { byCategoryReport: { __typename: 'ByCategoryReport', year: number, month: number | null | undefined, type: Types.ReportType, categories: Array<{ __typename: 'ByCategoryReportCategory', totalTransactionCount: number, category: { __typename: 'ByCategoryReportEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, currencyBreakdowns: Array<{ __typename: 'ByCategoryReportCurrencyBreakdown', currency: string, totalAmount: number, percentage: number }>, topTransactions: Array<{ __typename: 'Transaction', id: string, type: Types.TransactionType, amount: number, currency: string, date: string, description: string | null | undefined, transferId: string | null | undefined, account: { __typename: 'TransactionEmbeddedAccount', id: string, name: string, isArchived: boolean }, category: { __typename: 'TransactionEmbeddedCategory', id: string, name: string, isArchived: boolean } | null | undefined, compoundTransaction: { __typename: 'TransactionEmbeddedCompoundTransaction', id: string, totalAmount: number } | null | undefined }> }>, currencyTotals: Array<{ __typename: 'ByCategoryReportCurrencyTotal', currency: string, totalAmount: number }> } };

export type GetExpenseTrendQueryVariables = Exact<{
  input: Types.ExpenseTrendInput;
}>;


export type GetExpenseTrendQuery = { expenseTrend: { __typename: 'ExpenseTrend', pastMedian: number, pastMedianAtSamePoint: number, pastMean: number, pastMeanAtSamePoint: number, elapsedDays: number, points: Array<{ __typename: 'ExpenseTrendPoint', periodStart: string, amount: number, isCurrent: boolean }> } };

export type GetTrendPresetsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetTrendPresetsQuery = { trendPresets: Array<{ __typename: 'TrendPreset', id: string, periodUnit: Types.TrendPeriodUnit, lookback: number, currency: string, categoryIds: Array<string>, includeUncategorized: boolean | null | undefined }> };

export type GetTransactionDescriptionSuggestionsQueryVariables = Exact<{
  searchText: string;
}>;


export type GetTransactionDescriptionSuggestionsQuery = { transactionDescriptionSuggestions: Array<string> };

export type GetUserSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetUserSettingsQuery = { userSettings: { __typename: 'UserSettings', interfaceLanguage: string, transactionPatternsLimit: number, voiceInputLanguage: string | null | undefined, mcpToken: string } };

export type GetSupportedInterfaceLanguagesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSupportedInterfaceLanguagesQuery = { supportedInterfaceLanguages: Array<string> };

export type GetTelegramBotQueryVariables = Exact<{ [key: string]: never; }>;


export type GetTelegramBotQuery = { telegramBot: { __typename: 'TelegramBot', id: string, maskedToken: string } | null | undefined };

export type TestTelegramBotQueryVariables = Exact<{ [key: string]: never; }>;


export type TestTelegramBotQuery = { testTelegramBot: boolean | null | undefined };

export const AccountFieldsFragmentDoc = gql`
    fragment AccountFields on Account {
  id
  name
  currency
  initialBalance
  balance
}
    `;
export const CategoryFieldsFragmentDoc = gql`
    fragment CategoryFields on Category {
  id
  name
  type
  excludeFromReports
}
    `;
export const AgentTraceFieldsFragmentDoc = gql`
    fragment AgentTraceFields on AgentTraceMessage {
  ... on AgentTraceText {
    content
  }
  ... on AgentTraceToolCall {
    toolName
    input
  }
  ... on AgentTraceToolResult {
    toolName
    output
  }
  ... on AgentTraceToolError {
    toolName
    message
  }
}
    `;
export const TransactionFieldsFragmentDoc = gql`
    fragment TransactionFields on Transaction {
  id
  account {
    id
    name
    isArchived
  }
  category {
    id
    name
    isArchived
  }
  type
  amount
  currency
  date
  description
  transferId
  compoundTransaction {
    id
    totalAmount
  }
}
    `;
export const TransferFieldsFragmentDoc = gql`
    fragment TransferFields on Transfer {
  id
  outboundTransaction {
    ...TransactionFields
  }
  inboundTransaction {
    ...TransactionFields
  }
}
    `;
export const EnsureUserDocument = gql`
    mutation EnsureUser {
  ensureUser {
    email
  }
}
    `;

/**
 * __useEnsureUserMutation__
 *
 * To run a mutation, you first call `useEnsureUserMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useEnsureUserMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useEnsureUserMutation();
 */
export function useEnsureUserMutation(options: VueApolloComposable.UseMutationOptions<EnsureUserMutation, EnsureUserMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<EnsureUserMutation, EnsureUserMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<EnsureUserMutation, EnsureUserMutationVariables>(EnsureUserDocument, options);
}
export type EnsureUserMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<EnsureUserMutation, EnsureUserMutationVariables>;
export const CreateAccountDocument = gql`
    mutation CreateAccount($input: CreateAccountInput!) {
  createAccount(input: $input) {
    ...AccountFields
  }
}
    ${AccountFieldsFragmentDoc}`;

/**
 * __useCreateAccountMutation__
 *
 * To run a mutation, you first call `useCreateAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateAccountMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateAccountMutation(options: VueApolloComposable.UseMutationOptions<CreateAccountMutation, CreateAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateAccountMutation, CreateAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateAccountMutation, CreateAccountMutationVariables>(CreateAccountDocument, options);
}
export type CreateAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateAccountMutation, CreateAccountMutationVariables>;
export const UpdateAccountDocument = gql`
    mutation UpdateAccount($input: UpdateAccountInput!) {
  updateAccount(input: $input) {
    ...AccountFields
  }
}
    ${AccountFieldsFragmentDoc}`;

/**
 * __useUpdateAccountMutation__
 *
 * To run a mutation, you first call `useUpdateAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateAccountMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateAccountMutation(options: VueApolloComposable.UseMutationOptions<UpdateAccountMutation, UpdateAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateAccountMutation, UpdateAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateAccountMutation, UpdateAccountMutationVariables>(UpdateAccountDocument, options);
}
export type UpdateAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateAccountMutation, UpdateAccountMutationVariables>;
export const DeleteAccountDocument = gql`
    mutation DeleteAccount($id: ID!) {
  deleteAccount(id: $id)
}
    `;

/**
 * __useDeleteAccountMutation__
 *
 * To run a mutation, you first call `useDeleteAccountMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteAccountMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteAccountMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteAccountMutation(options: VueApolloComposable.UseMutationOptions<DeleteAccountMutation, DeleteAccountMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteAccountMutation, DeleteAccountMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteAccountMutation, DeleteAccountMutationVariables>(DeleteAccountDocument, options);
}
export type DeleteAccountMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteAccountMutation, DeleteAccountMutationVariables>;
export const CreateCategoryDocument = gql`
    mutation CreateCategory($input: CreateCategoryInput!) {
  createCategory(input: $input) {
    ...CategoryFields
  }
}
    ${CategoryFieldsFragmentDoc}`;

/**
 * __useCreateCategoryMutation__
 *
 * To run a mutation, you first call `useCreateCategoryMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateCategoryMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateCategoryMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateCategoryMutation(options: VueApolloComposable.UseMutationOptions<CreateCategoryMutation, CreateCategoryMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateCategoryMutation, CreateCategoryMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateCategoryMutation, CreateCategoryMutationVariables>(CreateCategoryDocument, options);
}
export type CreateCategoryMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateCategoryMutation, CreateCategoryMutationVariables>;
export const UpdateCategoryDocument = gql`
    mutation UpdateCategory($input: UpdateCategoryInput!) {
  updateCategory(input: $input) {
    ...CategoryFields
  }
}
    ${CategoryFieldsFragmentDoc}`;

/**
 * __useUpdateCategoryMutation__
 *
 * To run a mutation, you first call `useUpdateCategoryMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateCategoryMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateCategoryMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateCategoryMutation(options: VueApolloComposable.UseMutationOptions<UpdateCategoryMutation, UpdateCategoryMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateCategoryMutation, UpdateCategoryMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateCategoryMutation, UpdateCategoryMutationVariables>(UpdateCategoryDocument, options);
}
export type UpdateCategoryMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateCategoryMutation, UpdateCategoryMutationVariables>;
export const DeleteCategoryDocument = gql`
    mutation DeleteCategory($id: ID!) {
  deleteCategory(id: $id) {
    ...CategoryFields
  }
}
    ${CategoryFieldsFragmentDoc}`;

/**
 * __useDeleteCategoryMutation__
 *
 * To run a mutation, you first call `useDeleteCategoryMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteCategoryMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteCategoryMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteCategoryMutation(options: VueApolloComposable.UseMutationOptions<DeleteCategoryMutation, DeleteCategoryMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteCategoryMutation, DeleteCategoryMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteCategoryMutation, DeleteCategoryMutationVariables>(DeleteCategoryDocument, options);
}
export type DeleteCategoryMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteCategoryMutation, DeleteCategoryMutationVariables>;
export const CreateTransactionDocument = gql`
    mutation CreateTransaction($input: CreateTransactionInput!) {
  createTransaction(input: $input) {
    ...TransactionFields
  }
}
    ${TransactionFieldsFragmentDoc}`;

/**
 * __useCreateTransactionMutation__
 *
 * To run a mutation, you first call `useCreateTransactionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateTransactionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateTransactionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateTransactionMutation(options: VueApolloComposable.UseMutationOptions<CreateTransactionMutation, CreateTransactionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateTransactionMutation, CreateTransactionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateTransactionMutation, CreateTransactionMutationVariables>(CreateTransactionDocument, options);
}
export type CreateTransactionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateTransactionMutation, CreateTransactionMutationVariables>;
export const CreateTransactionFromTextDocument = gql`
    mutation CreateTransactionFromText($input: CreateTransactionFromTextInput!) {
  createTransactionFromText(input: $input) {
    ... on CreateTransactionFromTextSuccess {
      transaction {
        ...TransactionFields
      }
      agentTrace {
        ...AgentTraceFields
      }
    }
    ... on CreateTransactionFromTextFailure {
      message
      agentTrace {
        ...AgentTraceFields
      }
    }
  }
}
    ${TransactionFieldsFragmentDoc}
${AgentTraceFieldsFragmentDoc}`;

/**
 * __useCreateTransactionFromTextMutation__
 *
 * To run a mutation, you first call `useCreateTransactionFromTextMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateTransactionFromTextMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateTransactionFromTextMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateTransactionFromTextMutation(options: VueApolloComposable.UseMutationOptions<CreateTransactionFromTextMutation, CreateTransactionFromTextMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateTransactionFromTextMutation, CreateTransactionFromTextMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateTransactionFromTextMutation, CreateTransactionFromTextMutationVariables>(CreateTransactionFromTextDocument, options);
}
export type CreateTransactionFromTextMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateTransactionFromTextMutation, CreateTransactionFromTextMutationVariables>;
export const UpdateTransactionDocument = gql`
    mutation UpdateTransaction($input: UpdateTransactionInput!) {
  updateTransaction(input: $input) {
    ...TransactionFields
  }
}
    ${TransactionFieldsFragmentDoc}`;

/**
 * __useUpdateTransactionMutation__
 *
 * To run a mutation, you first call `useUpdateTransactionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateTransactionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateTransactionMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateTransactionMutation(options: VueApolloComposable.UseMutationOptions<UpdateTransactionMutation, UpdateTransactionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateTransactionMutation, UpdateTransactionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateTransactionMutation, UpdateTransactionMutationVariables>(UpdateTransactionDocument, options);
}
export type UpdateTransactionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateTransactionMutation, UpdateTransactionMutationVariables>;
export const DeleteTransactionDocument = gql`
    mutation DeleteTransaction($id: ID!) {
  deleteTransaction(id: $id) {
    ...TransactionFields
  }
}
    ${TransactionFieldsFragmentDoc}`;

/**
 * __useDeleteTransactionMutation__
 *
 * To run a mutation, you first call `useDeleteTransactionMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteTransactionMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteTransactionMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteTransactionMutation(options: VueApolloComposable.UseMutationOptions<DeleteTransactionMutation, DeleteTransactionMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteTransactionMutation, DeleteTransactionMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteTransactionMutation, DeleteTransactionMutationVariables>(DeleteTransactionDocument, options);
}
export type DeleteTransactionMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteTransactionMutation, DeleteTransactionMutationVariables>;
export const CreateTransferDocument = gql`
    mutation CreateTransfer($input: CreateTransferInput!) {
  createTransfer(input: $input) {
    ...TransferFields
  }
}
    ${TransferFieldsFragmentDoc}
${TransactionFieldsFragmentDoc}`;

/**
 * __useCreateTransferMutation__
 *
 * To run a mutation, you first call `useCreateTransferMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateTransferMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateTransferMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateTransferMutation(options: VueApolloComposable.UseMutationOptions<CreateTransferMutation, CreateTransferMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateTransferMutation, CreateTransferMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateTransferMutation, CreateTransferMutationVariables>(CreateTransferDocument, options);
}
export type CreateTransferMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateTransferMutation, CreateTransferMutationVariables>;
export const UpdateTransferDocument = gql`
    mutation UpdateTransfer($input: UpdateTransferInput!) {
  updateTransfer(input: $input) {
    ...TransferFields
  }
}
    ${TransferFieldsFragmentDoc}
${TransactionFieldsFragmentDoc}`;

/**
 * __useUpdateTransferMutation__
 *
 * To run a mutation, you first call `useUpdateTransferMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateTransferMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateTransferMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateTransferMutation(options: VueApolloComposable.UseMutationOptions<UpdateTransferMutation, UpdateTransferMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateTransferMutation, UpdateTransferMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateTransferMutation, UpdateTransferMutationVariables>(UpdateTransferDocument, options);
}
export type UpdateTransferMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateTransferMutation, UpdateTransferMutationVariables>;
export const DeleteTransferDocument = gql`
    mutation DeleteTransfer($id: ID!) {
  deleteTransfer(id: $id)
}
    `;

/**
 * __useDeleteTransferMutation__
 *
 * To run a mutation, you first call `useDeleteTransferMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteTransferMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteTransferMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteTransferMutation(options: VueApolloComposable.UseMutationOptions<DeleteTransferMutation, DeleteTransferMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteTransferMutation, DeleteTransferMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteTransferMutation, DeleteTransferMutationVariables>(DeleteTransferDocument, options);
}
export type DeleteTransferMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteTransferMutation, DeleteTransferMutationVariables>;
export const UpdateUserSettingsDocument = gql`
    mutation UpdateUserSettings($input: UpdateUserSettingsInput!) {
  updateUserSettings(input: $input) {
    interfaceLanguage
    transactionPatternsLimit
    voiceInputLanguage
    mcpToken
  }
}
    `;

/**
 * __useUpdateUserSettingsMutation__
 *
 * To run a mutation, you first call `useUpdateUserSettingsMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserSettingsMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useUpdateUserSettingsMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useUpdateUserSettingsMutation(options: VueApolloComposable.UseMutationOptions<UpdateUserSettingsMutation, UpdateUserSettingsMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<UpdateUserSettingsMutation, UpdateUserSettingsMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<UpdateUserSettingsMutation, UpdateUserSettingsMutationVariables>(UpdateUserSettingsDocument, options);
}
export type UpdateUserSettingsMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<UpdateUserSettingsMutation, UpdateUserSettingsMutationVariables>;
export const RegenerateMcpTokenDocument = gql`
    mutation RegenerateMcpToken {
  regenerateMcpToken {
    interfaceLanguage
    transactionPatternsLimit
    voiceInputLanguage
    mcpToken
  }
}
    `;

/**
 * __useRegenerateMcpTokenMutation__
 *
 * To run a mutation, you first call `useRegenerateMcpTokenMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useRegenerateMcpTokenMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useRegenerateMcpTokenMutation();
 */
export function useRegenerateMcpTokenMutation(options: VueApolloComposable.UseMutationOptions<RegenerateMcpTokenMutation, RegenerateMcpTokenMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<RegenerateMcpTokenMutation, RegenerateMcpTokenMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<RegenerateMcpTokenMutation, RegenerateMcpTokenMutationVariables>(RegenerateMcpTokenDocument, options);
}
export type RegenerateMcpTokenMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<RegenerateMcpTokenMutation, RegenerateMcpTokenMutationVariables>;
export const ConnectTelegramBotDocument = gql`
    mutation ConnectTelegramBot($token: String!) {
  connectTelegramBot(token: $token) {
    id
    maskedToken
  }
}
    `;

/**
 * __useConnectTelegramBotMutation__
 *
 * To run a mutation, you first call `useConnectTelegramBotMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useConnectTelegramBotMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useConnectTelegramBotMutation({
 *   variables: {
 *     token: // value for 'token'
 *   },
 * });
 */
export function useConnectTelegramBotMutation(options: VueApolloComposable.UseMutationOptions<ConnectTelegramBotMutation, ConnectTelegramBotMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<ConnectTelegramBotMutation, ConnectTelegramBotMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<ConnectTelegramBotMutation, ConnectTelegramBotMutationVariables>(ConnectTelegramBotDocument, options);
}
export type ConnectTelegramBotMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<ConnectTelegramBotMutation, ConnectTelegramBotMutationVariables>;
export const DisconnectTelegramBotDocument = gql`
    mutation DisconnectTelegramBot {
  disconnectTelegramBot
}
    `;

/**
 * __useDisconnectTelegramBotMutation__
 *
 * To run a mutation, you first call `useDisconnectTelegramBotMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDisconnectTelegramBotMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDisconnectTelegramBotMutation();
 */
export function useDisconnectTelegramBotMutation(options: VueApolloComposable.UseMutationOptions<DisconnectTelegramBotMutation, DisconnectTelegramBotMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DisconnectTelegramBotMutation, DisconnectTelegramBotMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DisconnectTelegramBotMutation, DisconnectTelegramBotMutationVariables>(DisconnectTelegramBotDocument, options);
}
export type DisconnectTelegramBotMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DisconnectTelegramBotMutation, DisconnectTelegramBotMutationVariables>;
export const CreateTrendPresetDocument = gql`
    mutation CreateTrendPreset($input: CreateTrendPresetInput!) {
  createTrendPreset(input: $input) {
    id
    periodUnit
    lookback
    currency
    categoryIds
    includeUncategorized
  }
}
    `;

/**
 * __useCreateTrendPresetMutation__
 *
 * To run a mutation, you first call `useCreateTrendPresetMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useCreateTrendPresetMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useCreateTrendPresetMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useCreateTrendPresetMutation(options: VueApolloComposable.UseMutationOptions<CreateTrendPresetMutation, CreateTrendPresetMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<CreateTrendPresetMutation, CreateTrendPresetMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<CreateTrendPresetMutation, CreateTrendPresetMutationVariables>(CreateTrendPresetDocument, options);
}
export type CreateTrendPresetMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<CreateTrendPresetMutation, CreateTrendPresetMutationVariables>;
export const DeleteTrendPresetDocument = gql`
    mutation DeleteTrendPreset($id: ID!) {
  deleteTrendPreset(id: $id)
}
    `;

/**
 * __useDeleteTrendPresetMutation__
 *
 * To run a mutation, you first call `useDeleteTrendPresetMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useDeleteTrendPresetMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useDeleteTrendPresetMutation({
 *   variables: {
 *     id: // value for 'id'
 *   },
 * });
 */
export function useDeleteTrendPresetMutation(options: VueApolloComposable.UseMutationOptions<DeleteTrendPresetMutation, DeleteTrendPresetMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<DeleteTrendPresetMutation, DeleteTrendPresetMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<DeleteTrendPresetMutation, DeleteTrendPresetMutationVariables>(DeleteTrendPresetDocument, options);
}
export type DeleteTrendPresetMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<DeleteTrendPresetMutation, DeleteTrendPresetMutationVariables>;
export const AskAssistantDocument = gql`
    mutation AskAssistant($input: AssistantInput!) {
  askAssistant(input: $input) {
    ... on AssistantSuccess {
      answer
      sessionId
      agentTrace {
        ...AgentTraceFields
      }
    }
    ... on AssistantFailure {
      message
      sessionId
      agentTrace {
        ...AgentTraceFields
      }
    }
  }
}
    ${AgentTraceFieldsFragmentDoc}`;

/**
 * __useAskAssistantMutation__
 *
 * To run a mutation, you first call `useAskAssistantMutation` within a Vue component and pass it any options that fit your needs.
 * When your component renders, `useAskAssistantMutation` returns an object that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - Several other properties: https://v4.apollo.vuejs.org/api/use-mutation.html#return
 *
 * @param options that will be passed into the mutation, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/mutation.html#options;
 *
 * @example
 * const { mutate, loading, error, onDone } = useAskAssistantMutation({
 *   variables: {
 *     input: // value for 'input'
 *   },
 * });
 */
export function useAskAssistantMutation(options: VueApolloComposable.UseMutationOptions<AskAssistantMutation, AskAssistantMutationVariables> | ReactiveFunction<VueApolloComposable.UseMutationOptions<AskAssistantMutation, AskAssistantMutationVariables>> = {}) {
  return VueApolloComposable.useMutation<AskAssistantMutation, AskAssistantMutationVariables>(AskAssistantDocument, options);
}
export type AskAssistantMutationCompositionFunctionResult = VueApolloComposable.UseMutationReturn<AskAssistantMutation, AskAssistantMutationVariables>;
export const GetAccountsDocument = gql`
    query GetAccounts {
  accounts {
    ...AccountFields
  }
}
    ${AccountFieldsFragmentDoc}`;

/**
 * __useGetAccountsQuery__
 *
 * To run a query within a Vue component, call `useGetAccountsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAccountsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetAccountsQuery();
 */
export function useGetAccountsQuery(options: VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetAccountsQuery, GetAccountsQueryVariables>(GetAccountsDocument, {}, options);
}
export function useGetAccountsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetAccountsQuery, GetAccountsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetAccountsQuery, GetAccountsQueryVariables>(GetAccountsDocument, {}, options);
}
export type GetAccountsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetAccountsQuery, GetAccountsQueryVariables>;
export const GetSupportedCurrenciesDocument = gql`
    query GetSupportedCurrencies {
  supportedCurrencies
}
    `;

/**
 * __useGetSupportedCurrenciesQuery__
 *
 * To run a query within a Vue component, call `useGetSupportedCurrenciesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSupportedCurrenciesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSupportedCurrenciesQuery();
 */
export function useGetSupportedCurrenciesQuery(options: VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>(GetSupportedCurrenciesDocument, {}, options);
}
export function useGetSupportedCurrenciesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>(GetSupportedCurrenciesDocument, {}, options);
}
export type GetSupportedCurrenciesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSupportedCurrenciesQuery, GetSupportedCurrenciesQueryVariables>;
export const GetCategoriesDocument = gql`
    query GetCategories($type: CategoryType) {
  categories(type: $type) {
    ...CategoryFields
  }
}
    ${CategoryFieldsFragmentDoc}`;

/**
 * __useGetCategoriesQuery__
 *
 * To run a query within a Vue component, call `useGetCategoriesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetCategoriesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetCategoriesQuery({
 *   type: // value for 'type'
 * });
 */
export function useGetCategoriesQuery(variables: GetCategoriesQueryVariables | VueCompositionApi.Ref<GetCategoriesQueryVariables> | ReactiveFunction<GetCategoriesQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetCategoriesQuery, GetCategoriesQueryVariables>(GetCategoriesDocument, variables, options);
}
export function useGetCategoriesLazyQuery(variables: GetCategoriesQueryVariables | VueCompositionApi.Ref<GetCategoriesQueryVariables> | ReactiveFunction<GetCategoriesQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetCategoriesQuery, GetCategoriesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetCategoriesQuery, GetCategoriesQueryVariables>(GetCategoriesDocument, variables, options);
}
export type GetCategoriesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetCategoriesQuery, GetCategoriesQueryVariables>;
export const GetTransactionsPaginatedDocument = gql`
    query GetTransactionsPaginated($pagination: PaginationInput, $filters: TransactionFilterInput) {
  transactions(pagination: $pagination, filters: $filters) {
    edges {
      node {
        ...TransactionFields
      }
      cursor
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
    totalCount
  }
}
    ${TransactionFieldsFragmentDoc}`;

/**
 * __useGetTransactionsPaginatedQuery__
 *
 * To run a query within a Vue component, call `useGetTransactionsPaginatedQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTransactionsPaginatedQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTransactionsPaginatedQuery({
 *   pagination: // value for 'pagination'
 *   filters: // value for 'filters'
 * });
 */
export function useGetTransactionsPaginatedQuery(variables: GetTransactionsPaginatedQueryVariables | VueCompositionApi.Ref<GetTransactionsPaginatedQueryVariables> | ReactiveFunction<GetTransactionsPaginatedQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>(GetTransactionsPaginatedDocument, variables, options);
}
export function useGetTransactionsPaginatedLazyQuery(variables: GetTransactionsPaginatedQueryVariables | VueCompositionApi.Ref<GetTransactionsPaginatedQueryVariables> | ReactiveFunction<GetTransactionsPaginatedQueryVariables> = {}, options: VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>(GetTransactionsPaginatedDocument, variables, options);
}
export type GetTransactionsPaginatedQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTransactionsPaginatedQuery, GetTransactionsPaginatedQueryVariables>;
export const GetTransferDocument = gql`
    query GetTransfer($id: ID!) {
  transfer(id: $id) {
    ...TransferFields
  }
}
    ${TransferFieldsFragmentDoc}
${TransactionFieldsFragmentDoc}`;

/**
 * __useGetTransferQuery__
 *
 * To run a query within a Vue component, call `useGetTransferQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTransferQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTransferQuery({
 *   id: // value for 'id'
 * });
 */
export function useGetTransferQuery(variables: GetTransferQueryVariables | VueCompositionApi.Ref<GetTransferQueryVariables> | ReactiveFunction<GetTransferQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTransferQuery, GetTransferQueryVariables>(GetTransferDocument, variables, options);
}
export function useGetTransferLazyQuery(variables?: GetTransferQueryVariables | VueCompositionApi.Ref<GetTransferQueryVariables> | ReactiveFunction<GetTransferQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransferQuery, GetTransferQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTransferQuery, GetTransferQueryVariables>(GetTransferDocument, variables, options);
}
export type GetTransferQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTransferQuery, GetTransferQueryVariables>;
export const GetTransactionPatternsDocument = gql`
    query GetTransactionPatterns($type: TransactionPatternType!) {
  transactionPatterns(type: $type) {
    accountId
    accountName
    categoryId
    categoryName
  }
}
    `;

/**
 * __useGetTransactionPatternsQuery__
 *
 * To run a query within a Vue component, call `useGetTransactionPatternsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTransactionPatternsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTransactionPatternsQuery({
 *   type: // value for 'type'
 * });
 */
export function useGetTransactionPatternsQuery(variables: GetTransactionPatternsQueryVariables | VueCompositionApi.Ref<GetTransactionPatternsQueryVariables> | ReactiveFunction<GetTransactionPatternsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>(GetTransactionPatternsDocument, variables, options);
}
export function useGetTransactionPatternsLazyQuery(variables?: GetTransactionPatternsQueryVariables | VueCompositionApi.Ref<GetTransactionPatternsQueryVariables> | ReactiveFunction<GetTransactionPatternsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>(GetTransactionPatternsDocument, variables, options);
}
export type GetTransactionPatternsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTransactionPatternsQuery, GetTransactionPatternsQueryVariables>;
export const GetByCategoryReportDocument = gql`
    query GetByCategoryReport($year: Int!, $month: Int, $type: ReportType!) {
  byCategoryReport(year: $year, month: $month, type: $type) {
    year
    month
    type
    categories {
      category {
        id
        name
        isArchived
      }
      currencyBreakdowns {
        currency
        totalAmount
        percentage
      }
      topTransactions {
        ...TransactionFields
      }
      totalTransactionCount
    }
    currencyTotals {
      currency
      totalAmount
    }
  }
}
    ${TransactionFieldsFragmentDoc}`;

/**
 * __useGetByCategoryReportQuery__
 *
 * To run a query within a Vue component, call `useGetByCategoryReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetByCategoryReportQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetByCategoryReportQuery({
 *   year: // value for 'year'
 *   month: // value for 'month'
 *   type: // value for 'type'
 * });
 */
export function useGetByCategoryReportQuery(variables: GetByCategoryReportQueryVariables | VueCompositionApi.Ref<GetByCategoryReportQueryVariables> | ReactiveFunction<GetByCategoryReportQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>(GetByCategoryReportDocument, variables, options);
}
export function useGetByCategoryReportLazyQuery(variables?: GetByCategoryReportQueryVariables | VueCompositionApi.Ref<GetByCategoryReportQueryVariables> | ReactiveFunction<GetByCategoryReportQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>(GetByCategoryReportDocument, variables, options);
}
export type GetByCategoryReportQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetByCategoryReportQuery, GetByCategoryReportQueryVariables>;
export const GetExpenseTrendDocument = gql`
    query GetExpenseTrend($input: ExpenseTrendInput!) {
  expenseTrend(input: $input) {
    points {
      periodStart
      amount
      isCurrent
    }
    pastMedian
    pastMedianAtSamePoint
    pastMean
    pastMeanAtSamePoint
    elapsedDays
  }
}
    `;

/**
 * __useGetExpenseTrendQuery__
 *
 * To run a query within a Vue component, call `useGetExpenseTrendQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetExpenseTrendQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetExpenseTrendQuery({
 *   input: // value for 'input'
 * });
 */
export function useGetExpenseTrendQuery(variables: GetExpenseTrendQueryVariables | VueCompositionApi.Ref<GetExpenseTrendQueryVariables> | ReactiveFunction<GetExpenseTrendQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>(GetExpenseTrendDocument, variables, options);
}
export function useGetExpenseTrendLazyQuery(variables?: GetExpenseTrendQueryVariables | VueCompositionApi.Ref<GetExpenseTrendQueryVariables> | ReactiveFunction<GetExpenseTrendQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>(GetExpenseTrendDocument, variables, options);
}
export type GetExpenseTrendQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetExpenseTrendQuery, GetExpenseTrendQueryVariables>;
export const GetTrendPresetsDocument = gql`
    query GetTrendPresets {
  trendPresets {
    id
    periodUnit
    lookback
    currency
    categoryIds
    includeUncategorized
  }
}
    `;

/**
 * __useGetTrendPresetsQuery__
 *
 * To run a query within a Vue component, call `useGetTrendPresetsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTrendPresetsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTrendPresetsQuery();
 */
export function useGetTrendPresetsQuery(options: VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>(GetTrendPresetsDocument, {}, options);
}
export function useGetTrendPresetsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>(GetTrendPresetsDocument, {}, options);
}
export type GetTrendPresetsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTrendPresetsQuery, GetTrendPresetsQueryVariables>;
export const GetTransactionDescriptionSuggestionsDocument = gql`
    query GetTransactionDescriptionSuggestions($searchText: String!) {
  transactionDescriptionSuggestions(searchText: $searchText)
}
    `;

/**
 * __useGetTransactionDescriptionSuggestionsQuery__
 *
 * To run a query within a Vue component, call `useGetTransactionDescriptionSuggestionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTransactionDescriptionSuggestionsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param variables that will be passed into the query
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTransactionDescriptionSuggestionsQuery({
 *   searchText: // value for 'searchText'
 * });
 */
export function useGetTransactionDescriptionSuggestionsQuery(variables: GetTransactionDescriptionSuggestionsQueryVariables | VueCompositionApi.Ref<GetTransactionDescriptionSuggestionsQueryVariables> | ReactiveFunction<GetTransactionDescriptionSuggestionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>(GetTransactionDescriptionSuggestionsDocument, variables, options);
}
export function useGetTransactionDescriptionSuggestionsLazyQuery(variables?: GetTransactionDescriptionSuggestionsQueryVariables | VueCompositionApi.Ref<GetTransactionDescriptionSuggestionsQueryVariables> | ReactiveFunction<GetTransactionDescriptionSuggestionsQueryVariables>, options: VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>(GetTransactionDescriptionSuggestionsDocument, variables, options);
}
export type GetTransactionDescriptionSuggestionsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTransactionDescriptionSuggestionsQuery, GetTransactionDescriptionSuggestionsQueryVariables>;
export const GetUserSettingsDocument = gql`
    query GetUserSettings {
  userSettings {
    interfaceLanguage
    transactionPatternsLimit
    voiceInputLanguage
    mcpToken
  }
}
    `;

/**
 * __useGetUserSettingsQuery__
 *
 * To run a query within a Vue component, call `useGetUserSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUserSettingsQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetUserSettingsQuery();
 */
export function useGetUserSettingsQuery(options: VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetUserSettingsQuery, GetUserSettingsQueryVariables>(GetUserSettingsDocument, {}, options);
}
export function useGetUserSettingsLazyQuery(options: VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetUserSettingsQuery, GetUserSettingsQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetUserSettingsQuery, GetUserSettingsQueryVariables>(GetUserSettingsDocument, {}, options);
}
export type GetUserSettingsQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetUserSettingsQuery, GetUserSettingsQueryVariables>;
export const GetSupportedInterfaceLanguagesDocument = gql`
    query GetSupportedInterfaceLanguages {
  supportedInterfaceLanguages
}
    `;

/**
 * __useGetSupportedInterfaceLanguagesQuery__
 *
 * To run a query within a Vue component, call `useGetSupportedInterfaceLanguagesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSupportedInterfaceLanguagesQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetSupportedInterfaceLanguagesQuery();
 */
export function useGetSupportedInterfaceLanguagesQuery(options: VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>(GetSupportedInterfaceLanguagesDocument, {}, options);
}
export function useGetSupportedInterfaceLanguagesLazyQuery(options: VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>(GetSupportedInterfaceLanguagesDocument, {}, options);
}
export type GetSupportedInterfaceLanguagesQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetSupportedInterfaceLanguagesQuery, GetSupportedInterfaceLanguagesQueryVariables>;
export const GetTelegramBotDocument = gql`
    query GetTelegramBot {
  telegramBot {
    id
    maskedToken
  }
}
    `;

/**
 * __useGetTelegramBotQuery__
 *
 * To run a query within a Vue component, call `useGetTelegramBotQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetTelegramBotQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useGetTelegramBotQuery();
 */
export function useGetTelegramBotQuery(options: VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<GetTelegramBotQuery, GetTelegramBotQueryVariables>(GetTelegramBotDocument, {}, options);
}
export function useGetTelegramBotLazyQuery(options: VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<GetTelegramBotQuery, GetTelegramBotQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<GetTelegramBotQuery, GetTelegramBotQueryVariables>(GetTelegramBotDocument, {}, options);
}
export type GetTelegramBotQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<GetTelegramBotQuery, GetTelegramBotQueryVariables>;
export const TestTelegramBotDocument = gql`
    query TestTelegramBot {
  testTelegramBot
}
    `;

/**
 * __useTestTelegramBotQuery__
 *
 * To run a query within a Vue component, call `useTestTelegramBotQuery` and pass it any options that fit your needs.
 * When your component renders, `useTestTelegramBotQuery` returns an object from Apollo Client that contains result, loading and error properties
 * you can use to render your UI.
 *
 * @param options that will be passed into the query, supported options are listed on: https://v4.apollo.vuejs.org/guide-composable/query.html#options;
 *
 * @example
 * const { result, loading, error } = useTestTelegramBotQuery();
 */
export function useTestTelegramBotQuery(options: VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables>> = {}) {
  return VueApolloComposable.useQuery<TestTelegramBotQuery, TestTelegramBotQueryVariables>(TestTelegramBotDocument, {}, options);
}
export function useTestTelegramBotLazyQuery(options: VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables> | VueCompositionApi.Ref<VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables>> | ReactiveFunction<VueApolloComposable.UseQueryOptions<TestTelegramBotQuery, TestTelegramBotQueryVariables>> = {}) {
  return VueApolloComposable.useLazyQuery<TestTelegramBotQuery, TestTelegramBotQueryVariables>(TestTelegramBotDocument, {}, options);
}
export type TestTelegramBotQueryCompositionFunctionResult = VueApolloComposable.UseQueryReturn<TestTelegramBotQuery, TestTelegramBotQueryVariables>;