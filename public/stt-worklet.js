/**
 * Audio capture worklet.
 *
 * Converts the render quantum's Float32 samples to 16-bit PCM and posts them
 * in ~64ms frames. The AudioContext that loads this is constructed at
 * 16000 Hz, so the browser has already resampled by the time audio arrives
 * here — no resampling logic in the hot path.
 *
 * Loaded from /public rather than a Blob URL so it shows up in DevTools as a
 * real file when the audio path needs debugging.
 */

const FRAME_SAMPLES = 1024; // 64ms at 16kHz

class PcmWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Int16Array(FRAME_SAMPLES);
    this.offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;

    // Mix every channel down to mono: tab audio is usually stereo, and
    // speech recognition wants one channel.
    const channels = input.length;
    const samples = input[0].length;

    for (let i = 0; i < samples; i++) {
      let sum = 0;
      for (let c = 0; c < channels; c++) sum += input[c][i];
      const mono = sum / channels;

      // Clamp before scaling; a value outside [-1, 1] would wrap around.
      const clamped = mono > 1 ? 1 : mono < -1 ? -1 : mono;
      this.buffer[this.offset++] = clamped * 0x7fff;

      if (this.offset === FRAME_SAMPLES) {
        // Copy: the port transfers ownership, and the buffer is reused.
        const frame = this.buffer.slice(0);
        this.port.postMessage(frame.buffer, [frame.buffer]);
        this.offset = 0;
      }
    }

    return true;
  }
}

registerProcessor("pcm-worklet", PcmWorklet);
