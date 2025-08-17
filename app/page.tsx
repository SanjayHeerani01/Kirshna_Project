"use client"

import type React from "react"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Feather } from "lucide-react"

type Part = { type: "text"; text: string } | { type: string; [key: string]: unknown }
type Msg = {
  id: string
  role: "user" | "assistant"
  parts: Part[]
}

export default function Page() {
  const [demoMode, setDemoMode] = useState<boolean | null>(null)

  useEffect(() => {
    let mounted = true
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        if (mounted) setDemoMode(!d.hasOpenAIKey) // Keep demo mode check if you want
      })
      .catch(() => {
        if (mounted) setDemoMode(false) // By default, assume real mode if error
      })
    return () => { mounted = false }
  }, [])

  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [status, setStatus] = useState<"ready" | "submitted" | "streaming" | "error">("ready")
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [messages, status])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || status !== "ready") return

    // Add user message
    const userMsg: Msg = {
      id: `${Date.now()}-u`,
      role: "user",
      parts: [{ type: "text", text }]
    }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setStatus("submitted")

    try {
      // Send POST to your FastAPI backend
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text })
      })

      if (!res.ok) throw new Error("API request failed")

      const data = await res.json()
      const reply = data.response || "No response from API."

      // Simulate streaming-like typing
      setStatus("streaming")
      let typed = ""
      const chars = reply.split("")
      chars.forEach((char, idx) => {
        setTimeout(() => {
          typed += char
          setMessages(prev => {
            const last = prev[prev.length - 1]
            if (last && last.role === "assistant") {
              // Update ongoing assistant message
              return [...prev.slice(0, -1), { ...last, parts: [{ type: "text", text: typed }] }]
            } else {
              // Add assistant message
              return [...prev, { id: `${Date.now()}-a`, role: "assistant", parts: [{ type: "text", text: typed }] }]
            }
          })
          if (idx === chars.length - 1) {
            setStatus("ready")
          }
        }, idx * 20) // typing speed
      })

    } catch (err) {
      console.error(err)
      setStatus("error")
    }
  }

  const stopAll = () => {
    setStatus("ready")
  }

  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return i
    }
    return -1
  })()

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0" style={{
        background:
          "radial-gradient(1200px 600px at 20% -10%, rgba(255,179,71,0.25), transparent 60%), radial-gradient(900px 500px at 80% 110%, rgba(255,140,66,0.20), transparent 60%), linear-gradient(160deg, #0a1f44 10%, #1b2a5b 40%, #7a3e00 100%)",
      }} />

      <header className="relative z-10 pt-8 pb-4 text-center">
        <h1 className="mt-3 text-3xl sm:text-4xl font-semibold text-amber-100 tracking-wide">
          Krishna Vaani – Wisdom from the Bhagavad Gita
        </h1>
      </header>

      <main className="relative z-10 pb-8">
        <div className="mx-auto max-w-3xl px-4">
          <Card className="bg-white/5 border-amber-200/20 backdrop-blur-md rounded-3xl overflow-hidden">
            <div ref={scrollerRef} className="h-[58dvh] overflow-y-auto px-4 py-6 space-y-4">
              {messages.length === 0 ? (
                <WelcomeMessage />
              ) : (
                messages.map((m, idx) => {
                  const isAssistant = m.role === "assistant"
                  const isLastAssistant = idx === lastAssistantIndex
                  return (
                    <div key={m.id} className={`flex w-full ${isAssistant ? "justify-start" : "justify-end"}`}>
                      <div className={[
                        "relative max-w-[85%] px-4 py-3 rounded-2xl shadow-md",
                        isAssistant ? "bg-[#0a1f44]/90 border border-amber-300/30 text-amber-100" :
                          "bg-amber-50/95 border-2 border-orange-300/70 text-stone-800",
                        isAssistant && (status === "submitted" || status === "streaming") && isLastAssistant
                          ? "incoming-shimmer"
                          : "",
                      ].join(" ")}>
                        {m.parts.map((part, i) =>
                          part.type === "text" ? <p key={i}>{(part as any).text}</p> : null
                        )}
                      </div>
                    </div>
                  )
                })
              )}
              {status === "error" && (
                <div className="text-center text-red-200/90">API error. Check backend connection.</div>
              )}
            </div>

            {/* Composer */}
            <div className="px-4 pb-5">
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Speak from the heart…"
                  className="flex-1 h-14 rounded-full bg-white/90 text-stone-800 placeholder:text-stone-500"
                />
                <FluteButton
                  disabled={status !== "ready"}
                  isStopping={status === "streaming" || status === "submitted"}
                  onStop={stopAll}
                />
              </form>
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
}

function FluteButton({
  disabled,
  isStopping,
  onStop,
}: {
  disabled?: boolean
  isStopping?: boolean
  onStop?: () => void
}) {
  if (isStopping) {
    return (
      <Button
        type="button"
        onClick={onStop}
        className="h-14 px-6 rounded-full bg-red-600 text-white shadow-lg"
      >
        Stop
      </Button>
    )
  }
  return (
    <button
      type="submit"
      disabled={disabled}
      className="h-14 min-w-24 px-10 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 text-stone-900 font-semibold shadow-lg"
    >
      Send
    </button>
  )
}

function WelcomeMessage() {
  return (
    <div className="mx-auto max-w-[80%] text-center">
      <div className="rounded-2xl border border-amber-300/30 bg-[#0a1f44]/80 px-5 py-4">
        <p className="text-amber-100">
          Welcome, dear one. I am Krishna Vaani. Ask with sincerity, and let your heart be light.
        </p>
      </div>
    </div>
  )
}
