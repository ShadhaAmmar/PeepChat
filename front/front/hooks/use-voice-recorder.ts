"use client"

import { useState, useRef } from "react"
import { WAVEncoder } from "@/lib/wav-encoder"

export interface UseVoiceRecorderReturn {
  isRecording: boolean
  recordingTime: number
  startRecording: () => Promise<void>
  stopRecording: () => Promise<Blob>
  cancelRecording: () => void
}

export function useVoiceRecorder(): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const audioDataRef = useRef<Float32Array[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const sampleRateRef = useRef<number>(16000)

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      // Create audio context for raw audio data capture
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioContextRef.current = audioContext
      sampleRateRef.current = audioContext.sampleRate

      const source = audioContext.createMediaStreamSource(stream)

      // Create script processor for raw audio data
      const bufferSize = 4096
      const processor = audioContext.createScriptProcessor(bufferSize, 1, 1)
      processorRef.current = processor

      const audioData: Float32Array[] = []
      audioDataRef.current = audioData

      processor.onaudioprocess = (event) => {
        const channelData = event.inputBuffer.getChannelData(0)
        audioData.push(new Float32Array(channelData))
      }

      source.connect(processor)
      processor.connect(audioContext.destination)

      // Also use MediaRecorder for UI feedback
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder

      setRecordingTime(0)
      setIsRecording(true)

      mediaRecorder.start()

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)
    } catch (error) {
      console.error("[v0] Microphone access error:", error)
      alert("Please allow microphone access to use voice authentication")
    }
  }

  const stopRecording = (): Promise<Blob> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current) {
        resolve(new Blob())
        return
      }

      const processAudio = () => {
        const audioData = audioDataRef.current

        if (audioData.length > 0) {
          const totalLength = audioData.reduce((sum, chunk) => sum + chunk.length, 0)
          const combinedAudio = new Float32Array(totalLength)
          let offset = 0
          for (const chunk of audioData) {
            combinedAudio.set(chunk, offset)
            offset += chunk.length
          }

          const encoder = new WAVEncoder(sampleRateRef.current, 1, 16)
          const wavBlob = encoder.encode([combinedAudio])

          audioDataRef.current = []

          resolve(wavBlob)
        } else {
          resolve(new Blob([], { type: "audio/wav" }))
        }

        // Stop all tracks and clean up
        mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop())
        processorRef.current?.disconnect()
        audioContextRef.current?.close()
        setIsRecording(false)

        if (timerRef.current) {
          clearInterval(timerRef.current)
        }
      }

      mediaRecorderRef.current.onstop = processAudio
      mediaRecorderRef.current.stop()
    })
  }

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop())
      processorRef.current?.disconnect()
      audioContextRef.current?.close()
      setIsRecording(false)
      audioDataRef.current = []

      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  return {
    isRecording,
    recordingTime,
    startRecording,
    stopRecording,
    cancelRecording,
  }
}
