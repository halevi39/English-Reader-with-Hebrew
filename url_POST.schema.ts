import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  url: z.string().url("Invalid link format"),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  text: string;
  title?: string;
};

export const postExtractUrl = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/extract/url`, {
    method: "POST",
    body: superjson.stringify(validatedInput),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error || "Failed to extract article from URL");
  }

  return superjson.parse<OutputType>(await result.text());
};