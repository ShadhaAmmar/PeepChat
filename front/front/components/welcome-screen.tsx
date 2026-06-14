"use client"

import { useEffect, useState } from "react"
import type { VoiceAuthResponse } from "@/lib/api-service"

interface WelcomeScreenProps {
  user: VoiceAuthResponse
  onWelcomeComplete: () => void
}

export function WelcomeScreen({ user, onWelcomeComplete }: WelcomeScreenProps) {
  const [displayedText, setDisplayedText] = useState("")
  const [isAnimating, setIsAnimating] = useState(true)

  const greeting = `Welcome back, ${user.userName}! 👋`
  const message = "Your voice has been recognized. Ready to chat?"

  useEffect(() => {
    if (!isAnimating) return

    const fullText = `${greeting}\n\n${message}`
    let currentIndex = 0

    // Calculate duration: 5-7 seconds based on text length
    const textLength = fullText.length
    const baseDuration = 5000 // 5 seconds
    const extraTime = Math.min((textLength - 30) * 10, 2000) // Add up to 2 seconds
    const totalDuration = baseDuration + extraTime

    // Type out text
    const typingInterval = totalDuration / textLength

    const timer = setInterval(() => {
      if (currentIndex < fullText.length) {
        setDisplayedText(fullText.slice(0, currentIndex + 1))
        currentIndex++
      } else {
        setIsAnimating(false)
        clearInterval(timer)

        // Auto-transition after displaying all text
        const autoTransitionTimer = setTimeout(() => {
          onWelcomeComplete()
        }, 1000)

        return () => clearTimeout(autoTransitionTimer)
      }
    }, typingInterval)

    return () => clearInterval(timer)
  }, [isAnimating, user.userName, onWelcomeComplete])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-slate-900 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        {/* Avatar */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <img
              src={user.userAvatar || "/placeholder.svg"}
              alt={user.userName}
              className="w-32 h-32 rounded-full border-4 border-purple-400 shadow-lg shadow-purple-500/50 animate-pulse"
            />
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-purple-900 animate-bounce" />
          </div>
        </div>

        {/* Greeting Message */}
        <div className="mb-8">
          <p className="text-white font-mono text-lg leading-relaxed whitespace-pre-wrap min-h-24 flex items-center justify-center">
            {displayedText}
            {isAnimating && <span className="animate-pulse">▌</span>}
          </p>
        </div>

        {/* Logout Button */}
        <button
          onClick={() => {
            localStorage.removeItem("voiceAuth")
            window.location.reload()
          }}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors text-sm"
        >
          Logout
        </button>

        {/* Auto-transition indicator */}
        {isAnimating && (
          <div className="mt-8">
            <div className="inline-block">
              <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
              <div
                className="w-2 h-2 bg-purple-400 rounded-full animate-bounce inline-block mx-1"
                style={{ animationDelay: "0.1s" }}
              />
              <div
                className="w-2 h-2 bg-purple-400 rounded-full animate-bounce inline-block"
                style={{ animationDelay: "0.2s" }}
              />
            </div>
            <p className="text-purple-300 text-xs mt-2">Taking you to chat...</p>
          </div>
        )}
      </div>
    </div>
  )
}
