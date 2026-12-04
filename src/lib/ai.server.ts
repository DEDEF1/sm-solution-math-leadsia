import { streamResponse } from "@lovable.dev/ai-gateway";

/** Generates a plain-text answer with the Lovable AI Gateway (streamed, read to the end). */
export async function generateText(prompt: string): Promise<string> {
  const stream = await streamResponse({ model: "openai/gpt-6.1-sol", input: prompt });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return text.trim();
}
