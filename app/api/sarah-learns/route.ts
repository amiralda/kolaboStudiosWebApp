import { NextRequest, NextResponse } from 'next/server'
import { put, list } from '@vercel/blob'

const ADMIN_TOKEN = process.env.SARAH_ADMIN_TOKEN || 'kolabo-admin'

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get('x-admin-token')
  return auth === ADMIN_TOKEN
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const [unknownBlobs, knowledgeBlobs] = await Promise.all([
      list({ prefix: 'sarah-unknown/' }),
      list({ prefix: 'sarah-knowledge/' }),
    ])

    let questions: { question: string; timestamp: string; answered: boolean }[] = []
    if (unknownBlobs.blobs.length > 0) {
      const latest = unknownBlobs.blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
      const res = await fetch(latest.url)
      questions = await res.json()
    }

    let learnedKnowledge = ''
    if (knowledgeBlobs.blobs.length > 0) {
      const latest = knowledgeBlobs.blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
      const res = await fetch(latest.url)
      learnedKnowledge = await res.text()
    }

    return NextResponse.json({ questions, learnedKnowledge })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { action, question, answer, learnedKnowledge } = await req.json()

    if (action === 'answer') {
      // Mark question as answered and add to knowledge
      const unknownBlobs = await list({ prefix: 'sarah-unknown/' })
      let questions: { question: string; timestamp: string; answered: boolean }[] = []

      if (unknownBlobs.blobs.length > 0) {
        const latest = unknownBlobs.blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
        const res = await fetch(latest.url)
        questions = await res.json()
      }

      questions = questions.map(q =>
        q.question === question ? { ...q, answered: true } : q
      )

      await put('sarah-unknown/questions.json', JSON.stringify(questions, null, 2), {
        access: 'public',
        addRandomSuffix: false,
      })

      // Append answer to knowledge base
      const knowledgeBlobs = await list({ prefix: 'sarah-knowledge/' })
      let existing = ''
      if (knowledgeBlobs.blobs.length > 0) {
        const latest = knowledgeBlobs.blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
        const res = await fetch(latest.url)
        existing = await res.text()
      }

      const newEntry = `\nQ: ${question}\nA: ${answer}\n`
      await put('sarah-knowledge/knowledge.txt', existing + newEntry, {
        access: 'public',
        addRandomSuffix: false,
      })

      return NextResponse.json({ ok: true })
    }

    if (action === 'save_knowledge') {
      await put('sarah-knowledge/knowledge.txt', learnedKnowledge, {
        access: 'public',
        addRandomSuffix: false,
      })
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
