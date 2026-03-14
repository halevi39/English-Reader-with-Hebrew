import { schema, OutputType } from "./translate_POST.schema";
import superjson from "superjson";
import { db } from "../helpers/db";

export async function handle(request: Request) {
  try {
    const json = superjson.parse(await request.text());
    const { word, sentence } = schema.parse(json);

    // Normalize word: lowercase and strip leading/trailing punctuation
    const normalizedWord = word.toLowerCase().replace(/^[^a-z0-9à-ÿ]+|[^a-z0-9à-ÿ]+$/g, "");

    // Check DB cache first
    const cached = await db
      .selectFrom("wordTranslations")
      .select("translation")
      .where("word", "=", normalizedWord)
      .executeTakeFirst();

    if (cached) {
      console.log(`Cache hit for word: "${normalizedWord}"`);
      return new Response(
        superjson.stringify({ translation: cached.translation } satisfies OutputType),
        { status: 200 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }

    const prompt = `Translate the English word "${word}" into Hebrew as used in this sentence: "${sentence}". Return only the Hebrew translation. No explanation.`;

    const openAiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-5-mini",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!openAiResponse.ok) {
      const errorText = await openAiResponse.text();
      console.error("OpenAI API error:", errorText);
      throw new Error("Failed to translate the word using AI");
    }

    const data = await openAiResponse.json();
    const translation = data.choices[0]?.message?.content?.trim() || "";

    if (!translation) {
      throw new Error("Received empty translation from AI");
    }

    // Store the new translation in the DB
    try {
      await db
        .insertInto("wordTranslations")
        .values({ word: normalizedWord, translation, createdAt: new Date() })
        .onConflict((oc) => oc.column("word").doNothing())
        .execute();
    } catch (dbError) {
      console.error("Failed to cache translation in DB:", dbError);
      // Do not fail the request if DB insert fails
    }

    return new Response(
      superjson.stringify({ translation } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in translate endpoint:", error);
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    return new Response(
      superjson.stringify({ error: message }), 
      { status: 400 }
    );
  }
}