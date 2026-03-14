import { schema, OutputType } from "./pdf_POST.schema";
import superjson from "superjson";
import pdfParse from "pdf-parse";
import { ZodError } from "zod";

export async function handle(request: Request) {
  const start = Date.now();
  try {
    const json = superjson.parse(await request.text());
    const { fileBase64 } = schema.parse(json);

    let buffer: Buffer;
    try {
      // Handle optional base64 data URI prefix
      const b64Data = fileBase64.includes("base64,")
        ? fileBase64.split("base64,")[1]
        : fileBase64;
      buffer = Buffer.from(b64Data, "base64");
    } catch (e) {
      return new Response(
        superjson.stringify({ error: "Invalid file encoding" }),
        { status: 400 }
      );
    }

    let data;
    try {
      data = await pdfParse(buffer);
    } catch (e) {
      return new Response(
        superjson.stringify({
          error:
            "Could not extract text from this PDF. The file may be corrupted or password-protected.",
        }),
        { status: 400 }
      );
    }

    if (!data || !data.text || !data.text.trim()) {
      return new Response(
        superjson.stringify({
          error:
            "This PDF appears to be scanned. OCR is not currently supported.",
        }),
        { status: 400 }
      );
    }

    let text = data.text;

    // Clean text
    // Remove common page number patterns
    text = text.replace(/^\s*\d+\s*$/gm, ""); // standalone numbers on lines
    text = text.replace(/^\s*Page \d+ of \d+\s*$/gm, ""); // Page X of Y
    text = text.replace(/^\s*-\s*\d+\s*-\s*$/gm, ""); // - X -

    // Normalize spaces and trim each line
    text = text
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .join("\n");

    // Collapse 3+ consecutive newlines into 2
    text = text.replace(/\n{3,}/g, "\n\n");

    // Final overall trim
    text = text.trim();

    if (text.length < 20) {
      return new Response(
        superjson.stringify({
          error:
            "This PDF appears to be scanned. OCR is not currently supported.",
        }),
        { status: 400 }
      );
    }

    console.log(`PDF extraction took ${Date.now() - start}ms`);

    return new Response(
      superjson.stringify({
        text,
        pageCount: data.numpages,
      } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        superjson.stringify({ error: error.errors[0]?.message || "Invalid input" }),
        { status: 400 }
      );
    }
    console.error("Error processing PDF:", error);
    return new Response(
      superjson.stringify({
        error: "An unexpected error occurred while processing the PDF",
      }),
      { status: 500 }
    );
  }
}