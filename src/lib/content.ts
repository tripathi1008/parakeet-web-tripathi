/* ---------------------------------------------------------------------------
   Landing-page copy.

   Every string the marketing pages render lives here so the sections stay
   layout-only and wording can be changed without touching JSX.

   On the two numbers below: they are the claims the source site publishes, kept
   so the layout matches. They are not measurements of this build — edit them to
   whatever is true for you before shipping.
   --------------------------------------------------------------------------- */

export const STATS = {
  users: "1.5M+",
  rating: "4.86",
  reviewCount: "340K+",
  latencyMs: 124,
};

export const HERO = {
  badge: "#1 AI Call Assistant",
  titleLead: "Get the",
  titleAccent: "right answer",
  titleTail: "while you're still talking.",
  subtitle:
    "Through interviews, sales calls, or any conversation. ParakeetAI listens, spots the question, and puts a grounded answer on your screen — before the silence gets awkward.",
  primaryCta: "Start free session",
  secondaryCta: "See how it works",
  note: "10 minutes free · no card required",
};

export const PLATFORMS = [
  "Google Meet",
  "Microsoft Teams",
  "Zoom",
  "Webex",
  "Amazon Chime",
  "Lark",
  "CoderPad",
  "LeetCode",
  "HackerRank",
  "WhatsApp",
];

export type Feature = {
  title: string;
  body: string;
  icon: string;
  span?: "wide" | "tall";
  tag?: string;
};

export const FEATURES: Feature[] = [
  {
    title: "Auto Answer",
    body: "The moment a question lands, the answer is already forming. No hotkey, no tab switch, no dead air while you think.",
    icon: "sparkles",
    span: "wide",
    tag: "Always on",
  },
  {
    title: "Blazing-fast transcription",
    body: `Streaming speech recognition at around ${STATS.latencyMs}ms, running on your own machine. Both sides of the call, one clean transcript.`,
    icon: "audio-lines",
  },
  {
    title: "Full coding interview support",
    body: "Hears the spoken problem and reads the shared one. Capture the screen and get an approach, complexity, and working code.",
    icon: "code",
    tag: "Screenshot → solve",
  },
  {
    title: "Answers from your CV",
    body: "Upload a resume, a brief, a playbook. Answers are retrieved from your actual experience instead of invented from nothing.",
    icon: "file-text",
  },
  {
    title: "Instructions that stick",
    body: "Paste the job description, the company, the tone you want. It shapes every answer for the whole session.",
    icon: "list-checks",
  },
  {
    title: "Meeting auto-detect",
    body: "A call starts and you get one tap to attach. Nothing to configure before the calendar invite fires.",
    icon: "radar",
  },
  {
    title: "AI Notes after the call",
    body: "A summary, every question you were asked, and the follow-ups you owe — generated the moment you hang up.",
    icon: "notebook-pen",
    span: "wide",
  },
  {
    title: "Mock sessions",
    body: "Practise against an AI interviewer that asks, follows up, and pushes back before the real thing.",
    icon: "dumbbell",
  },
  {
    title: "Multilingual",
    body: "Run a session in any supported language. Listening and answering stay in the same language, start to finish.",
    icon: "globe",
  },
  {
    title: "Keyboard-first",
    body: "Answer, screenshot, clear, and end are all one keystroke. Hover any control to see its shortcut.",
    icon: "keyboard",
  },
];

/** The dark "private advantage" band.
 *
 *  These five claims describe mechanisms this build actually has — local
 *  transcription, a separate window, a second-screen pane, retention you
 *  control, and no third-party analytics. */
