import { z } from "zod";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";

export const toolContextSchema = z.object({
  today: z.iso.date().transform(toDateString),
  userId: z.uuid().transform(toId),
});
