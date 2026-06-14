"use client"

import type { ChatSession } from "@/lib/api-service"
import { Plus, Trash2, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ChatHistorySidebarProps {
  sessions: ChatSession[]
  activeSessionId: string
  onSelectSession: (sessionId: string) => void
  onNewChat: () => void
  onDeleteSession: (sessionId: string) => void
  isLoading?: boolean
}

export function ChatHistorySidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  isLoading = false,
}: ChatHistorySidebarProps) {
  return (
    <div className="w-full md:w-64 bg-gradient-to-b from-purple-900 to-purple-800 border-r border-purple-700 flex flex-col h-full">
      {/* New Chat Button */}
      <div className="p-4 border-b border-purple-700">
        <Button
          onClick={onNewChat}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">New Chat</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-purple-300 text-sm">Loading chats...</div>
        ) : sessions.length === 0 ? (
          <div className="p-4 text-center text-purple-400 text-sm">No chats yet</div>
        ) : (
          <div className="p-2">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`group flex items-center gap-2 p-3 rounded-lg mb-2 cursor-pointer transition-colors ${
                  activeSessionId === session.id ? "bg-purple-600 text-white" : "text-purple-200 hover:bg-purple-700/50"
                }`}
                onClick={() => onSelectSession(session.id)}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 text-sm truncate">{session.title}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteSession(session.id)
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-600/30 rounded transition-all"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
