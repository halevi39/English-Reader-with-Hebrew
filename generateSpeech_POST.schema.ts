import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  text: z.string().min(1, "Text is required"),
  voice: z.enum(["alloy", "ash", "ballad", "cedar", "coral", "echo", "fable", "marin", "nova", "onyx", "sage", "shimmer", "verse"]),
  speed: z.number().min(0.5).max(2.0).default(1.0),
  accent: z.enum(["us", "uk"]),
  preferredProvider: z.enum(["openai", "elevenlabs"]).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  audioBase64: string;
  providerUsed: string;
};

export const postGenerateSpeech = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/generateSpeech`, {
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