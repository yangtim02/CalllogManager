import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function createWavBuffer(sampleRate, durationSeconds, frequency1, frequency2) {
  const numSamples = sampleRate * durationSeconds;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); // 16-bit mono
  view.setUint16(34, 16, true); // 16-bit
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    
    if (t < 1.5) {
      // Telephone ring: double beep
      // First beep: 0.1s to 0.5s
      // Second beep: 0.7s to 1.1s
      const ring1 = t >= 0.1 && t < 0.5;
      const ring2 = t >= 0.7 && t < 1.1;
      if (ring1 || ring2) {
        // Dual tone: 440Hz + 480Hz
        sample = Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 480 * t);
        sample = sample * 0.4;
      }
    } else {
      // Alternating chat beeps
      // Speaker A (Caller): lower pitch (e.g. 300Hz), Speaker B (Called): higher pitch (e.g. 600Hz)
      const speechSec = t - 1.5;
      const turnIndex = Math.floor(speechSec / 1.5); // change turn every 1.5 seconds
      const isCaller = turnIndex % 2 === 0;
      const freq = isCaller ? frequency1 : frequency2;
      
      // Simulate speaking rhythm (speech rate / word envelope)
      // A simple amplitude envelope based on sine wave to simulate words
      const wordEnvelope = Math.max(0, Math.sin(2 * Math.PI * 2.5 * speechSec)); // 2.5 words per second
      
      // Speak tone
      sample = Math.sin(2 * Math.PI * freq * t) * wordEnvelope * 0.4;
    }

    const intVal = Math.min(1, Math.max(-1, sample)) * 0x7FFF;
    view.setInt16(offset, intVal, true);
    offset += 2;
  }

  return Buffer.from(buffer);
}

const soundDir = path.resolve(__dirname, 'public/sound');
if (!fs.existsSync(soundDir)) {
  fs.mkdirSync(soundDir, { recursive: true });
}

// Generate sound files for LOG-001 to LOG-006 with slightly different voices (frequencies)
const logs = ['LOG-001', 'LOG-002', 'LOG-003', 'LOG-004', 'LOG-005', 'LOG-006'];
logs.forEach((logId, index) => {
  const callerFreq = 260 + index * 40;  // 260Hz - 460Hz
  const calledFreq = 500 + index * 50;  // 500Hz - 750Hz
  const wavBuffer = createWavBuffer(8000, 10, callerFreq, calledFreq);
  const filePath = path.join(soundDir, `${logId}.wav`);
  fs.writeFileSync(filePath, wavBuffer);
  console.log(`Generated mock audio asset: ${filePath}`);
});
console.log('All mock sound assets successfully generated.');
