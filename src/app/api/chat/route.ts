import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { SYSTEM_INSTRUCTION } from "@/lib/knowledge-base";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const MAX_HISTORY_MESSAGES = 16;
const MAX_MESSAGE_LENGTH = 2000;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured yet. Add it to your environment variables to enable live AI replies.",
      },
      { status: 503 }
    );
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { error: "Request must include a non-empty messages array." },
      { status: 400 }
    );
  }

  const sanitized: IncomingMessage[] = body.messages
    .filter(
      (item): item is IncomingMessage =>
        Boolean(item) &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== "user") {
    return NextResponse.json(
      { error: "The latest message must be a non-empty user prompt." },
      { status: 400 }
    );
  }

  // Gemini expects alternating/valid user-model turns starting with a user message.
  const firstUserIndex = sanitized.findIndex((msg) => msg.role === "user");
  const conversation = sanitized.slice(firstUserIndex);

  const contents = conversation.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const ai = new GoogleGenAI({ apiKey });

  const candidateModels = [
    process.env.GEMINI_MODEL,
    "gemini-3.8-flash",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
  ].filter((m): m is string => Boolean(m));

  // Deduplicate in case GEMINI_MODEL matches a built-in fallback
  const uniqueModels = [...new Set(candidateModels)];

  let reply: string | undefined;
  let lastError: unknown;

  for (const model of uniqueModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.4,
          maxOutputTokens: 500,
        },
      });

      const text = response.text?.trim();
      if (text) {
        reply = text;
        break;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Model ${model} failed, trying fallback...`, err);
    }
  }

  if (reply) {
    return NextResponse.json({ reply });
  }

  console.error("Gemini chat error details:", {
    message: lastError instanceof Error ? lastError.message : String(lastError),
    stack: lastError instanceof Error ? lastError.stack : undefined,
  });
  return NextResponse.json(
    {
      error:
        lastError instanceof Error
          ? `Gemini Error: ${lastError.message}`
          : "Unable to reach the assistant right now. Please try again or call (720) 555-0192.",
    },
    { status: 502 }
  );
}
