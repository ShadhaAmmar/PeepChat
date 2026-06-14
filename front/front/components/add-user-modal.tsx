"use client"

import type React from "react"

import { useState, useRef } from "react"
import { X, Loader, Upload, Mic, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { apiService } from "@/lib/api-service"
import { useVoiceRecorder } from "@/hooks/use-voice-recorder"

interface AddUserModalProps {
  isOpen: boolean
  onClose: () => void
  onUserAdded: () => void
}

export function AddUserModal({ isOpen, onClose, onUserAdded }: AddUserModalProps) {
  const [name, setName] = useState("")
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>("")
  const [metadata, setMetadata] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<"info" | "photo" | "voice" | "confirm">("info")
  const photoInputRef = useRef<HTMLInputElement>(null)
  const { isRecording, recordingTime, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null)

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPhotoFile(file)
      const reader = new FileReader()
      reader.onload = (event) => {
        setPhotoPreview(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRecordVoice = async () => {
    await startRecording()
  }

  const handleStopVoice = async () => {
    const blob = await stopRecording()
    setVoiceBlob(blob)
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Please enter a name")
      return
    }
    if (!photoFile) {
      setError("Please upload a photo")
      return
    }
    if (!voiceBlob) {
      setError("Please record a voice sample")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const metadataObj = metadata
        ? Object.fromEntries(
            metadata
              .split("\n")
              .filter((line) => line.includes(":"))
              .map((line) => {
                const [key, value] = line.split(":").map((s) => s.trim())
                return [key, value]
              }),
          )
        : undefined

      await apiService.addNewUser(name, photoFile, voiceBlob, metadataObj)

      // Reset form
      setName("")
      setPhotoFile(null)
      setPhotoPreview("")
      setMetadata("")
      setVoiceBlob(null)
      setStep("info")
      onUserAdded()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add user")
      console.error("Error adding user:", err)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full border border-slate-700">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white text-xl font-semibold">Add New User</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex gap-2 mb-6">
          {["info", "photo", "voice", "confirm"].map((s, idx) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full ${
                ["info", "photo", "voice", "confirm"].indexOf(step) >= idx ? "bg-blue-600" : "bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 mb-4">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Step: Info */}
        {step === "info" && (
          <div className="space-y-4">
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter user's full name"
                className="w-full bg-slate-700 text-white px-4 py-2 rounded-lg border border-slate-600 focus:outline-none focus:border-blue-500 placeholder-slate-400"
              />
            </div>

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Additional Info (optional)</label>
              <textarea
                value={metadata}
                onChange={(e) => setMetadata(e.target.value)}
                placeholder="Key: value&#10;One per line"
                rows={3}
                className="w-full bg-slate-700 text-white px-4 py-2 rounded-lg border border-slate-600 focus:outline-none focus:border-blue-500 placeholder-slate-400 resize-none"
              />
            </div>

            <Button
              onClick={() => setStep("photo")}
              disabled={!name.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors"
            >
              Next: Photo
            </Button>
          </div>
        )}

        {/* Step: Photo */}
        {step === "photo" && (
          <div className="space-y-4">
            <div className="text-center">
              {photoPreview ? (
                <div className="mb-4">
                  <img
                    src={photoPreview || "/placeholder.svg"}
                    alt="Preview"
                    className="w-24 h-24 rounded-lg object-cover mx-auto"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 bg-slate-700 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <Upload className="w-8 h-8 text-slate-500" />
                </div>
              )}
            </div>

            <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />

            <Button
              onClick={() => photoInputRef.current?.click()}
              className="w-full bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 rounded-lg transition-colors"
            >
              {photoFile ? "Change Photo" : "Upload Photo"}
            </Button>

            <div className="flex gap-2">
              <Button
                onClick={() => setStep("info")}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Back
              </Button>
              <Button
                onClick={() => setStep("voice")}
                disabled={!photoFile}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Next: Voice
              </Button>
            </div>
          </div>
        )}

        {/* Step: Voice */}
        {step === "voice" && (
          <div className="space-y-4">
            <div className="text-center">
              <div
                className={`relative w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-all ${
                  isRecording
                    ? "bg-red-500/20 animate-pulse border-2 border-red-500"
                    : "bg-slate-700 border-2 border-slate-600"
                }`}
              >
                {isRecording ? <Square className="w-7 h-7 text-red-400" /> : <Mic className="w-7 h-7 text-slate-300" />}
              </div>

              {isRecording && (
                <p className="text-red-400 font-mono text-lg font-semibold mb-4">{formatTime(recordingTime)}</p>
              )}

              {voiceBlob && <p className="text-green-400 text-sm mb-4">Voice recorded successfully</p>}

              <p className="text-slate-400 text-sm mb-4">
                {isRecording
                  ? "Recording voice sample..."
                  : voiceBlob
                    ? "Voice sample ready"
                    : "Record 3-5 seconds of voice"}
              </p>
            </div>

            {!isRecording ? (
              <Button
                onClick={handleRecordVoice}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition-colors"
              >
                {voiceBlob ? "Re-record" : "Start Recording"}
              </Button>
            ) : (
              <Button
                onClick={handleStopVoice}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Stop Recording
              </Button>
            )}

            {isRecording && (
              <Button
                onClick={cancelRecording}
                className="w-full bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Cancel
              </Button>
            )}

            <div className="flex gap-2">
              <Button
                onClick={() => setStep("photo")}
                disabled={isRecording}
                className="flex-1 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Back
              </Button>
              <Button
                onClick={() => setStep("confirm")}
                disabled={!voiceBlob || isRecording}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors"
              >
                Next: Confirm
              </Button>
            </div>
          </div>
        )}

        {/* Step: Confirm */}
        {step === "confirm" && (
          <div className="space-y-4">
            <div className="bg-slate-700 rounded-lg p-4 space-y-3">
              <div>
                <p className="text-slate-400 text-sm">Name</p>
                <p className="text-white font-semibold">{name}</p>
              </div>
              {photoPreview && (
                <div>
                  <p className="text-slate-400 text-sm mb-2">Photo</p>
                  <img
                    src={photoPreview || "/placeholder.svg"}
                    alt="User"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                </div>
              )}
              {voiceBlob && (
                <div>
                  <p className="text-slate-400 text-sm mb-2">Voice Sample</p>
                  <p className="text-green-400 text-sm">Recorded successfully</p>
                </div>
              )}
            </div>

            <Button
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isLoading && <Loader className="w-4 h-4 animate-spin" />}
              {isLoading ? "Adding User..." : "Confirm & Add User"}
            </Button>

            <Button
              onClick={() => setStep("voice")}
              disabled={isLoading}
              className="w-full bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition-colors"
            >
              Back
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