export const PRIVACY = {
  eyebrow: "Privacy",
  title: "Your advantage stays yours.",
  subtitle:
    "Private by construction, not by promise. Here is exactly where your audio goes and who can see the assistant.",
  cards: [
    {
      title: "Audio never leaves",
      body: "Speech is transcribed by a service on your own machine. Only the resulting text is used to build an answer — the raw audio is never uploaded.",
      icon: "shield-check",
    },
    {
      title: "Screen-share safe",
      body: "The assistant runs in its own window. Share a single tab or a single app and it is simply not inside the region being captured.",
      icon: "monitor-off",
    },
    {
      title: "Second-screen mode",
      body: "Open the answer pane on your phone with the /mobile view. Nothing at all sits on the machine you are sharing.",
      icon: "smartphone",
    },
    {
      title: "Retention you control",
      body: "Turn off Save Transcript and nothing is written to disk. Delete a session and its transcript, questions, and answers go with it.",
      icon: "trash-2",
    },
    {
      title: "Your keys, your database",
      body: "Single-tenant by default: your model key, your local database, no third-party analytics and no telemetry.",
      icon: "key-round",
    },
  ],
  compare: {
    theirsTitle: "On the shared screen",
    theirsBody:
      "Your IDE, your slides, the doc under discussion — whatever you chose to share, and nothing else.",
    yoursTitle: "On your screen",
    yoursBody:
      "A live transcript, the detected question, and a grounded answer streaming in beside it.",
  },
  disclosure:
    "Built for conversations where AI assistance is permitted — note-taking, sales enablement, accessibility, language support, and interview practice. Check the rules of any assessment before you use it.",
};

export const STEPS = [
  {
    n: "01",
    title: "Create the session",
    body: "Name it, pick Interview or Regular, paste the job description and any instructions. Ten seconds of setup.",
  },
  {
    n: "02",
    title: "Attach your context",
    body: "Point it at a CV and any documents. They are chunked and indexed so answers come from your real experience.",
  },
  {
    n: "03",
    title: "Share the call audio",
    body: "Pick the tab or window carrying the call. ParakeetAI hears both sides and starts transcribing immediately.",
  },
  {
    n: "04",
    title: "Answer with the answer",
    body: "Questions are detected as they are asked and answered on screen while you are still drawing breath.",
  },
  {
    n: "05",
    title: "Leave with the notes",
    body: "Hang up and get a summary, every question asked, and your follow-ups. Ask the transcript anything afterwards.",
  },
];

export const REVIEWS = [
  {
    quote:
      "The coding round is where it earned its keep. I shared the CoderPad tab, hit screenshot, and had the approach and the complexity before I'd finished reading the prompt aloud.",
    name: "Jane D.",
    role: "Backend Engineer",
    date: "1/17/2025",
    rating: 5,
  },
  {
    quote:
      "I used it in mock mode for two weeks before my onsite. Being pushed on my own answers by something that had actually read my CV was the part that made the difference.",
    name: "Rahul S.",
    role: "Data Engineer",
    date: "4/29/2025",
    rating: 5,
  },
  {
    quote:
      "I run discovery calls all day. The notes alone replaced my entire post-call ritual — questions asked, objections raised, next steps, all there before I've closed the tab.",
    name: "Marta K.",
    role: "Account Executive",
    date: "6/02/2025",
    rating: 5,
  },
  {
    quote:
      "English is my third language. Having the question written down as it is asked is worth more to me than the answers are.",
    name: "Tomás R.",
    role: "Product Designer",
    date: "7/14/2025",
    rating: 5,
  },
  {
    quote:
      "Latency is the whole product and this one is genuinely fast. Anything slower than about a second and you may as well not have it.",
    name: "Wei L.",
    role: "Platform Engineer",
    date: "2/08/2026",
    rating: 5,
  },
  {
    quote:
      "Set it up on my phone as a second screen so my laptop stays clean when I present. Neat solution to a problem I didn't know I had.",
    name: "Aisha N.",
    role: "Solutions Consultant",
    date: "3/21/2026",
    rating: 4,
  },
];

export type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  note?: string;
  featured?: boolean;
  badge?: string;
  features: string[];
  cta: string;
};

