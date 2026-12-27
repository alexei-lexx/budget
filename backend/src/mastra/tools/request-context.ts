import { z } from "zod";
import { toId } from "../../types/id";

// The user ID is not in the input schema of any tool,
// so the model cannot see or set it.
export const requestContextSchema = z.object({
  userId: z.uuid().transform(toId),
});
