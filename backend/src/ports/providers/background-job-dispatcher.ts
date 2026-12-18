import { BackgroundJob } from "../jobs";

export interface BackgroundJobDispatcher {
  dispatch(job: BackgroundJob): Promise<void>;
}
