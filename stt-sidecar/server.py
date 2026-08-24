"""
Local speech-to-text sidecar.

Why this exists: NVIDIA's hosted catalog at integrate.api.nvidia.com has no ASR
model reachable over REST — its speech models (Parakeet, Canary, Riva) ship as
self-hosted NIM containers. So the web app does answers, notes and embeddings
against NVIDIA, and transcription happens here, on the machine the call is on.

A browser can only transcribe its own microphone through the Web Speech API, so
this process is the only way to get the *other* participant's audio into text.
That makes it required for interview mode, not an optimisation.

Protocol, kept deliberately small:

    GET  /health            -> {"ok": true, "model": "...", "device": "cpu"}
    WS   /ws?lang=en&speaker=them&rate=16000

    client -> server   raw little-endian int16 mono PCM frames
    server -> client   {"type":"partial","text":...}
                       {"type":"final","text":...,"confidence":0.0-1.0}

Run it with:  npm run sidecar
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
import time
from dataclasses import dataclass, field

import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-7s %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("stt")

# --- tuning -----------------------------------------------------------------
# These four numbers decide how the thing feels. They are the ones to change.

SAMPLE_RATE = 16_000
# How often a partial hypothesis is recomputed. Faster on CPU.
PARTIAL_EVERY_S = 0.5
# Silence that ends an utterance. Shorter = faster final results.
SILENCE_END_S = 0.45
# Hard cap: someone who talks for twenty seconds without a pause still gets
# their words committed rather than sitting in a buffer.
MAX_UTTERANCE_S = 15.0
# Anything quieter than this is treated as room noise.
ENERGY_THRESHOLD = 0.003
# Speech has to last this long to count, which kills keyboard clicks and coughs.
MIN_SPEECH_S = 0.2

# Model: small.en = best accuracy/speed balance on CPU. base.en = faster load, less accurate.
MODEL_NAME = os.environ.get("STT_MODEL", "small.en")
DEVICE = os.environ.get("STT_DEVICE", "cpu")
COMPUTE_TYPE = os.environ.get("STT_COMPUTE_TYPE", "int8")
HOST = os.environ.get("STT_HOST", "127.0.0.1")
PORT = int(os.environ.get("STT_PORT", "8756"))
MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")

# Pre-warm model on import for instant first request
_model = None
_model_lock = asyncio.Lock()

app = FastAPI(title="Parakeet STT sidecar")

# The browser page is served from localhost on another port, so every request
# here is cross-origin. Only ever bound to loopback.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_model = None
_model_lock = asyncio.Lock()


def load_model():
    """Loaded once, shared by every connection. Two streams, one model."""
    global _model
    if _model is not None:
        return _model

    from faster_whisper import WhisperModel

    log.info("loading %s on %s (%s)…", MODEL_NAME, DEVICE, COMPUTE_TYPE)
    started = time.monotonic()
    _model = WhisperModel(
        MODEL_NAME,
        device=DEVICE,
        compute_type=COMPUTE_TYPE,
        download_root=MODEL_DIR,
        cpu_threads=max(1, os.cpu_count() - 1),  # Use all but one CPU core
        num_workers=1,
    )
    log.info("model ready in %.1fs", time.monotonic() - started)
    return _model


async def warmup_model():
    """Pre-load model on startup so first request is instant."""
    global _model
    async with _model_lock:
        if _model is None:
            await asyncio.to_thread(load_model)
            log.info("Model pre-warmed and ready")


@app.get("/health")
async def health():
    return JSONResponse(
        {
            "ok": True,
            "model": MODEL_NAME,
            "device": DEVICE,
            "sampleRate": SAMPLE_RATE,
            "loaded": _model is not None,
        }
    )


@dataclass
class Utterance:
    """One stretch of speech, accumulating until silence closes it."""

    samples: list[np.ndarray] = field(default_factory=list)
    duration_s: float = 0.0
    silence_s: float = 0.0
    last_partial_at: float = 0.0
    last_partial_text: str = ""

    def add(self, chunk: np.ndarray) -> None:
        self.samples.append(chunk)
        self.duration_s += len(chunk) / SAMPLE_RATE

    def audio(self) -> np.ndarray:
        return np.concatenate(self.samples) if self.samples else np.zeros(0, np.float32)

    def reset(self) -> None:
        self.samples.clear()
        self.duration_s = 0.0
        self.silence_s = 0.0
        self.last_partial_at = 0.0
        self.last_partial_text = ""


def rms(chunk: np.ndarray) -> float:
    if chunk.size == 0:
        return 0.0
    return float(np.sqrt(np.mean(np.square(chunk))))


def is_flush(text: str | None) -> bool:
    """True for the client's end-of-stream marker, in either shape it may take."""
    if not text:
        return False
    stripped = text.strip()
    if stripped in ("flush", "eof"):
        return True
    try:
        return json.loads(stripped).get("type") in ("eof", "flush")
    except (ValueError, AttributeError):
        return False


