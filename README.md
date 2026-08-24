# parakeet-web

A working clone of [parakeet-ai.com](https://www.parakeet-ai.com/): real-time
interview assistance. It listens to a meeting running in a browser tab,
transcribes both sides, detects questions as they are asked, and streams back an
answer grounded in the CV you uploaded. Afterwards it writes notes.

Next.js 15 (App Router) · TypeScript · Tailwind v4 · Prisma + SQLite ·
NVIDIA Nemotron for language · local faster-whisper for speech.

---

## What it does

**Landing** — full marketing site: hero, feature sections, pricing (credit packs
and subscriptions), reviews, FAQ, comparison page, tutorials, support, and legal
pages.

**Dashboard** — sessions table, CVs & Resumes, Documents, Settings, Credits &
plans with a ledger.

**Live session** — the actual product:

- Captures the meeting from a shared browser tab plus your microphone, as two
  separately-labelled speakers.
- Streams a transcript, detects questions with a heuristic and a model
  tie-breaker, and streams an answer to each one.
- Retrieves the relevant parts of your CV and documents per question, so answers
  are about your experience rather than the topic in general.
- **Screenshot** sends a frame of the shared tab to the model, for coding rounds
  where the problem is on screen and never spoken.
- **Ask AI** is a chat against the transcript, for anything the detector missed.
- A phone view of the same call, for reading away from the camera.
- Mock interview mode: the model plays interviewer, asks out loud, and suggests
  an answer beside the question.

**After the call** — transcript, every detected question with its answer, AI
Notes from the deep model, and Markdown/JSON export.

---

## Setup

Requires **Node 20+** and **Python 3.9+**.

```bash
npm install
```

### 1. Environment

`.env` is committed and holds only the database path — the Prisma CLI reads
`.env`, not `.env.local`, which is why it exists separately.

Create `.env.local` for the secrets:

```
NVIDIA_API_KEY=nvapi-...
AUTH_SECRET=<32+ random characters>
STT_SIDECAR_URL=ws://127.0.0.1:8756/ws

NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL_FAST=nvidia/nemotron-3.5-lightning-30b-a3b
NVIDIA_MODEL_DEEP=nvidia/nemotron-3-ultra-550b-a55b
NVIDIA_MODEL_EMBED=nvidia/nemotron-3-embed-1b
```

Get a key from [build.nvidia.com](https://build.nvidia.com/). For `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Database

```bash
npm run db:push
```

Optionally load demo data — one finished interview with a transcript, answers and
AI Notes, plus a CV and two other sessions:

```bash
npm run db:seed
```

That creates `demo@parakeet.local` / `demo1234`.

### 3. Transcription sidecar

**Required to hear the other participant.** See
[Why a sidecar](#why-a-sidecar) below.

```bash
pip install -r stt-sidecar/requirements.txt
npm run sidecar
```

First run downloads a Whisper model (~75 MB for the `base.en` default). Wait for
it to log that the model is ready. Check it with:

```bash
curl http://127.0.0.1:8756/health
```

Have a GPU? Roughly 5× faster:

```bash
STT_DEVICE=cuda STT_COMPUTE_TYPE=float16 STT_MODEL=small.en npm run sidecar
```

### 4. Run

```bash
npm run dev
```

http://localhost:3000. Keep the sidecar running in its own terminal.

---

## Using it in a real call

1. Create a session. **Fill in the role, the company, and paste the job
   description into the context box** — this is sent ahead of everything
   retrieved from your CV and is the biggest single lever on answer quality.
2. Attach a CV. Wait for its status to read **Ready**; `Failed` means a scanned
   PDF with no text layer.
3. Press **Start**. In the share dialog choose the **Chrome Tab** tab, pick the
   meeting, and **tick "Also share tab audio"**. Window and screen shares
   frequently carry no audio at all, which is the single most common reason
   nothing appears under *Them*.
4. Put this app on a second monitor or open the **Phone view**. Reading from a
   window beside your camera looks exactly like reading from a window beside
   your camera.
5. Read the first sentence of an answer, then talk from your own memory.
6. Afterwards, open the session and press **Generate AI Notes**.

Do a dry run against a YouTube video before you need it for real.

---

## Why a sidecar

NVIDIA's hosted catalogue at `integrate.api.nvidia.com` has **no ASR model
reachable over REST**. Their speech models — Parakeet, Canary, Riva — ship as
self-hosted NIM containers, not as an endpoint you can POST audio to. So
Nemotron does answers, notes and embeddings, and speech-to-text is a separate
concern.

Transcription sits behind one interface with three implementations, chosen at
runtime:

| Provider | Hears | Notes |
| --- | --- | --- |
| **Sidecar** (faster-whisper) | Both sides | Local, no audio leaves the machine. The only option that can transcribe the interviewer. |
| **Browser** (Web Speech API) | Your mic only | Chrome/Edge only. Reads the system default input device, so it cannot be pointed at a captured tab. |
| **Mock** | Nothing | Canned lines, for developing the UI without audio. |

`preferred: "auto"` picks the sidecar when it answers on `/health`, and falls
back to the browser for your own microphone. For the *them* stream there is no
fallback — it fails loudly rather than silently transcribing the wrong thing.

A useful consequence: **call audio never leaves your computer.** Only text goes
to NVIDIA — the question, a few recent transcript lines, and any retrieved CV
snippets.

---

## Architecture

```
src/
  app/
    (marketing)/       landing, pricing, compare, tutorials, support, legal
    (app)/             dashboard, sessions, cvs, documents, settings, upgrade
    auth/              sign in / sign up
    live/[id]/         the live call — outside (app), no sidebar, full height
    mobile/[id]/       second-screen mirror, polled
    api/               answer, classify, chat, notes, mock, heartbeat, export
  components/
    live/              use-live-engine.ts + the four panels it drives
    app/               dashboard pieces
    marketing/         landing sections
    ui.tsx             shared primitives
  lib/
    nvidia.ts          chat + embeddings, SSE streaming
    stt.ts             the three-provider transcription interface
    questions.ts       question detection
    rag.ts             chunking, cosine retrieval
    credits.ts         ledger writes
    billing.ts         credits <-> seconds
stt-sidecar/
  server.py            FastAPI + faster-whisper over a WebSocket
prisma/
  schema.prisma
  seed.ts
```

Three decisions worth knowing about:

**The whole live call is one hook.** `use-live-engine.ts` owns capture,
transcription, detection, answering, chat, screenshots and billing. Everything
read inside an async callback is held in a ref: a five-minute call makes
hundreds of these, and a stale closure would silently answer in the wrong
language or bill against a session that already ended.

**Two models, chosen per job.** `nemotron-3.5-lightning-30b-a3b` returns a first
token in about a second and drives live answers. `nemotron-3-ultra-550b-a55b`
takes ten to thirty seconds and writes the notes, where the wait is free.
Nemotron's reasoning traces are suppressed on the fast path with
`chat_template_kwargs: { thinking: false }` and left on for notes.

**Capture before the API call.** `getDisplayMedia` needs the user activation from
the click that is still fresh, and an awaited `fetch` can outlive it. So
`start()` captures first and creates the session second.

---

## Billing

0.5 credit per **started** 30-minute block. The first 60 seconds of any call are
free, so a mis-started session costs nothing. A heartbeat settles incrementally
as the call runs, and the call ends itself when the balance hits zero — the
transcript up to that point is kept.

**There is no payment provider wired in.** The buttons on *Credits & plans*
grant credits immediately and record in the ledger that no money was taken. To
make it real, replace `topUpAction`/`choosePlanAction` in
`src/app/(app)/actions.ts` with a webhook handler that calls `grantCredits` with
the same arguments; everything downstream already reads the balance and the
ledger.

---

## What this build deliberately does not do

The original site advertises being undetectable — hidden from Task Manager,
invisible to screen recording, unable to be caught by proctoring software. None
of that is implemented here, and it is not an oversight.

This is an ordinary browser tab. It appears in process lists, in screen
recordings, and in screen shares. Using it in an exam, certification or
assessment whose rules forbid outside assistance is a breach of those rules, and
nothing in this codebase changes that.

Everything else from the original is here.

---

## Development notes

Things that will otherwise cost you an hour on Windows:

- **`.npmrc` is load-bearing.** It sets `script-shell` to Git Bash. Without it
  both `npm install` and `npm run dev` fail on this machine, because Node is
  installed behind an MSYS symlink that `cmd.exe` cannot resolve.
- **Use `./node_modules/.bin/tsc`, not `npx tsc`** — `npx` will happily install
  the unrelated 2016-era `tsc` package.
- **`npm run db:seed` runs under `--experimental-strip-types`.** Type
  annotations are erased and nothing else, so `prisma/seed.ts` must avoid enums,
  parameter properties and namespaces, and must use `import type` for
  type-only imports.
- **Editing `stt-sidecar/server.py` needs a restart.** Nothing hot-reloads it.

Useful commands:

```bash
npm run db:studio
```

```bash
STT_MODEL=small.en npm run sidecar
```

---

## Known limits

- The meeting must run in a **browser tab**. A native desktop client (Zoom app,
  Teams app) cannot be captured — use the web version.
- Firefox and Safari have no Web Speech API, so without the sidecar they cannot
  transcribe anything at all.
- Question detection is a heuristic with a model tie-breaker. It misses things.
  **Answer last** and typing a question directly both exist for that reason.
- Legal pages are templates, not reviewed legal advice.
