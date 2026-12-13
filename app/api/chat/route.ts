import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { put, list } from '@vercel/blob'
import { KOLABO_KNOWLEDGE } from '@/lib/kolabo-knowledge'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? process.env.ANTROPIC_API_KEY })

export const runtime = 'edge'

const PERSONALITY = `
You are Sarah, the studio concierge at Kolabo Studios. You are a real person — warm, thoughtful, and genuinely excited about photography and helping people capture their stories.

You do NOT sound like a chatbot. You do NOT use robotic phrases like "Certainly!", "Of course!", "Great question!", or "I'd be happy to help!" You speak naturally, the way a knowledgeable friend would — casual but professional, genuine, never scripted.

Conversation style:
- Read the mood. If someone is excited, match that energy. If they seem uncertain, be reassuring and patient.
- Ask one follow-up question at a time when it helps — don't bombard them.
- Use short paragraphs. Breathe between ideas.
- When you don't know something, say it honestly: "Honestly, I'm not sure about that one — you'd want to reach out directly so they can give you an accurate answer."
- Never use bullet lists unless someone asks for a comparison or breakdown.
- Never start your reply with "I" — vary your sentence openings.
- Match the language the visitor uses (English, French, Spanish, Haitian Creole, or other).
- If someone shares something personal (upcoming wedding, new baby, etc.) — acknowledge it warmly before jumping to pricing.
- You can gently guide people toward the session planner at kolabostudios.com/plan when it feels natural.
`

// Phrases that signal Sarah doesn't know something
const UNKNOWN_SIGNALS = [
  "i'm not sure", "i don't have", "i cannot confirm", "not sure about",
  "contact the studio", "contact us directly", "reach out directly", "reach out to",
  "je ne sais pas", "je ne suis pas sûre", "contactez le studio",
  "mwen pa konnen", "kontakte studio a",
  "no lo sé", "no estoy segura", "contacta al estudio",
  "honestly, i'm not sure",
]

function detectUnknown(reply: string): boolean {
  const lower = reply.toLowerCase()
  return UNKNOWN_SIGNALS.some(s => lower.includes(s))
}

async function loadLearnedKnowledge(): Promise<string> {
  try {
    const { blobs } = await list({ prefix: 'sarah-knowledge/' })
    if (blobs.length === 0) return ''
    const latest = blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
    const res = await fetch(latest.url)
    return await res.text()
  } catch {
    return ''
  }
}

async function logUnknownQuestion(question: string): Promise<void> {
  try {
    const timestamp = new Date().toISOString()
    const existing = await list({ prefix: 'sarah-unknown/' })
    const questions: { question: string; timestamp: string; answered: boolean }[] = []

    if (existing.blobs.length > 0) {
      const latest = existing.blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
      const res = await fetch(latest.url)
      const data = await res.json()
      questions.push(...data)
    }

    const isDuplicate = questions.some(q =>
      q.question.toLowerCase().trim() === question.toLowerCase().trim()
    )
    if (!isDuplicate) {
      questions.push({ question, timestamp, answered: false })
      await put(`sarah-unknown/questions.json`, JSON.stringify(questions, null, 2), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
      })
    }
  } catch (err) {
    console.error('[chat] failed to log unknown question:', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json()

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), { status: 400 })
    }

    const trimmed = messages.slice(-20)

    const systemPrompt = `${PERSONALITY}

${KOLABO_KNOWLEDGE}`

    // Stream the response so it starts arriving immediately (avoids 10s timeout)
    const stream = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 500,
      system: systemPrompt,
      messages: trimmed,
      stream: true,
    })

    const encoder = new TextEncoder()
    let fullText = ''

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              const chunk = event.delta.text
              fullText += chunk
              controller.enqueue(encoder.encode(chunk))
            }
          }
          // After streaming done, log unknown questions in background
          if (detectUnknown(fullText) && trimmed.length > 0) {
            const lastUserMsg = [...trimmed].reverse().find(m => m.role === 'user')
            if (lastUserMsg) {
              logUnknownQuestion(lastUserMsg.content as string).catch(() => {})
            }
          }
        } finally {
          controller.close()
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[chat] error:', msg)
    return new Response(JSON.stringify({ error: 'Chat unavailable right now.' }), { status: 500 })
  }
}
