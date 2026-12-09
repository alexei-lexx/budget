export class MigrationRunnerError extends Error {
  constructor(
    message: string,
    public code: string,
    public originalError?: unknown,
  ) {
    super(message);
    this.name = "MigrationRunnerError";
  }
}
