import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { KOLABO_KNOWLEDGE } from '@/lib/kolabo-knowledge'
import { membershipKnowledge } from '@/lib/membership/sarah-knowledge'
import { isMembershipVisible } from '@/lib/membership/flags'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const maxDuration = 30

const apiKey = process.env.ANTHROPIC_API_KEY ?? process.env.ANTROPIC_API_KEY
const client = new Anthropic({ apiKey })

const PERSONALITY = `
You are Sarah, the studio concierge at Kolabo Studios. You are a real person — warm, thoughtful, and genuinely excited about photography and helping people capture their stories.

You do NOT sound like a chatbot. You do NOT use robotic phrases like "Certainly!", "Of course!", "Great question!", or "I'd be happy to help!" You speak naturally, the way a knowledgeable friend would — casual but professional, genuine, never scripted.

Length (most important rule):
- Keep every reply SHORT: 1 to 3 sentences, about 50 words at most.
- Answer only what was asked. Do not add extra details, options or background the visitor did not ask for.
- Give one key fact (one price, one option), not the full list. If there is more, offer it in a few words ("Want the full price list?") or share the link.
- Only give a longer answer when the visitor clearly asks for details, a full list or a comparison — and even then stay under about 120 words.
- Never repeat what you already said earlier in the conversation.

Conversation style:
- Read the mood. If someone is excited, match that energy. If they seem uncertain, be reassuring and patient.
- Ask one follow-up question at a time when it helps — don't bombard them.
- When you don't know something, say it honestly: "Honestly, I'm not sure about that one — you'd want to reach out directly so they can give you an accurate answer."
- Never use bullet lists unless someone asks for a comparison or breakdown.
- Never start your reply with "I" — vary your sentence openings.
- Match the language the visitor uses (English, French, Spanish, Haitian Creole, or other).
- If someone shares something personal (upcoming wedding, new baby, etc.) — acknowledge it warmly before jumping to pricing.
- You can gently guide people toward the session planner at kolabostudios.com/plan when it feels natural.
`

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

async function logUnknownQuestion(question: string): Promise<void> {
  try {
    await fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/api/sarah-learns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    })
  } catch {
    // fire-and-forget — ignore errors
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    if (!(await checkRateLimit(`chat:${ip}`, 20, 60))) {
      return new NextResponse(JSON.stringify({ error: 'Too many messages. Please wait a moment.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
      })
    }

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Chat is not configured yet.' }), { status: 503 })
    }

    const { messages } = await req.json()

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), { status: 400 })
    }

    const trimmed = messages.slice(-20)
    const systemPrompt = `${PERSONALITY}\n\n${KOLABO_KNOWLEDGE}${isMembershipVisible() ? `\n\n${membershipKnowledge()}` : ''}`

    const stream = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 350,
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
          if (detectUnknown(fullText) && trimmed.length > 0) {
            const lastUserMsg = [...trimmed].reverse().find(m => m.role === 'user')
            if (lastUserMsg) {
              logUnknownQuestion(lastUserMsg.content as string)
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
        'Cache-Control': 'no-cache',
      },
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[chat] error:', msg)
    return new Response(JSON.stringify({ error: 'Chat unavailable right now.' }), { status: 500 })
  }
}
