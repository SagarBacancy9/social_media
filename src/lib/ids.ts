import { z } from "zod";

export const pgUuidRegex =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function pgUuid(message = "Invalid UUID") {
  return z.string().regex(pgUuidRegex, message);
}

