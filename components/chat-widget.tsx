'use client'

import React, { useRef, useEffect, useState } from 'react'
import { X, Send, MessageCircle, Phone, MessageSquareText, Minimize2 } from 'lucide-react'

type Lang = 'en' | 'fr' | 'es' | 'ht'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const PHONE = process.env.NEXT_PUBLIC_PHONE_E164 || '+18563902347'
const WA_DIGITS = (process.env.NEXT_PUBLIC_WHATSAPP_E164 ?? PHONE).replace(/\D/g, '')

// 🎄 Flip to false after Dec 25
const XMAS = true

const GREETINGS: Record<Lang, string> = {
  en: XMAS
    ? "🎄 Hi! I'm Sarah with Kolabo Studios. Happy holidays! We still have a few Christmas Mini spots left — $225 paid in full, through Dec 22. How can I help you?"
    : "Hi! I'm Sarah, your Kolabo Studios assistant. How can I help you today?",
  fr: XMAS
    ? "🎄 Bonjour ! Je suis Sarah de Kolabo Studios. Joyeuses fêtes ! Il reste quelques créneaux pour les Mini de Noël — $225 payé en totalité, jusqu'au 22 déc. Comment puis-je vous aider ?"
    : "Bonjour ! Je suis Sarah, l'assistante de Kolabo Studios. Comment puis-je vous aider ?",
  es: XMAS
    ? "🎄 ¡Hola! Soy Sarah de Kolabo Studios. ¡Felices fiestas! Todavía quedan algunos lugares para las Mini de Navidad — $225 pagado en su totalidad, hasta el 22 de dic. ¿En qué puedo ayudarte?"
    : "¡Hola! Soy Sarah, la asistente de Kolabo Studios. ¿En qué puedo ayudarte?",
  ht: XMAS
    ? "🎄 Bonjou ! Mwen se Sarah nan Kolabo Studios. Bònn fèt! Gen kèk plas ki rete pou Christmas Mini — $225 peye nèt, jiska 22 Desanm. Kijan mwen ka ede ou?"
    : "Bonjou ! Mwen se Sarah, asistan Kolabo Studios. Kijan mwen ka ede ou jodi a ?",
}

const PLACEHOLDERS: Record<Lang, string> = {
  en: 'Ask about services, pricing, booking…',
  fr: 'Posez votre question…',
  es: 'Pregunta sobre servicios, precios…',
  ht: 'Poze kesyon ou sou sèvis, pri, booking…',
}