export const SUBSCRIPTION_PLANS: Plan[] = [
  {
    id: "weekly",
    name: "Weekly",
    price: "$19",
    period: "/week",
    note: "Billed weekly. Cancel any time.",
    features: [
      "Unlimited call time",
      "Real-time transcription + answers",
      "CV and document grounding",
      "AI Notes after every call",
      "Mock interview sessions",
    ],
    cta: "Start weekly",
  },
  {
    id: "monthly",
    name: "Monthly",
    price: "$49",
    period: "/month",
    note: "Billed monthly. Cancel any time.",
    featured: true,
    badge: "Most popular",
    features: [
      "Everything in Weekly",
      "Priority answer queue",
      "Deep model for AI Notes",
      "Second-screen mobile pane",
      "Unlimited documents",
    ],
    cta: "Start monthly",
  },
  {
    id: "yearly",
    name: "Yearly",
    price: "$196",
    period: "/year",
    note: "Works out at $16.30/month.",
    badge: "Save 67%",
    features: [
      "Everything in Monthly",
      "Two months free",
      "Early access to new models",
      "Priority support",
    ],
    cta: "Start yearly",
  },
];

export const CREDIT_PACKS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: "$9",
    period: "/ 5 credits",
    note: "0.5 credit per 30 minutes.",
    features: ["5 credits", "≈ 5 hours of call time", "Credits never expire"],
    cta: "Buy 5 credits",
  },
  {
    id: "standard",
    name: "Standard",
    price: "$29",
    period: "/ 20 credits",
    note: "0.5 credit per 30 minutes.",
    featured: true,
    badge: "Best value",
    features: [
      "20 credits",
      "≈ 20 hours of call time",
      "Credits never expire",
      "Deep model for AI Notes",
    ],
    cta: "Buy 20 credits",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$79",
    period: "/ 60 credits",
    note: "0.5 credit per 30 minutes.",
    features: [
      "60 credits",
      "≈ 60 hours of call time",
      "Credits never expire",
      "Priority answer queue",
    ],
    cta: "Buy 60 credits",
  },
];

export const SURFACES = [
  {
    title: "Web app",
    body: "Open a tab and go. Captures call audio straight from the browser with nothing to install.",
    icon: "globe",
    tag: "Zero setup",
  },
  {
    title: "Second screen",
    body: "Append /mobile to any session URL to drive the answer pane from your phone while the laptop stays clean.",
    icon: "smartphone",
    tag: "Same session",
  },
  {
    title: "Local transcription",
    body: "A small service on your own machine does the speech recognition, so audio never crosses the network.",
    icon: "cpu",
    tag: "Private",
  },
];

export type FaqCategory = {
  name: string;
  items: { q: string; a: string }[];
};

