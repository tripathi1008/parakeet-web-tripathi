import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Inter_Tight,
  Caveat,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ParakeetAI — Your Real-Time AI Call Assistant",
    template: "%s · ParakeetAI",
  },
  description:
    "Get the right answer while you're still talking — through interviews, sales calls, or any conversation. Real-time transcription and AI answers, live.",
  keywords: [
    "AI interview assistant",
    "real-time transcription",
    "AI call assistant",
    "interview copilot",
    "meeting notes",
  ],
  openGraph: {
    title: "ParakeetAI — Your Real-Time AI Call Assistant",
    description:
      "Get the right answer while you're still talking — through interviews, sales calls, or any conversation.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfbf9" },
    { media: "(prefers-color-scheme: dark)", color: "#090b0a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${interTight.variable} ${caveat.variable} ${jetbrains.variable}`}
    >
      <head>
        {/*
          Theme is resolved before first paint. Without this the dashboard's dark
          chrome flashes white on every navigation, because the class lives on
          <html> and React only attaches it after hydration.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("parakeet-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
