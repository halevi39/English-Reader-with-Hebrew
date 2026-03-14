import { schema, OutputType } from "./generateSpeech_POST.schema";
import { ttsProviders } from "../helpers/ttsProviders";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const json = superjson.parse(await request.text());
    const { text, voice, speed, accent, preferredProvider } = schema.parse(json);

    const result = await ttsProviders({ text, voice, speed, accent, preferredProvider });

    return new Response(
      superjson.stringify({
        audioBase64: result.audioBase64,
        providerUsed: result.providerUsed,
      } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in generateSpeech endpoint:", error);
    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
    });
  }
}