export const FAQ: FaqCategory[] = [
  {
    name: "Features",
    items: [
      {
        q: "How does it hear the other person?",
        a: "You share a tab, window, or your whole screen with audio, exactly as you would in a screen share. The browser hands that audio to ParakeetAI, which transcribes it locally. Your microphone is captured separately so your own speech is labelled as yours.",
      },
      {
        q: "How fast is an answer?",
        a: "Transcription is effectively live. An answer starts appearing about a second after the question finishes, because the fast model streams token by token instead of waiting to finish. Longer answers keep filling in while you begin speaking.",
      },
      {
        q: "Does it handle coding questions?",
        a: "Yes. Spoken coding questions are answered with an approach, complexity, and code. For a problem on screen, hit Screenshot: the image goes to a vision-capable model along with the transcript so far.",
      },
      {
        q: "Can I ask it something myself, mid-call?",
        a: "Yes. Type into the chat box and it answers with the full session context — transcript, instructions, CV, and documents — without waiting for a detected question.",
      },
      {
        q: "What are AI Notes?",
        a: "A post-call pass over the transcript with the deep model: a summary, the list of questions you were asked, decisions made, and next steps. There is also an Ask AI tab for querying the transcript afterwards.",
      },
      {
        q: "What is a mock session?",
        a: "An AI interviewer for the role you name. It asks questions, follows up on your answers, and scores you at the end. Useful for rehearsing without burning a real conversation.",
      },
      {
        q: "Which languages work?",
        a: "Any language the local transcription model supports. Pick one per session — listening and answering stay in that language rather than translating between them.",
      },
    ],
  },
  {
    name: "Privacy",
    items: [
      {
        q: "Where does my audio go?",
        a: "To a transcription service running on your own machine, and nowhere else. Only the resulting text is sent to the model that writes the answer.",
      },
      {
        q: "Can people on the call see the assistant?",
        a: "Not unless you share the window it is in. It runs in its own window, so sharing a single tab or app leaves it outside the captured region. For total separation, run the answer pane on your phone.",
      },
      {
        q: "Is this undetectable?",
        a: "No, and this build makes no attempt to be. It does not hide from process lists, screen recorders, or proctoring software. It is built for conversations where AI assistance is allowed; if an assessment forbids it, do not use it.",
      },
      {
        q: "What is stored?",
        a: "Transcripts, detected questions, and answers, in a database you control — and only when Save Transcript is on. Switch it off and the session leaves nothing behind. Deleting a session deletes all of it.",
      },
      {
        q: "Any analytics or telemetry?",
        a: "None. There are no third-party scripts, no product analytics, and no crash reporting.",
      },
    ],
  },
  {
    name: "Billing",
    items: [
      {
        q: "How do credits work?",
        a: "One credit is an hour of call time, billed as 0.5 credit per 30 minutes and rounded to the nearest 30-minute block. Credits never expire.",
      },
      {
        q: "Credits or a subscription?",
        a: "Subscriptions give unlimited call time and suit anyone in calls most days. Credits suit a burst — an interview season, one launch — and sit unused without costing anything.",
      },
      {
        q: "Is there a free tier?",
        a: "Every account starts with one credit, which is about an hour of real call time, plus one free mock session. No card needed.",
      },
      {
        q: "What happens when I run out mid-call?",
        a: "The session keeps transcribing and warns you, but stops generating new answers until you top up. You never lose a transcript because of a balance.",
      },
      {
        q: "Can I cancel?",
        a: "Any time, and you keep access until the period you already paid for ends. No cancellation flow to fight through.",
      },
      {
        q: "Refunds?",
        a: "If the product did not work for you, say so within 14 days and it is refunded.",
      },
    ],
  },
  {
    name: "Account",
    items: [
      {
        q: "What do I need to get started?",
        a: "An email and a password. To go beyond the mock demo you also need the local transcription service running and a model key in your environment file.",
      },
      {
        q: "Which browser?",
        a: "Anything Chromium — Chrome, Edge, Brave, Arc. Capturing tab audio uses getDisplayMedia with audio, which Safari and Firefox still do not implement fully.",
      },
      {
        q: "Can I use two devices on one session?",
        a: "Yes. A laptop and a phone can be attached to the same session at once; the phone gets the mobile answer pane and both stay in sync.",
      },
      {
        q: "How do I delete my account?",
        a: "From Settings. It removes your sessions, transcripts, documents, and embeddings immediately — there is no soft-delete holding period.",
      },
      {
        q: "Can I export a transcript?",
        a: "Yes, as Markdown or JSON from the session's Transcript tab, including timestamps, speaker labels, and the answers that were generated.",
      },
    ],
  },
];

export const FOOTER_LINKS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Privacy mode", href: "/#privacy" },
      { label: "Reviews", href: "/#reviews" },
      { label: "Compare", href: "/compare" },
    ],
  },
  {
    title: "Use cases",
    links: [
      { label: "Job interviews", href: "/#features" },
      { label: "Sales calls", href: "/#features" },
      { label: "Coding rounds", href: "/#features" },
      { label: "Meeting notes", href: "/#features" },
      { label: "Mock practice", href: "/#features" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Sign in", href: "/auth/signin" },
      { label: "Get started", href: "/auth/signup" },
      { label: "Support", href: "/support" },
      { label: "Tutorials", href: "/tutorials" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms & conditions", href: "/terms-and-conditions" },
      { label: "Refund policy", href: "/refund-policy" },
      { label: "Acceptable use", href: "/#privacy" },
    ],
  },
];