async def transcribe(audio: np.ndarray, language: str | None) -> tuple[str, float]:
    """
    Runs the decoder off the event loop.

    faster-whisper is synchronous and CPU-bound; calling it inline would stall
    the socket that is still receiving audio, and the buffer would run away.
    """
    model = load_model()

    def run():
        segments, info = model.transcribe(
            audio,
            language=language,
            beam_size=1,
            best_of=1,
            temperature=0.0,
            vad_filter=False,
            condition_on_previous_text=False,
            without_timestamps=True,
        )
        parts, confidences = [], []
        for segment in segments:
            parts.append(segment.text)
            # avg_logprob is a log probability per token; exp() puts it back on
            # a 0-1 scale that the client can compare against a threshold.
            confidences.append(float(np.exp(segment.avg_logprob)))
        text = " ".join(p.strip() for p in parts if p.strip()).strip()
        confidence = float(np.mean(confidences)) if confidences else 0.0
        return text, min(1.0, max(0.0, confidence))

    return await asyncio.to_thread(run)


@app.websocket("/ws")
async def stream(socket: WebSocket):
    await socket.accept()

    params = socket.query_params
    language = (params.get("lang") or "en").split("-")[0] or None
    speaker = params.get("speaker") or "them"
    # "base.en" cannot decode anything else, so asking it to is a silent
    # mistranscription rather than an error.
    if MODEL_NAME.endswith(".en"):
        language = "en"

    log.info("stream open: speaker=%s lang=%s", speaker, language)

    # First load blocks; every connection after it is instant.
    async with _model_lock:
        await asyncio.to_thread(load_model)

    utterance = Utterance()
    speech_s = 0.0

    async def send(payload: dict) -> None:
        try:
            await socket.send_text(json.dumps(payload))
        except (WebSocketDisconnect, RuntimeError):
            raise WebSocketDisconnect()

    await send({"type": "ready", "model": MODEL_NAME})

    try:
        while True:
            message = await socket.receive()

            if message.get("type") == "websocket.disconnect":
                break

            raw = message.get("bytes")
            if raw is None:
                # The client sends {"type":"eof"} when the share stops, so the
                # half-finished sentence still lands instead of being dropped.
                if is_flush(message.get("text")) and utterance.samples:
                    final, confidence = await transcribe(utterance.audio(), language)
                    if final:
                        await send(
                            {"type": "final", "text": final, "confidence": confidence}
                        )
                    utterance.reset()
                    speech_s = 0.0
                continue

            chunk = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
            if chunk.size == 0:
                continue

            chunk_s = len(chunk) / SAMPLE_RATE
            loud = rms(chunk) >= ENERGY_THRESHOLD

            if loud:
                utterance.add(chunk)
                utterance.silence_s = 0.0
                speech_s += chunk_s
            elif utterance.samples:
                # Silence inside an utterance is kept: dropping it would splice
                # two half-words together and the decoder would hear one.
                utterance.add(chunk)
                utterance.silence_s += chunk_s
            else:
                continue

            now = time.monotonic()
            ended = utterance.silence_s >= SILENCE_END_S
            too_long = utterance.duration_s >= MAX_UTTERANCE_S

            if ended or too_long:
                if speech_s >= MIN_SPEECH_S:
                    final, confidence = await transcribe(utterance.audio(), language)
                    if final:
                        await send(
                            {"type": "final", "text": final, "confidence": confidence}
                        )
                utterance.reset()
                speech_s = 0.0
                continue

            if (
                speech_s >= MIN_SPEECH_S
                and now - utterance.last_partial_at >= PARTIAL_EVERY_S
            ):
                utterance.last_partial_at = now
                partial, _ = await transcribe(utterance.audio(), language)
                # Only send a partial that changed — the client redraws on every
                # message and a repeated hypothesis is a flicker for nothing.
                if partial and partial != utterance.last_partial_text:
                    utterance.last_partial_text = partial
                    await send({"type": "partial", "text": partial})

    except WebSocketDisconnect:
        pass
    except Exception as err:  # noqa: BLE001 - the socket must always close cleanly
        log.exception("stream failed: %s", err)
        try:
            await socket.send_text(json.dumps({"type": "error", "message": str(err)}))
        except Exception:
            pass
    finally:
        log.info("stream closed: speaker=%s", speaker)


def main() -> None:
    try:
        import uvicorn
    except ImportError:
        print(
            "Missing dependencies. Install them with:\n"
            "  pip install -r stt-sidecar/requirements.txt",
            file=sys.stderr,
        )
        raise SystemExit(1)

    os.makedirs(MODEL_DIR, exist_ok=True)
    
    # Pre-warm model in background so /health returns loaded=true faster
    import threading
    def prewarm():
        import asyncio
        asyncio.run(warmup_model())
    threading.Thread(target=prewarm, daemon=True).start()
    
    log.info("sidecar on http://%s:%s  (model %s)", HOST, PORT, MODEL_NAME)
    uvicorn.run(app, host=HOST, port=PORT, log_level="warning")


if __name__ == "__main__":
    main()
