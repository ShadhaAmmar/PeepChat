"use client"

import { useState } from "react"
import { Mic, MicOff, Loader } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useVoiceRecorder } from "@/hooks/use-voice-recorder"
import { apiService, type VoiceAuthResponse } from "@/lib/api-service"

interface VoiceAuthGateProps {
  onAuthSuccess: (auth: VoiceAuthResponse) => void
}

export function VoiceAuthGate({ onAuthSuccess }: VoiceAuthGateProps) {
  const { isRecording, recordingTime, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isListening, setIsListening] = useState(false)

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handleStartListening = async () => {
    try {
      setError(null)
      setIsListening(true)
      await startRecording()
    } catch (err) {
      setError("Failed to start recording. Please check microphone permissions.")
      setIsListening(false)
    }
  }

  const handleStopListening = async () => {
    setIsListening(false)
    setIsAuthenticating(true)

    try {
      const audioBlob = await stopRecording()
      const response = await apiService.authenticateByVoice(audioBlob)
      console.log("Voice Auth Response:", response)
      if (response.isAuthenticated && response.userName) {

        onAuthSuccess({ userId: "test-user-123",
      userName: response.userName,
      userEmail: "test@example.com",
      userAvatar: "http://localhost:5001/cartoonimages/"+response.userName+".png",
      recognized: response.isAuthenticated,})
      } else {
        setError(response.error || "Voice not recognized. Please contact admin to register.")
      }
    } catch (err) {
      setError("Authentication failed. Please try again.")
      console.error(" Auth error:", err)
    } finally {
      setIsAuthenticating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-950 via-purple-900 to-slate-950 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-20 left-10 w-72 h-72 bg-purple-600/20 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-10 w-72 h-72 bg-purple-500/20 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />

      {/* Header */}
      <div className="text-center mb-12 relative z-10">
        <h1 className="text-5xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-300 via-purple-200 to-purple-300 mb-4 animate-neon-text">
          PeepCHAT
        </h1>
        <p className="text-purple-200 text-lg">Authenticate with your voice to continue</p>
      </div>

      {/* Microphone Status Card */}
      <div className="bg-gradient-to-b from-purple-900/80 to-purple-950/80 backdrop-blur-lg border border-purple-600/50 rounded-2xl p-8 max-w-md w-full relative z-10 neon-border">
        <div className="flex justify-center mb-8">
          <div className="relative w-24 h-24 flex items-center justify-center">
            {/* Outer glow ring */}
            <div
              className={`absolute w-24 h-24 rounded-full transition-all ${
                isRecording
                  ? "bg-red-500/20 animate-neon-glow border-2 border-red-500"
                  : "bg-purple-600/20 border-2 border-purple-500"
              }`}
            />

            {/* Main microphone button */}
            <div
              className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                isRecording ? "bg-red-600 animate-pulse" : "bg-gradient-to-br from-purple-500 to-purple-700"
              }`}
            >
              {isRecording ? <MicOff className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-white" />}
            </div>

            {/* Waveform bars during recording */}
            {isRecording && (
              <div className="absolute flex gap-1 items-center justify-center w-full h-full">
                <div className="w-1 bg-red-400/60 rounded-full animate-waveform" />
                <div className="w-1 bg-red-400/80 rounded-full animate-waveform-2" />
                <div className="w-1 bg-red-400/60 rounded-full animate-waveform-3" />
              </div>
            )}
          </div>
        </div>

        {/* Recording Time */}
        {isRecording && (
          <div className="text-center mb-6 animate-slide-left">
            <p className="text-3xl font-mono text-red-400 font-semibold animate-pulse">{formatTime(recordingTime)}</p>
            <p className="text-purple-300 text-sm mt-2">Recording...</p>
          </div>
        )}

        {/* Status Messages */}
        {!isRecording && !isAuthenticating && (
          <div className="text-center mb-6">
            <p className="text-purple-200 text-sm">Click the button below and speak naturally for 3-5 seconds</p>
          </div>
        )}

        {isAuthenticating && (
          <div className="text-center mb-6 animate-slide-left">
            <Loader className="w-6 h-6 text-purple-400 animate-spin mx-auto mb-2" />
            <p className="text-purple-200 text-sm">Verifying voice...</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/40 border border-red-600/60 rounded-lg p-4 mb-6 neon-border animate-slide-left">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex gap-4">
          {!isRecording ? (
            <Button
              onClick={handleStartListening}
              disabled={isAuthenticating}
              className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-semibold py-3 rounded-lg transition-all neon-border"
            >
              {isAuthenticating ? "Authenticating..." : "Start Listening"}
            </Button>
          ) : (
            <>
              <Button
                onClick={handleStopListening}
                disabled={isAuthenticating}
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white font-semibold py-3 rounded-lg transition-all"
              >
                Stop & Verify
              </Button>
              <Button
                onClick={cancelRecording}
                disabled={isAuthenticating}
                className="flex-1 bg-gradient-to-r from-purple-700 to-purple-800 hover:from-purple-600 hover:to-purple-700 text-white font-semibold py-3 rounded-lg transition-all"
              >
                Cancel
              </Button>
            </>
          )}
        </div>

        {/* Help Text */}
        <p className="text-purple-400 text-xs text-center mt-6">
          Not recognized?{" "}
          <span className="text-purple-300 cursor-pointer hover:text-purple-200 hover:underline transition-colors">
            Contact admin to register
          </span>
        </p>
      </div>
    </div>
  )
}
