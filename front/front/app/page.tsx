"use client"

import { useState, useEffect } from "react"
import { VoiceAuthGate } from "@/components/voice-auth-gate"
import { ChatInterface } from "@/components/chat-interface"
import { WelcomeScreen } from "@/components/welcome-screen"
import { AddUserModal } from "@/components/add-user-modal"
import { GoodbyeScreen } from "@/components/goodbye-screen"
import type { VoiceAuthResponse } from "@/lib/api-service"

export default function Home() {
  const [auth, setAuth] = useState<VoiceAuthResponse | null>(null)
  const [showWelcome, setShowWelcome] = useState(false)
  const [showGoodbye, setShowGoodbye] = useState(false)
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if user is already authenticated (from localStorage)
    const savedAuth = localStorage.getItem("voiceAuth")
    if (savedAuth) {
      try {
        const parsed = JSON.parse(savedAuth)
        setAuth(parsed)
      } catch (error) {
        console.error(" Error parsing saved auth:", error)
        localStorage.removeItem("voiceAuth")
      }
    }
    setIsLoading(false)
  }, [])

  const handleAuthSuccess = (authResponse: VoiceAuthResponse) => {
    setAuth(authResponse)
    setShowWelcome(true)
    // Save auth to localStorage for session persistence
    localStorage.setItem("voiceAuth", JSON.stringify(authResponse))
  }

  const handleLogout = () => {
    setShowGoodbye(true)
  }

  const handleGoodbyeComplete = () => {
    setAuth(null)
    setShowGoodbye(false)
    localStorage.removeItem("voiceAuth")
  }

  const handleTestBypass = () => {
    const testAuth: VoiceAuthResponse = {
      userId: "test-user-123",
      userName: "Test User",
      userEmail: "test@example.com",
      userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=test",
      recognized: true,
    }
    handleAuthSuccess(testAuth)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-white text-2xl font-bold mb-4">Ibtchihel VIA</h1>
          <div className="inline-block">
            <div className="w-8 h-8 bg-purple-500 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {!auth ? (
        <>
          <button
            onClick={handleTestBypass}
            className="fixed top-4 right-4 px-3 py-1 text-xs font-semibold bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors z-50 opacity-75 hover:opacity-100"
            title="Test bypass - removes auth for testing"
          >
            Test Login
          </button>
          <VoiceAuthGate onAuthSuccess={handleAuthSuccess} />
        </>
      ) : showGoodbye && auth ? (
        <GoodbyeScreen user={auth} onGoodbyeComplete={handleGoodbyeComplete} />
      ) : showWelcome ? (
        <WelcomeScreen user={auth} onWelcomeComplete={() => setShowWelcome(false)} />
      ) : (
        <>
          <ChatInterface user={auth} onLogout={handleLogout} onAddUser={() => setIsAddUserOpen(true)} />
          <AddUserModal
            isOpen={isAddUserOpen}
            onClose={() => setIsAddUserOpen(false)}
            onUserAdded={() => setIsAddUserOpen(false)}
          />
        </>
      )}
    </>
  )
}
