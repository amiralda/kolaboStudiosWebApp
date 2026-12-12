'use client'

import { useEffect, useState } from 'react'

interface Question {
  question: string
  timestamp: string
  answered: boolean
}

export default function SarahLearnsPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [learnedKnowledge, setLearnedKnowledge] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [knowledgeSaved, setKnowledgeSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  const [token, setToken] = useState('')
  const [tokenInput, setTokenInput] = useState('')
  const [authError, setAuthError] = useState(false)

  function handleLogin() {
    setToken(tokenInput)
    setAuthError(false)
  }

  useEffect(() => {
    if (!token) return
    fetch('/api/sarah-learns', { headers: { 'x-admin-token': token } })
      .then(r => { if (r.status === 401) { setAuthError(true); setToken(''); return null } return r.json() })
      .then(data => {
        if (!data) return
        setQuestions(data.questions || [])
        setLearnedKnowledge(data.learnedKnowledge || '')
        setLoading(false)
      })
  }, [token])

  async function handleAnswer(question: string) {
    const answer = answers[question]
    if (!answer?.trim()) return
    setSaving(question)
    await fetch('/api/sarah-learns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
      body: JSON.stringify({ action: 'answer', question, answer }),
    })
    setQuestions(qs => qs.map(q => q.question === question ? { ...q, answered: true } : q))
    setAnswers(a => ({ ...a, [question]: '' }))
    setSaving(null)
  }

  async function handleSaveKnowledge() {
    setSaving('knowledge')
    await fetch('/api/sarah-learns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
      body: JSON.stringify({ action: 'save_knowledge', learnedKnowledge }),
    })
    setSaving(null)
    setKnowledgeSaved(true)
    setTimeout(() => setKnowledgeSaved(false), 3000)
  }

  const unanswered = questions.filter(q => !q.answered)
  const answered = questions.filter(q => q.answered)

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-10">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sarah Learns</h1>
          <p className="text-gray-500 mt-1">Questions Sarah could not answer. Add your answers to teach her.</p>
        </div>

        {/* Login gate */}
        {!token && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-sm space-y-4">
            <p className="text-sm text-gray-600">Enter your admin token to continue.</p>
            {authError && <p className="text-sm text-red-500">Wrong token. Try again.</p>}
            <input
              type="password"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
              placeholder="Admin token"
              value={tokenInput}
              onChange={e => setTokenInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
            <button
              onClick={handleLogin}
              className="w-full py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition"
            >
              Enter
            </button>
          </div>
        )}

        {token && loading && <p className="text-gray-400">Loading...</p>}

        {/* Content only after login */}
        {/* Unanswered questions */}
        {token && !loading && unanswered.length === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-green-800 text-sm">
            No unanswered questions right now.
          </div>
        )}

        {token && unanswered.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-gray-700">Unanswered ({unanswered.length})</h2>
            {unanswered.map((q) => (
              <div key={q.question} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
                <p className="text-sm text-gray-500">{new Date(q.timestamp).toLocaleString()}</p>
                <p className="font-medium text-gray-900">"{q.question}"</p>
                <textarea
                  className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-400"
                  rows={3}
                  placeholder="Type Sarah's answer here..."
                  value={answers[q.question] || ''}
                  onChange={e => setAnswers(a => ({ ...a, [q.question]: e.target.value }))}
                />
                <button
                  onClick={() => handleAnswer(q.question)}
                  disabled={!answers[q.question]?.trim() || saving === q.question}
                  className="px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg disabled:opacity-40 hover:bg-teal-700 transition"
                >
                  {saving === q.question ? 'Saving...' : 'Teach Sarah'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Knowledge editor */}
        {token && (<div className="space-y-3">
          <h2 className="font-semibold text-gray-700">Sarah's Learned Knowledge</h2>
          <p className="text-sm text-gray-500">Edit directly to add, remove or update anything Sarah has learned.</p>
          <textarea
            className="w-full border border-gray-200 rounded-xl p-4 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white"
            rows={16}
            value={learnedKnowledge}
            onChange={e => setLearnedKnowledge(e.target.value)}
            placeholder="Nothing learned yet. Answer questions above and they'll appear here."
          />
          <button
            onClick={handleSaveKnowledge}
            disabled={saving === 'knowledge'}
            className="px-5 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg disabled:opacity-40 hover:bg-gray-700 transition"
          >
            {saving === 'knowledge' ? 'Saving...' : knowledgeSaved ? 'Saved!' : 'Save Knowledge'}
          </button>
        </div>)}

        {/* Answered questions */}
        {token && answered.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-gray-500 text-sm">Already answered ({answered.length})</h2>
            {answered.map((q) => (
              <div key={q.question} className="bg-white rounded-xl border border-gray-100 p-4 opacity-60">
                <p className="text-sm text-gray-700">"{q.question}"</p>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
