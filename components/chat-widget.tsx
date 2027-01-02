'use client'

import React, { useRef, useEffect, useState } from 'react'
import { X, Send, MessageCircle, Phone, MessageSquareText, Minimize2, Maximize2 } from 'lucide-react'

type Lang = 'en' | 'fr' | 'es' | 'ht'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const PHONE = process.env.NEXT_PUBLIC_PHONE_E164 || '+18564624062'
// Texts (SMS) and WhatsApp stay on (856) 595-5203 for now (Dany, Dec 30 2026).
const TEXT_WA_E164 = process.env.NEXT_PUBLIC_WHATSAPP_E164 || '+18565955203'
const WA_DIGITS = TEXT_WA_E164.replace(/\D/g, '')

// 🎄 Flip to false after Dec 25
const XMAS = (() => {
  const ny = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return ny <= '2026-12-22'
})()

// Small (192px, ~4 KB) versions of the avatar. The 1600px originals stay in
// /public as source files, but the 56px bubble should never load them.
const AVATAR = XMAS ? '/sarah-avatar-xmas-sm.webp' : '/sarah-avatar-sm.webp'

// Pop-up message next to the launcher, shown once per browser session
const TEASER_DELAY_MS = 6000
const TEASER_KEY = 'sarah-teaser-dismissed'

const TEASERS: Record<Lang, string> = {
  en: XMAS ? "🎄 Hi! I'm Sarah. Need help booking?" : "Hi! 👋 I'm Sarah. Need help booking?",
  fr: XMAS ? "🎄 Bonjour ! Je suis Sarah. Besoin d'aide pour réserver ?" : "Bonjour ! 👋 Je suis Sarah. Besoin d'aide pour réserver ?",
  es: XMAS ? "🎄 ¡Hola! Soy Sarah. ¿Necesitas ayuda para reservar?" : "¡Hola! 👋 Soy Sarah. ¿Necesitas ayuda para reservar?",
  ht: XMAS ? "🎄 Bonjou! Mwen se Sarah. Ou bezwen èd pou fè yon booking?" : "Bonjou! 👋 Mwen se Sarah. Ou bezwen èd pou fè yon booking?",
}

const TYPING: Record<Lang, string> = {
  en: 'Sarah is typing',
  fr: 'Sarah écrit',
  es: 'Sarah está escribiendo',
  ht: 'Sarah ap ekri',
}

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
  const [showTeaser, setShowTeaser] = useState(false)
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

  // Show the pop-up message once per session, a few seconds after the page loads
  useEffect(() => {
    if (open) { setShowTeaser(false); return }
    let dismissed = false
    try { dismissed = sessionStorage.getItem(TEASER_KEY) === '1' } catch { /* unavailable in private mode */ }
    if (dismissed) return
    const t = setTimeout(() => setShowTeaser(true), TEASER_DELAY_MS)
    return () => clearTimeout(t)
  }, [open])

  function dismissTeaser() {
    setShowTeaser(false)
    try { sessionStorage.setItem(TEASER_KEY, '1') } catch { /* unavailable in private mode */ }
  }

  function openChat() {
    dismissTeaser()
    setOpen(true)
    setMinimized(false)
  }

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
      <div className="fixed right-2 bottom-2 sm:right-4 sm:bottom-4 md:right-6 md:bottom-6 z-[9999] flex flex-col items-end gap-2">
        {!open && showTeaser && (
          <div className="relative max-w-[230px] animate-in fade-in slide-in-from-bottom-2 zoom-in-95 duration-300 motion-reduce:animate-none">
            <button
              onClick={openChat}
              className="block text-left bg-white text-gray-800 text-sm leading-snug rounded-2xl rounded-br-sm shadow-lg border border-gray-100 pl-3.5 pr-7 py-2.5 hover:shadow-xl transition-shadow"
            >
              {TEASERS[lang]}
            </button>
            <button
              onClick={dismissTeaser}
              aria-label="Dismiss"
              className="absolute top-1 right-1 grid place-items-center w-5 h-5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        {!open && (
          <div className="motion-safe:animate-sarah-float">
            <button
              aria-label="Open chat"
              onClick={openChat}
              className="relative block w-14 h-14 rounded-full shadow-lg hover:shadow-xl transition-transform hover:scale-105 border-2 border-primary motion-safe:animate-sarah-glow animate-in zoom-in-50 fade-in duration-500 motion-reduce:animate-none"
            >
              <img src={AVATAR} width={56} height={56} alt="Chat with Sarah" className="w-full h-full rounded-full object-cover object-top" />
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white" />
            </button>
          </div>
        )}
      </div>

      {/* Chat panel */}
      {open && (
        <div
          className={`fixed right-2 bottom-2 sm:right-4 sm:bottom-4 md:right-6 md:bottom-6 z-[9999] w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col transition-all animate-in fade-in slide-in-from-bottom-6 zoom-in-95 origin-bottom-right duration-300 motion-reduce:animate-none ${
            minimized ? 'h-14' : 'h-[min(520px,calc(100dvh-5rem))]'
          }`}
        >
          {/* Header */}
          <div
            className="relative flex items-center gap-3 px-4 py-3 text-white rounded-t-2xl shrink-0"
            style={{ background: XMAS ? 'linear-gradient(135deg, #1a5c2a 0%, #8b0000 100%)' : 'linear-gradient(135deg, #0f4c5c 0%, #1a7a8a 100%)' }}
          >
            {XMAS && (
              <span className="absolute inset-x-0 top-0 flex justify-around px-2 pointer-events-none select-none text-[10px] opacity-40">
                {['❄','❄','❄','❄','❄','❄','❄','❄','❄','❄'].map((s,i)=><span key={i}>{s}</span>)}
              </span>
            )}
            <div className="relative">
              <img src={AVATAR} width={32} height={32} alt="Sarah" className="w-8 h-8 rounded-full object-cover object-top" />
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
                className="grid place-items-center w-8 h-8 rounded-full bg-white/25 hover:bg-white/40 border border-white/40 transition text-white"
                aria-label={minimized ? "Expand" : "Minimize"}
                title={minimized ? "Expand" : "Minimize"}
              >
                {minimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setOpen(false)}
                className="grid place-items-center w-8 h-8 rounded-full bg-white/25 hover:bg-red-500/80 border border-white/40 transition text-white"
                aria-label="Close"
                title="Close"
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
                  <div key={i} className={`flex animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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
                  <div className="flex items-end gap-2 justify-start animate-in fade-in duration-200 motion-reduce:animate-none">
                    <img src={AVATAR} width={24} height={24} alt="" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
                    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-gray-400 inline-flex items-center gap-2">
                      <span>{TYPING[lang]}</span>
                      <span className="inline-flex gap-1" aria-hidden="true">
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
                    href={`sms:${TEXT_WA_E164}?&body=${waIntro}`}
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
              <img src={AVATAR} width={24} height={24} alt="Sarah" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
              <span className="text-sm font-medium text-gray-700">Sarah — Kolabo Studios</span>
            </button>
          )}
        </div>
      )}
    </>
  )
}
