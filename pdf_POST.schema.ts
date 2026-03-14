import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  fileBase64: z
    .string()
    .min(1, "No file provided")
    .refine((val) => {
      // Calculate approximate size in bytes of the base64 string
      const padding = val.endsWith("==") ? 2 : val.endsWith("=") ? 1 : 0;
      const sizeInBytes = (val.length * 3) / 4 - padding;
      return sizeInBytes <= 15 * 1024 * 1024; // 15MB limit
    }, "File exceeds 15MB size limit"),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  text: string;
  pageCount: number;
};

export const postExtractPdf = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/extract/pdf`, {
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
    throw new Error(errorObject.error || "Failed to extract text from PDF");
  }

  return superjson.parse<OutputType>(await result.text());
};