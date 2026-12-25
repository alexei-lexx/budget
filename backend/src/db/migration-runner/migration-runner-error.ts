export class MigrationRunnerError extends Error {
  public code: string;
  public originalError?: unknown;

  constructor({
    message,
    code,
    originalError,
  }: {
    message: string;
    code: string;
    originalError?: unknown;
  }) {
    super(message);
    this.name = "MigrationRunnerError";
    this.code = code;
    this.originalError = originalError;
  }
}