const LANG_LABEL: Record<Lang, string> = {
  en: 'English', fr: 'Français', es: 'Español', ht: 'Kreyòl',
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showContactOptions, setShowContactOptions] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Reset chat when closed or language changes
  useEffect(() => {
    setMessages([{ role: 'assistant', content: GREETINGS[lang] }])
    setInput('')
  }, [lang])

  useEffect(() => {
    if (!open) {
      setMessages([{ role: 'assistant', content: GREETINGS[lang] }])
      setInput('')
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open && !minimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [messages, open, minimized])

  async function send() {
    const text = input.trim()
    if (!text || loading) return

    const next: Message[] = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      })

      if (!res.ok || !res.body) {
        setMessages([...next, { role: 'assistant', content: 'Chat is unavailable right now. Please call or WhatsApp us.' }])
        return
      }

      // Stream the response — show text as it arrives
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let reply = ''
      const streamBase = [...next, { role: 'assistant' as const, content: '' }]
      setMessages(streamBase)
      setLoading(false)

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        reply += decoder.decode(value, { stream: true })
        setMessages([...next, { role: 'assistant', content: reply }])
      }
    } catch {
      setMessages([...next, { role: 'assistant', content: 'Chat is unavailable right now. Please call or WhatsApp us.' }])
    } finally {
      setLoading(false)
    }
  }

  const waIntro = encodeURIComponent('Hi Kolabo Studios 👋\nI want to book a session.\n• Service:\n• Date:\n• Location:\n— Sent from kolabostudios.com')

  return (
    <>
      {/* Launcher button */}
      <div className="fixed right-4 bottom-4 md:right-6 md:bottom-6 z-[9999] flex flex-col items-end gap-2">
        {!open && (
          <button
            aria-label="Open chat"
            onClick={() => { setOpen(true); setMinimized(false) }}
            className="relative w-14 h-14 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 overflow-hidden border-2 border-primary"
          >
            <img src={XMAS ? "/sarah-avatar.webp" : "/sarah-avatar.png"} alt="Chat with Sarah" className="w-full h-full object-cover object-top" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white" />
          </button>
        )}
      </div>

      {/* Chat panel */}
      {open && (
        <div
          className={`fixed right-4 bottom-4 md:right-6 md:bottom-6 z-[9999] w-[calc(100vw-2rem)] max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col transition-all ${
            minimized ? 'h-14' : 'h-[520px] max-h-[80vh]'
          }`}
        >
          {/* Header */}
          <div
            className="relative flex items-center gap-3 px-4 py-3 text-white rounded-t-2xl shrink-0"
            style={XMAS ? { background: 'linear-gradient(135deg, #1a5c2a 0%, #8b0000 100%)' } : {}}
          >
            {XMAS && (
              <span className="absolute inset-x-0 top-0 flex justify-around px-2 pointer-events-none select-none text-[10px] opacity-40">
                {['❄','❄','❄','❄','❄','❄','❄','❄','❄','❄'].map((s,i)=><span key={i}>{s}</span>)}
              </span>
            )}
            <div className="relative">
              <img src={XMAS ? "/sarah-avatar.webp" : "/sarah-avatar.png"} alt="Sarah" className="w-8 h-8 rounded-full object-cover object-top" />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-tight">{XMAS ? '🎄 Sarah — Kolabo Studios' : 'Sarah — Kolabo Studios'}</p>
              <p className="text-xs text-white/70">{XMAS ? 'Happy Holidays! 🎁 Typically replies instantly' : 'Typically replies instantly'}</p>
            </div>
            <div className="flex items-center gap-1">
              {/* Language picker */}
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="text-xs bg-white/10 text-white border border-white/20 rounded px-1.5 py-0.5 mr-1"
                aria-label="Language"
              >
                {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
                  <option key={l} value={l} className="text-black">{LANG_LABEL[l]}</option>
                ))}
              </select>
              <button
                onClick={() => setMinimized((v) => !v)}
                className="grid place-items-center w-7 h-7 rounded-full hover:bg-white/20 transition"
                aria-label="Minimize"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="grid place-items-center w-7 h-7 rounded-full hover:bg-white/20 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-primary text-white rounded-br-sm'
                          : 'bg-white text-gray-800 border border-gray-100 shadow-sm rounded-bl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm text-gray-400">
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:300ms]" />
                      </span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Contact CTA — always visible */}
              <div className="shrink-0 px-3 py-2.5 border-t bg-gradient-to-r from-gray-50 to-white">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-2 text-center font-medium">Prefer to talk directly?</p>
                <div className="flex gap-2">
                  <a
                    href={`tel:${PHONE}`}
                    className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 active:scale-95 transition-all shadow-sm shadow-blue-200 group"
                  >
                    <span className="relative grid place-items-center">
                      <span className="absolute w-6 h-6 bg-white/30 rounded-full animate-ping group-hover:animate-none" />
                      <Phone className="w-4 h-4 text-white relative z-10" />
                    </span>
                    <span className="text-[11px] font-semibold text-white">Call</span>
                  </a>
                  <a
                    href={`sms:${PHONE}?&body=${waIntro}`}
                    className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl bg-gray-800 hover:bg-gray-900 active:scale-95 transition-all shadow-sm shadow-gray-200 group"
                  >
                    <span className="relative grid place-items-center">
                      <span className="absolute w-6 h-6 bg-white/20 rounded-full animate-ping [animation-delay:333ms] group-hover:animate-none" />
                      <MessageSquareText className="w-4 h-4 text-white relative z-10" />
                    </span>
                    <span className="text-[11px] font-semibold text-white">Text</span>
                  </a>
                  <a
                    href={`https://wa.me/${WA_DIGITS}?text=${waIntro}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] active:scale-95 transition-all shadow-sm shadow-green-200 group"
                  >
                    <span className="relative grid place-items-center">
                      <span className="absolute w-6 h-6 bg-white/30 rounded-full animate-ping [animation-delay:666ms] group-hover:animate-none" />
                      <MessageCircle className="w-4 h-4 text-white relative z-10" />
                    </span>
                    <span className="text-[11px] font-semibold text-white">WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Input */}
              <div className="flex items-center gap-2 px-3 py-2.5 border-t bg-white rounded-b-2xl shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  className="flex-1 text-sm bg-gray-100 rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-gray-400"
                  placeholder={PLACEHOLDERS[lang]}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                  disabled={loading}
                />
                <button
                  onClick={send}
                  disabled={!input.trim() || loading}
                  className="grid place-items-center w-8 h-8 rounded-full bg-primary text-white disabled:opacity-40 hover:bg-primary/90 transition"
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* Minimized bar */}
          {minimized && (
            <button
              className="flex-1 flex items-center px-4 gap-3 text-left"
              onClick={() => setMinimized(false)}
            >
              <img src={XMAS ? "/sarah-avatar.webp" : "/sarah-avatar.png"} alt="Sarah" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
              <span className="text-sm font-medium text-gray-700">Sarah — Kolabo Studios</span>
            </button>
          )}
        </div>
      )}
    </>
  )
}
