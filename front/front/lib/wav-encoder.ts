/**
 * WAV Encoder - Converts raw audio data to proper WAV format
 * WAV format structure:
 * - RIFF header (12 bytes)
 * - fmt sub-chunk (24 bytes)
 * - data sub-chunk (8 bytes + audio data)
 */

export class WAVEncoder {
  private sampleRate: number
  private channels: number
  private bitDepth: number

  constructor(sampleRate = 16000, channels = 1, bitDepth = 16) {
    this.sampleRate = sampleRate
    this.channels = channels
    this.bitDepth = bitDepth
  }

  /**
   * Encode raw audio samples to WAV format
   */
  encode(audioData: Float32Array[]): Blob {
    const numChannels = audioData.length
    const sampleCount = audioData[0]?.length || 0

    if (sampleCount === 0) {
      return new Blob([], { type: "audio/wav" })
    }

    const bytesPerSample = this.bitDepth / 8
    const blockAlign = numChannels * bytesPerSample

    // Calculate total file size
    const dataSize = sampleCount * blockAlign
    const fileSize = 36 + dataSize

    // Create buffer for WAV file
    const buffer = new ArrayBuffer(44 + dataSize)
    const view = new DataView(buffer)

    // Helper function to write string (little-endian)
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
      }
    }

    // RIFF header
    writeString(0, "RIFF")
    view.setUint32(4, fileSize, true) // file size - 8
    writeString(8, "WAVE")

    // fmt sub-chunk
    writeString(12, "fmt ")
    view.setUint32(16, 16, true) // fmt chunk size (16 bytes)
    view.setUint16(20, 1, true) // audio format (1 = PCM)
    view.setUint16(22, numChannels, true) // number of channels
    view.setUint32(24, this.sampleRate, true) // sample rate
    view.setUint32(28, this.sampleRate * blockAlign, true) // byte rate
    view.setUint16(32, blockAlign, true) // block align
    view.setUint16(34, this.bitDepth, true) // bits per sample

    // data sub-chunk
    writeString(36, "data")
    view.setUint32(40, dataSize, true) // data size

    let offset = 44
    for (let i = 0; i < sampleCount; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = audioData[ch]?.[i] || 0
        // Convert float [-1, 1] to 16-bit PCM
        const s = Math.max(-1, Math.min(1, sample))
        const pcm = s < 0 ? s * 0x8000 : s * 0x7fff
        view.setInt16(offset, pcm, true)
        offset += 2
      }
    }

    return new Blob([buffer], { type: "audio/wav" })
  }
}