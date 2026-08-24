/*
 * Demo data, so a fresh clone has something to look at before the first real
 * call. Run with `npm run db:seed` after `npm run db:push`.
 *
 * Two constraints shape this file:
 *
 * 1. It runs under `node --experimental-strip-types`, which erases type
 *    annotations and nothing else. No enums, no parameter properties, no
 *    namespaces, and every type-only import must say `import type`.
 * 2. It cannot import from `src/lib`, because those modules use the `@/` path
 *    alias and pull in `server-only`. So the chunking here is a simplified
 *    copy and the chunks are stored without embeddings — retrieval falls back
 *    to keyword overlap for vector-less chunks, so the demo CV still gets
 *    used. Re-uploading it through the UI produces real embeddings.
 *
 * Idempotent: re-running replaces the demo user's sessions and documents
 * rather than accumulating copies.
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const DEMO_EMAIL = "demo@parakeet.local";
const DEMO_PASSWORD = "demo1234";

const RESUME_TEXT = `Alex Mercer
Senior Backend Engineer — Berlin, DE
alex.mercer@example.com

SUMMARY
Backend engineer with eight years on high-throughput Go and TypeScript services.
Most recent work is platform: multi-tenant ingestion, queue design, and the
on-call practices that keep them boring.

EXPERIENCE

Staff Engineer, Northwind Logistics (2022 - present)
Owned the shipment-events pipeline: 40k messages per second at peak across
Kafka into ClickHouse. Cut p99 ingestion latency from 1.8s to 240ms by
replacing per-message transactions with batched writes and an idempotency key
on the consumer side.
Led the migration of 60 services off a shared Postgres instance onto per-domain
databases. Ran it as a dual-write with a reconciliation job, so no service had
a cutover window and none of them had to change their queries.
Introduced error budgets. On-call pages dropped from roughly 30 a month to 4.

Senior Backend Engineer, Halcyon Payments (2019 - 2022)
Built the reconciliation service that matched card settlements against ledger
entries. Handled 2.4 million transactions a day with a 0.002% unmatched rate.
Designed the retry and idempotency model for the payment API after a duplicate
charge incident. Wrote the postmortem and the guardrails that followed it.
Mentored four engineers, two of whom were promoted to senior.

Backend Engineer, Tessellate (2017 - 2019)
First backend hire. Built the REST API, the billing integration and the
background job runner that the product still runs on.

SKILLS
Go, TypeScript, Python, Postgres, Kafka, ClickHouse, Redis, Kubernetes,
Terraform, gRPC, OpenTelemetry.

EDUCATION
BSc Computer Science, TU Munich, 2017.`;

const STORIES_TEXT = `STAR stories — keep to 90 seconds each.

CONFLICT: the dual-write migration
Situation: the platform team wanted a hard cutover for the database split; two
product teams refused to take the downtime.
Task: get the migration done without a cutover window.
Action: proposed dual-write with a reconciliation job. Built the reconciler
first so we could prove correctness before moving any reads. Ran a weekly
review with both product leads where the only agenda item was the divergence
count.
Result: 60 services moved over five months, zero downtime, and the reconciler
caught two genuine application bugs that predated the migration.

FAILURE: the duplicate charge incident
Situation: a retry in our payment client double-charged 1,400 customers.
Task: stop it, refund it, prevent it.
Action: shipped a client-side idempotency key within four hours, refunded the
same day, then wrote the postmortem. The root cause was that the retry lived in
the HTTP layer, which had no idea the request was not idempotent.
Result: no repeat in three years. The guardrail was making idempotency a
required parameter on the API rather than an optional one, so it could not be
forgotten again.

IMPACT: ingestion latency
Situation: p99 ingestion latency of 1.8 seconds meant the dashboard customers
paid for was visibly behind reality.
Action: profiled it and found we were opening a transaction per message.
Batched to 500 with an idempotency key on the consumer so a replayed batch was
safe.
Result: 240ms p99, and the same change cut our ClickHouse write costs by a
third.

WHY I AM LEAVING
Northwind is a logistics company that happens to run a platform. I want to work
somewhere the platform is the product, because that is where the interesting
constraints are.`;

const TRANSCRIPT = [
  { speaker: "them", text: "Thanks for making the time. Can you start by walking me through your background?", offsetMs: 4_200 },
  { speaker: "me", text: "Sure. I'm a backend engineer, about eight years in, mostly Go and TypeScript. The last three years have been platform work at Northwind.", offsetMs: 12_800 },
  { speaker: "them", text: "You mentioned the shipment events pipeline in your CV. Tell me about the latency work there.", offsetMs: 41_000 },
  { speaker: "me", text: "We were at 1.8 seconds p99 and got it to 240 milliseconds. The main thing was that we were opening a transaction per message.", offsetMs: 52_400 },
  { speaker: "them", text: "How did you decide on a batch size of five hundred?", offsetMs: 78_900 },
  { speaker: "me", text: "We measured. Above about eight hundred the memory pressure on the consumer got bad, and below two hundred we weren't amortising the transaction cost.", offsetMs: 86_100 },
  { speaker: "them", text: "Okay. Different question — how would you design a rate limiter for a multi-tenant API?", offsetMs: 132_500 },
  { speaker: "me", text: "I'd start with what we're protecting. If it's a shared database then the limit needs to be on the shared resource, not per tenant.", offsetMs: 141_000 },
  { speaker: "them", text: "And what happens when a tenant goes over their limit? Walk me through the response.", offsetMs: 178_300 },
  { speaker: "me", text: "429 with a Retry-After header, and I'd want the header to be honest rather than a fixed constant.", offsetMs: 186_700 },
  { speaker: "them", text: "Tell me about a time you disagreed with a technical decision.", offsetMs: 244_000 },
  { speaker: "me", text: "The database split at Northwind. Platform wanted a hard cutover and two product teams wouldn't take the downtime.", offsetMs: 252_900 },
  { speaker: "them", text: "How did you get to a decision everyone accepted?", offsetMs: 289_400 },
  { speaker: "me", text: "I built the reconciler first, so we were arguing about a number instead of about opinions.", offsetMs: 297_100 },
  { speaker: "them", text: "Last one from me. Why are you looking to leave your current role?", offsetMs: 338_000 },
  { speaker: "me", text: "Northwind is a logistics company that happens to run a platform. I want the platform to be the product.", offsetMs: 346_500 },
];

const QUESTIONS = [
  {
    text: "Can you start by walking me through your background?",
    kind: "behavioral",
    offsetMs: 4_200,
    latencyMs: 940,
    trigger: "auto",
    answer: `**Eight years backend, last three on platform.**

- Currently Staff Engineer at Northwind Logistics, owning the shipment-events pipeline — 40k messages/second at peak, Kafka into ClickHouse.
- Before that, Halcyon Payments: built the reconciliation service matching card settlements against ledger entries, 2.4M transactions a day at a 0.002% unmatched rate.
- Started at Tessellate as the first backend hire, so I've seen the whole range from greenfield to 60-service migration.

The thread through all of it is making high-throughput systems boring to operate. At Northwind that meant error budgets and a drop from ~30 pages a month to 4.`,
  },
  {
    text: "Tell me about the latency work on the shipment events pipeline.",
    kind: "technical",
    offsetMs: 41_000,
    latencyMs: 1_120,
    trigger: "auto",
    answer: `**1.8s p99 down to 240ms, by batching writes.**

The problem was structural, not a tuning issue: we opened a Postgres transaction per Kafka message. At 40k messages/second the transaction overhead dominated the actual write.

What I changed:
1. **Batched to 500 messages per write.** Measured, not guessed — above ~800 the consumer's memory pressure got bad, below ~200 we weren't amortising the transaction cost.
2. **Idempotency key on the consumer side**, so a replayed batch after a crash was safe. Without that, batching turns one lost transaction into 500 duplicates.
3. **Moved the ClickHouse insert off the hot path** behind a bounded channel.

Result: 240ms p99, and a third off our ClickHouse write costs as a side effect.`,
  },
  {
    text: "How would you design a rate limiter for a multi-tenant API?",
    kind: "system_design",
    offsetMs: 132_500,
    latencyMs: 1_310,
    trigger: "auto",
    answer: `**Start with what you're protecting, then pick the algorithm.**

*What's being protected:* if tenants share a database, the real limit is on that shared resource. A purely per-tenant limit lets ten tenants at 90% of quota still take the database down.

*Algorithm:* token bucket in Redis, keyed \`tenant:route\`. It allows short bursts, which real clients need, and it's one atomic script per request. Sliding-window log is more accurate and much more expensive; fixed windows let a client send double their quota across a boundary.

*Two tiers:*
- Per-tenant quota, from their plan.
- A global concurrency cap on the expensive downstream, as a backstop.

*Failure mode:* if Redis is unreachable, fail open with a local in-process limiter. A rate limiter that takes the API down when it breaks is worse than the traffic it was blocking.

*Response:* 429 with a \`Retry-After\` computed from the actual bucket refill time, plus \`X-RateLimit-Remaining\` so clients can back off before they hit it.`,
  },
  {
    text: "Tell me about a time you disagreed with a technical decision.",
    kind: "behavioral",
    offsetMs: 244_000,
    latencyMs: 1_050,
    trigger: "auto",
    answer: `**The database split at Northwind — I argued against the cutover, and built the thing that made the argument unnecessary.**

*Situation:* moving 60 services off a shared Postgres onto per-domain databases. Platform wanted a hard cutover; two product teams wouldn't accept the downtime.

*What I did:* proposed dual-write with a reconciliation job, and built the reconciler **first**. That turned the disagreement from a debate about risk into a weekly review of one number — the divergence count.

*Result:* 60 services moved over five months with no cutover window. The reconciler also surfaced two genuine application bugs that predated the migration.

The transferable part: when a disagreement is really about unquantified risk, build the measurement before you argue.`,
  },
  {
    text: "Why are you looking to leave your current role?",
    kind: "behavioral",
    offsetMs: 338_000,
    latencyMs: 880,
    trigger: "manual",
    answer: `**Because I want the platform to be the product.**

Northwind is a logistics company that happens to run a platform. That means platform work is always argued for on someone else's roadmap, and the interesting constraints — multi-tenancy, someone else's SLA, an API you can't break — are secondary concerns.

I'm not leaving because of the team or the work; the pipeline work there is the best thing I've done. I want to be somewhere those constraints are the point rather than an internal detail.`,
  },
];

const NOTES = {
  summary:
    "A 6-minute screening conversation covering background, the ingestion-latency work, a rate-limiter design question, one conflict story, and motivation for leaving. The interviewer probed for numbers twice and got them both times.",
  keyPoints: [
    "The 1.8s to 240ms latency result landed well — the follow-up about batch size was a test of whether the number was measured or remembered, and the memory-pressure answer passed it.",
    "The rate-limiter answer led with what is being protected rather than the algorithm, which is the right order for a multi-tenant question.",
    "The conflict story was concrete and had a result attached. The 'build the measurement before you argue' framing is worth reusing.",
    "The reason-for-leaving answer was about the work, not about people. No red flags raised.",
  ],
  questionsAsked: [
    "Can you start by walking me through your background?",
    "Tell me about the latency work on the shipment events pipeline.",
    "How did you decide on a batch size of five hundred?",
    "How would you design a rate limiter for a multi-tenant API?",
    "What happens when a tenant goes over their limit?",
    "Tell me about a time you disagreed with a technical decision.",
    "How did you get to a decision everyone accepted?",
    "Why are you looking to leave your current role?",
  ],
  nextSteps: [
    "Send the follow-up within 24 hours and reference the rate-limiter discussion specifically — mention the fail-open decision, which was the part they nodded at.",
    "Prepare the ClickHouse schema in more detail. The pipeline came up twice and a technical round will go deeper on the storage side.",
    "Have a second conflict story ready. The database-split one is strong but it is the only one currently rehearsed.",
    "Ask about the platform team's charter and who owns the roadmap for it — that is the thing the move is actually about.",
  ],
};

/** Simplified copy of chunkText from src/lib/rag.ts — paragraph packing only. */
function chunk(text: string, target = 900): string[] {
  const out: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n\s*\n/)) {
    if (current && current.length + paragraph.length + 2 > target) {
      out.push(current.trim());
      current = "";
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  if (current.trim()) out.push(current.trim());
  return out.filter((c) => c.length > 40);
}

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await db.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { passwordHash, credits: 12 },
    create: {
      email: DEMO_EMAIL,
      name: "Alex Mercer",
      passwordHash,
      credits: 12,
      plan: "monthly",
      planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Cascades take the turns, questions, messages and chunks with them.
  await db.callSession.deleteMany({ where: { userId: user.id } });
  await db.document.deleteMany({ where: { userId: user.id } });
  await db.creditEntry.deleteMany({ where: { userId: user.id } });

  const resume = await db.document.create({
    data: {
      userId: user.id,
      kind: "resume",
      name: "Alex Mercer — Backend Engineer.pdf",
      mimeType: "application/pdf",
      sizeBytes: RESUME_TEXT.length,
      text: RESUME_TEXT,
      status: "ready",
      isDefault: true,
      chunks: {
        create: chunk(RESUME_TEXT).map((text, ordinal) => ({ ordinal, text })),
      },
    },
  });

  await db.document.create({
    data: {
      userId: user.id,
      kind: "document",
      name: "STAR stories.md",
      mimeType: "text/markdown",
      sizeBytes: STORIES_TEXT.length,
      text: STORIES_TEXT,
      status: "ready",
      chunks: {
        create: chunk(STORIES_TEXT).map((text, ordinal) => ({ ordinal, text })),
      },
    },
  });

  const endedAt = new Date(Date.now() - 26 * 60 * 60 * 1000);
  const startedAt = new Date(endedAt.getTime() - 372_000);

  const finished = await db.callSession.create({
    data: {
      userId: user.id,
      title: "Platform Engineer — Contour",
      mode: "interview",
      state: "ended",
      role: "Senior Platform Engineer",
      company: "Contour",
      instructions:
        "Screening call with the hiring manager. They run a multi-tenant data platform on Go and Kubernetes. Emphasise the Northwind pipeline work and the database migration. Do not bring up the contract role.",
      resumeId: resume.id,
      startedAt,
      endedAt,
      durationSec: 372,
      creditsUsed: 0.5,
      notes: JSON.stringify(NOTES),
      turns: { create: TRANSCRIPT.map((t) => ({ ...t, confidence: 0.93, provider: "sidecar" })) },
      questions: {
        create: QUESTIONS.map((q) => ({
          text: q.text,
          kind: q.kind,
          offsetMs: q.offsetMs,
          confidence: 0.91,
          answer: q.answer,
          answerModel: "fast",
          latencyMs: q.latencyMs,
          trigger: q.trigger,
          answeredAt: new Date(startedAt.getTime() + q.offsetMs + q.latencyMs),
        })),
      },
      messages: {
        create: [
          {
            role: "user",
            content: "What should I ask them at the end?",
          },
          {
            role: "assistant",
            content:
              "Three that fit this conversation:\n\n1. **\"Who owns the platform roadmap, and what is on it for the next two quarters?\"** — you said the reason for moving is that platform work at Northwind lives on someone else's roadmap. Ask directly whether that is different here.\n2. **\"What does on-call look like for this team?\"** — you have a concrete story about taking pages from 30 a month to 4, so their answer gives you somewhere to use it.\n3. **\"What is the thing about this platform that surprises new engineers?\"** — gets you an honest answer about the actual constraints rather than a pitch.",
          },
        ],
      },
    },
  });

  await db.callSession.create({
    data: {
      userId: user.id,
      title: "Mock — system design practice",
      mode: "mock",
      state: "ended",
      role: "Senior Platform Engineer",
      company: "",
      instructions: "Practice round. Push on distributed systems and trade-offs.",
      resumeId: resume.id,
      startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 3 * 60 * 60 * 1000 + 840_000),
      durationSec: 840,
      creditsUsed: 0.5,
    },
  });

  await db.callSession.create({
    data: {
      userId: user.id,
      title: "Technical round — Contour",
      mode: "interview",
      state: "ready",
      role: "Senior Platform Engineer",
      company: "Contour",
      instructions:
        "Second round, 60 minutes with two engineers. Expect a system design question on multi-tenant ingestion and a code reading exercise in Go.",
      resumeId: resume.id,
    },
  });

  await db.creditEntry.createMany({
    data: [
      {
        userId: user.id,
        amount: 1,
        reason: "signup_grant",
        note: "Welcome credit",
        createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        amount: 12,
        reason: "plan_grant",
        note: "monthly plan — granted locally, no payment was taken",
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        amount: -0.5,
        reason: "call_usage",
        sessionId: finished.id,
        note: "Platform Engineer — Contour",
        createdAt: endedAt,
      },
      {
        userId: user.id,
        amount: -0.5,
        reason: "call_usage",
        note: "Mock — system design practice",
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      },
    ],
  });

  console.log(`Seeded ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log("  2 documents, 3 sessions (1 with transcript + answers + AI Notes)");
  console.log("  Demo chunks have no embeddings — retrieval keyword-matches them.");
  console.log("  Re-upload the CV through the UI to get real vectors.");
}

main()
  .then(() => db.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await db.$disconnect();
    process.exit(1);
  });
