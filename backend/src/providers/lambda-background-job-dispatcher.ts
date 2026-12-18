import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { BackgroundJob } from "../ports/jobs";
import { BackgroundJobDispatcher } from "../ports/providers/background-job-dispatcher";

export class LambdaBackgroundJobDispatcher implements BackgroundJobDispatcher {
  private client: LambdaClient;

  constructor(
    private readonly backgroundJobFunctionName: string,
    lambdaClient?: LambdaClient,
  ) {
    this.client = lambdaClient ?? new LambdaClient({});
  }

  async dispatch(job: BackgroundJob): Promise<void> {
    const command = new InvokeCommand({
      FunctionName: this.backgroundJobFunctionName,
      InvocationType: "Event", // fire-and-forget async invocation
      Payload: Buffer.from(JSON.stringify(job)),
    });

    await this.client.send(command);
  }
}
