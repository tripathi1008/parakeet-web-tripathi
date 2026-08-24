import {
  AudioLines,
  Code,
  Cpu,
  Dumbbell,
  FileText,
  Globe,
  Keyboard,
  KeyRound,
  ListChecks,
  MonitorOff,
  NotebookPen,
  Radar,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon names live in content.ts as plain strings so the copy file stays free of
 * component imports. This is the only place that maps them.
 */
const ICONS: Record<string, LucideIcon> = {
  "audio-lines": AudioLines,
  code: Code,
  cpu: Cpu,
  dumbbell: Dumbbell,
  "file-text": FileText,
  globe: Globe,
  keyboard: Keyboard,
  "key-round": KeyRound,
  "list-checks": ListChecks,
  "monitor-off": MonitorOff,
  "notebook-pen": NotebookPen,
  radar: Radar,
  "shield-check": ShieldCheck,
  smartphone: Smartphone,
  sparkles: Sparkles,
  "trash-2": Trash2,
};

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}
