import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  word: z.string().min(1, "Word is required"),
  sentence: z.string().min(1, "Sentence is required"),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  translation: string;
};

export const postTranslate = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/translate`, {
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
    throw new Error(errorObject.error);
  }
  
  return superjson.parse<OutputType>(await result.text());
};