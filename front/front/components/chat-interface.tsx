"use client"

import { useState, useEffect, useRef } from "react"
import { Mic, Send, Loader, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChatMessage } from "./chat-message"
import { ChatHistorySidebar } from "./chat-history-sidebar"
import {
  apiService,
  type ChatMessage as ChatMessageType,
  type ChatSession,
  type VoiceAuthResponse,
} from "@/lib/api-service"
import { useVoiceRecorder } from "@/hooks/use-voice-recorder"

interface ChatInterfaceProps {
  user: VoiceAuthResponse
  onLogout: () => void
  onAddUser: () => void
}

export function ChatInterface({ user, onLogout, onAddUser }: ChatInterfaceProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string>("")
  const [messages, setMessages] = useState<ChatMessageType[]>([])
  const [inputText, setInputText] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { isRecording, recordingTime, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()

  // Format recording time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  // Load chat sessions on mount
  useEffect(() => {
    if (user.userId) {
      loadSessions()
    }
  }, [user.userId])

  // Load chat history when active session changes
  useEffect(() => {
    if (activeSessionId && user.userId) {
      loadChatHistory()
    }
  }, [activeSessionId, user.userId])

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const loadSessions = async () => {
    if (!user.userId) return
    setIsLoading(true)
    try {
      const chatSessions = await apiService.getChatSessions(user.userId)
      setSessions(chatSessions)

      if (chatSessions.length > 0) {
        setActiveSessionId(chatSessions[0].id)
      } else {
        await handleNewChat()
      }
    } catch (error) {
      console.error(" Error loading sessions:", error)
      const mockSession: ChatSession = {
        id: "default-session",
        title: "New Chat",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      setSessions([mockSession])
      setActiveSessionId(mockSession.id)
    } finally {
      setIsLoading(false)
    }
  }

  const loadChatHistory = async () => {
    if (!user.userId || !activeSessionId) return
    try {
      const history = await apiService.getChatHistory(user.userId, activeSessionId)
      setMessages(history)
    } catch (error) {
      console.error(" Error loading history:", error)
      setMessages([])
    }
  }

  const handleNewChat = async () => {
    if (!user.userId) return
    try {
      const newSession = await apiService.createNewSession(user.userId, "New Chat")
      setSessions((prev) => [newSession, ...prev])
      setActiveSessionId(newSession.id)
      setMessages([])
    } catch (error) {
      console.error(" Error creating new session:", error)
      const mockSession: ChatSession = {
        id: `session-${Date.now()}`,
        title: "New Chat",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      setSessions((prev) => [mockSession, ...prev])
      setActiveSessionId(mockSession.id)
      setMessages([])
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    if (!user.userId) return
    try {
      await apiService.deleteSession(user.userId, sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))

      if (activeSessionId === sessionId) {
        const remaining = sessions.filter((s) => s.id !== sessionId)
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id)
        } else {
          handleNewChat()
        }
      }
    } catch (error) {
      console.error(" Error deleting session:", error)
    }
  }

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !user.userId || !activeSessionId) return

    setIsSendingMessage(true)
    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputText("")

    try {
      const response = await apiService.sendMessage(user.userId, activeSessionId, text)

      const assistantMessage: ChatMessageType = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error(" Error sending message:", error)
      const errorMessage: ChatMessageType = {
        id: (Date.now() + 2).toString(),
        role: "assistant",
        content: "Sorry, I couldn't process that. Please check your API connection.",
        timestamp: Date.now(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsSendingMessage(false)
    }
  }

const handleSendVoice = async () => {
  try {
      
    const audioBlob = await stopRecording()
    const response = await apiService.talkToBot(audioBlob)
    
    // Handle the response from the bot
    if (response) {
      // Assuming response contains a message or text field
      handleSendMessage(response.message || response.text || "[Voice message received]")
    }
  } catch (error) {
    console.error("Error sending voice:", error)
    // Optionally show error to user
  }
}

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-slate-900">
      {/* Sidebar */}
      <ChatHistorySidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={setActiveSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        isLoading={isLoading}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-800 to-purple-700 border-b border-purple-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src={user.userAvatar || "/placeholder.svg"}
              alt={user.userName}
              className="w-10 h-10 rounded-full border-2 border-purple-400"
            />
            <div>
              <h2 className="text-white font-semibold text-lg">PeepChat</h2>
              <p className="text-purple-200 text-sm">Welcome, {user.userName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={onAddUser}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              title="Add new user"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add User</span>
            </Button>
            <Button
              onClick={onLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Logout
            </Button>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center">
              <div>
                <h3 className="text-white text-xl font-semibold mb-2">Start a conversation</h3>
                <p className="text-purple-200">Use voice or text to chat with your assistant</p>
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <ChatMessage key={message.id} message={message} userAvatar={user.userAvatar} userName={user.userName} />
            ))
          )}
          {isSendingMessage && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
                <Loader className="w-5 h-5 text-white animate-spin" />
              </div>
              <div className="text-purple-200">Assistant is thinking...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-gradient-to-r from-purple-800 to-purple-700 border-t border-purple-600 px-6 py-4">
          {isRecording && (
            <div className="mb-4 p-3 bg-red-900/30 border border-red-700 rounded-lg flex items-center gap-3">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-300 text-sm">Recording... {formatTime(recordingTime)}</span>
              <Button
                onClick={cancelRecording}
                className="ml-auto bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm"
              >
                Cancel
              </Button>
            </div>
          )}

          <div className="flex gap-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !isSendingMessage) {
                  handleSendMessage(inputText)
                }
              }}
              placeholder="Type your message or use voice..."
              className="flex-1 bg-purple-700/50 text-white px-4 py-3 rounded-lg border border-purple-500 focus:outline-none focus:border-purple-400 placeholder-purple-300"
              disabled={isRecording || isSendingMessage}
            />

            {!isRecording ? (
              <Button
                onClick={startRecording}
                className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-lg border border-purple-500 transition-colors"
                title="Start voice recording"
              >
                <Mic className="w-5 h-5" />
              </Button>
            ) : (
              <Button
                onClick={handleSendVoice}
                className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-lg transition-colors"
                title="Send voice message"
              >
                <Mic className="w-5 h-5" />
              </Button>
            )}

            <Button
              onClick={() => handleSendMessage(inputText)}
              disabled={!inputText.trim() || isSendingMessage}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white p-3 rounded-lg transition-colors"
              title="Send message"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

