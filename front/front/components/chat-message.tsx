import type { ChatMessage as ChatMessageType } from "@/lib/api-service"
import { User, MessageCircle } from "lucide-react"

interface ChatMessageProps {
  message: ChatMessageType
  userAvatar?: string
  userName?: string
}

export function ChatMessage({ message, userAvatar, userName }: ChatMessageProps) {
  const isAssistant = message.role === "assistant"

  return (
    <div className={`flex gap-4 mb-6 ${isAssistant ? "justify-start" : "justify-end"}`}>
      {isAssistant && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center flex-shrink-0 shadow-lg shadow-purple-500/50 animate-neon-glow">
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
      )}

      <div className={`max-w-xs lg:max-w-md xl:max-w-lg ${isAssistant ? "text-left" : "text-right"}`}>
        <div
          className={`px-4 py-3 rounded-lg backdrop-blur-sm animate-float-bubble ${
            isAssistant
              ? "bg-gradient-to-br from-purple-700/50 to-purple-800/50 text-purple-50 border border-purple-600/50 shadow-lg shadow-purple-600/20 neon-border"
              : "bg-gradient-to-br from-purple-600 to-purple-700 text-white border border-purple-500/50 shadow-lg shadow-purple-500/30"
          }`}
        >
          <p className="text-sm leading-relaxed break-words">{message.content}</p>
        </div>
      </div>

      {!isAssistant && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cover bg-center border-2 border-purple-400/50 shadow-lg shadow-purple-400/30"
          style={{
            backgroundImage: userAvatar ? `url(${userAvatar})` : undefined,
          }}
        >
          {!userAvatar && <User className="w-5 h-5 text-purple-300" />}
        </div>
      )}
    </div>
  )
}
