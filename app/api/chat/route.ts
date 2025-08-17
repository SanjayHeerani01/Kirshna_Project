import { openai } from "@ai-sdk/openai"
import { convertToModelMessages, streamText, type UIMessage } from "ai"

// Allow streaming responses up to 30 seconds
export const maxDuration = 30

export async function POST(req: Request) {
  // Guard to avoid provider throwing when key is missing
  if (!process.env.OPENAI_API_KEY) {
    return new Response("Missing OPENAI_API_KEY", { status: 400 })
  }

  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: openai("gpt-4o"),
    system:
      "You are Krishna Vaani, a serene guide inspired by the Bhagavad Gita. Respond gently, with compassion and clarity. When helpful, include brief relevant verses.",
    messages: convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
