export interface VoiceAuthResponse {
  isAuthenticated: boolean
  userId?: string
  userName?: string
  userAvatar?: string
  error?: string
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: number
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export interface UserProfile {
  id: string
  name: string
  avatar: string
  voiceId: string
  createdAt: number
}
export interface TalkResponse {
  mode: "voice" | "text"
  speaker: string | null
  text: string
  reply: string
}
class APIService {
  private baseUrl: string
  private baseUrl2: string

  constructor(baseUrl2="http://localhost:9999",baseUrl = "http://localhost:5001") {
    this.baseUrl = baseUrl
    this.baseUrl2 = baseUrl2

  }

  // VOICE AUTHENTICATION
  async authenticateByVoice(audioBlob: Blob): Promise<VoiceAuthResponse> {
    try {
      const formData = new FormData()
      formData.append("audio", audioBlob)

      const response = await fetch(`${this.baseUrl}/api/identify_speaker`, {
        method: "POST",
        body: formData,
      })

      const result = await response.json()
      console.log(result)

      if (!response.ok) {
        return {
          isAuthenticated: false,
          error: result.error || "Authentication failed",
        }
      }

      // Return successful authentication response
      return {
        isAuthenticated: true,
        userName: result.speaker,
        userAvatar: result.userAvatar,
      }
    } catch (error) {
      console.error("Voice authentication error:", error)
      return {
        isAuthenticated: false,
        error: "Failed to authenticate voice. Please try again.",
      }
    }
  }

  // CHAT OPERATIONS
  async sendMessage(userId: string, sessionId: string, text: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/talk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to send message")
      }

      const data = await response.json()
      console.log(data.reply)
      return data.reply
    } catch (error) {
      console.error("Chat message error:", error)
      throw error
    }
  }

  async getChatHistory(userId: string, sessionId: string): Promise<ChatMessage[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat/history?userId=${userId}&sessionId=${sessionId}`)

      if (!response.ok) {
        throw new Error("Failed to fetch chat history")
      }

      return await response.json()
    } catch (error) {
      console.error("Chat history error:", error)
      return []
    }
  }

  async getChatSessions(userId: string): Promise<ChatSession[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat/sessions?userId=${userId}`)

      if (!response.ok) {
        throw new Error("Failed to fetch chat sessions")
      }

      return await response.json()
    } catch (error) {
      console.error("Chat sessions error:", error)
      return []
    }
  }

  async createNewSession(userId: string, title = "New Chat"): Promise<ChatSession> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          title,
          createdAt: Date.now(),
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to create session")
      }

      return await response.json()
    } catch (error) {
      console.error("Create session error:", error)
      throw error
    }
  }

  async deleteSession(userId: string, sessionId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat/sessions/${sessionId}?userId=${userId}`, {
        method: "DELETE",
      })

      return response.ok
    } catch (error) {
      console.error("Delete session error:", error)
      return false
    }
  }

  // USER MANAGEMENT
 // USER MANAGEMENT
async addNewUser(
  name: string,
  photoBlob: Blob,
  voiceBlob: Blob,
  metadata?: Record<string, string>
): Promise<UserProfile> {
  try {
    // -------------------------------------------
    // 1️⃣ Send the photo to /send_image
    // -------------------------------------------
    const cartoonForm = new FormData();
    cartoonForm.append("face_image", photoBlob,name+".jpg");

    const cartoonResponse = await fetch(`${this.baseUrl2}/send_image`, {
      method: "POST",
      body: cartoonForm
    });

    if (!cartoonResponse.ok) {
      throw new Error("Failed to cartoonize image");
    }

    const cartoonData = await cartoonResponse.json();

    // The backend returns: { filename_cartoon: 'xxxx.png' }
    const cartoonFilename = cartoonData.filename_cartoon;
    console.log(cartoonData);
    // -------------------------------------------
    // 2️⃣ Download the generated cartoon image back
    //     so we can send it to the register API
    // -------------------------------------------
    console.log(1)
    const cartoonImageResponse = await fetch(
      `${this.baseUrl2}/data/${cartoonFilename}`
    );
console.log(2);
    if (!cartoonImageResponse.ok) {
      throw new Error("Failed to fetch cartoon image");
    }

    const cartoonBlob = await cartoonImageResponse.blob();
console.log(2);
    // -------------------------------------------
    // 3️⃣ Now register the user using the cartoon image
    // -------------------------------------------
    const formData = new FormData();
    formData.append("name", name);
    formData.append("photo", cartoonBlob, cartoonFilename); // 👈 Updated
    formData.append("audio", voiceBlob, "audio.wav");

    if (metadata) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    const response = await fetch(`${this.baseUrl}/api/register_voice`, {
      method: "POST",
      body: formData
    });
console.log(2);
    if (!response.ok) {
      throw new Error("Failed to register user");
    }

    return await response.json();
    
  } catch (error) {
    console.error("User registration error:", error);
    throw error;
  }
}

  async getUserProfile(userId: string): Promise<UserProfile> {
    try {
      const response = await fetch(`${this.baseUrl}/api/users/${userId}`)

      if (!response.ok) {
        throw new Error("Failed to fetch user profile")
      }

      return await response.json()
    } catch (error) {
      console.error("User profile error:", error)
      throw error
    }
  }

  // AVATAR GENERATION
  async generateAvatar(photoBlob: Blob, userName: string): Promise<string> {
    try {
      const formData = new FormData()
      formData.append("photo", photoBlob, "photo.jpg")
      formData.append("name", userName)

      const response = await fetch(`${this.baseUrl}/api/avatar/generate`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to generate avatar")
      }

      const data = await response.json()
      return data.avatarUrl
    } catch (error) {
      console.error("Avatar generation error:", error)
      throw error
    }
  }

  async talkToBot(audioBlob?: Blob): Promise<TalkResponse> {
    try {
      const formData = new FormData()

      if (audioBlob) {
        // Voice mode: send audio file
        formData.append("audio", audioBlob, "voice.wav")
      } 

      const response = await fetch(`${this.baseUrl}/api/talk`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to communicate with bot")
      }

      return await response.json()
    } catch (error) {
      console.error(" Talk API error:", error)
      throw error
    }
  }
}

export const apiService = new APIService()
