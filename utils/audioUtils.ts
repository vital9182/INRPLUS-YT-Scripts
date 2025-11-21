
// From base64 to Uint8Array
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// From raw PCM to AudioBuffer
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}

/**
 * Converts a base64 encoded PCM audio string into a downloadable WAV file Blob.
 * @param base64Audio The base64 encoded audio data from the Gemini API.
 * @returns A Blob representing the WAV file.
 */
export function createDownloadableWav(base64Audio: string): Blob {
    const pcmData = decode(base64Audio);
    
    const sampleRate = 24000; // Gemini TTS provides 24000Hz audio
    const numChannels = 1;     // and it's mono
    const bitsPerSample = 16;  // The PCM data is 16-bit
    
    const dataSize = pcmData.length;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const byteRate = sampleRate * blockAlign;
    
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    
    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true); // chunkSize
    writeString(view, 8, 'WAVE');
    
    // "fmt " sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // audioFormat (1 for PCM)
    view.setUint16(22, numChannels, true); // numChannels
    view.setUint32(24, sampleRate, true); // sampleRate
    view.setUint32(28, byteRate, true); // byteRate
    view.setUint16(32, blockAlign, true); // blockAlign
    view.setUint16(34, bitsPerSample, true); // bitsPerSample
    
    // "data" sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true); // subchunk2Size
    
    // Write PCM data
    const pcmBytes = new Uint8Array(pcmData.buffer);
    for (let i = 0; i < pcmBytes.length; i++) {
        view.setUint8(44 + i, pcmBytes[i]);
    }

    return new Blob([view], { type: 'audio/wav' });
}

declare global {
    interface Window {
        lamejs: any;
    }
}

/**
 * Converts a base64 encoded PCM audio string into a downloadable MP3 file Blob using lamejs.
 * @param base64Audio The base64 encoded audio data from the Gemini API.
 * @returns A Blob representing the MP3 file.
 */
export function createDownloadableMp3(base64Audio: string): Blob {
    if (!window.lamejs) {
        console.error("lamejs library not loaded. Falling back to WAV generation logic or failing.");
        throw new Error("MP3 encoder library (lamejs) not loaded.");
    }

    const pcmData = decode(base64Audio);
    // Gemini sends 16-bit PCM. 
    // We need to create an Int16Array sharing the same buffer.
    const samples = new Int16Array(pcmData.buffer);

    const channels = 1;
    const sampleRate = 24000;
    const kbps = 128;
    
    const mp3encoder = new window.lamejs.Mp3Encoder(channels, sampleRate, kbps);
    const mp3Data = [];
    
    // Encode
    // Note: encodeBuffer takes Int16Array
    const mp3buf = mp3encoder.encodeBuffer(samples);
    if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
    }
    
    // Flush
    const endBuf = mp3encoder.flush();
    if (endBuf.length > 0) {
        mp3Data.push(endBuf);
    }

    return new Blob(mp3Data, { type: 'audio/mp3' });
}
