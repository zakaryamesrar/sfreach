import { CheckCircle2, Inbox, Send, Undo2, XCircle } from "lucide-react";
import type { ActivityEntry } from "@/lib/types";
import { formatRelative } from "@/lib/format";

function activityText(entry: ActivityEntry): { text: string; tone: string } {
  switch (entry.action) {
    case "batch_received":
      return {
        text: `MuseAI ha inviato il batch ${entry.batch_reference ?? ""}`.trim(),
        tone: "text-sf-purple bg-sf-purple-bg",
      };
    case "accepted":
      return {
        text: `Accettato @${entry.influencer_username ?? ""}`.trim(),
        tone: "text-sf-ok bg-sf-ok/10",
      };
    case "rejected":
      return {
        text: `Rifiutato @${entry.influencer_username ?? ""}`.trim(),
        tone: "text-sf-bad bg-sf-bad/10",
      };
    case "reopened":
      return {
        text: `Riportato in attesa @${entry.influencer_username ?? ""}`.trim(),
        tone: "text-sf-warn bg-sf-warn/10",
      };
    default:
      return { text: entry.action, tone: "text-sf-mut bg-muted" };
  }
}

function ActivityIcon({ action }: { action: string }) {
  const className = "size-4";
  switch (action) {
    case "batch_received":
      return <Send className={className} />;
    case "accepted":
      return <CheckCircle2 className={className} />;
    case "rejected":
      return <XCircle className={className} />;
    case "reopened":
      return <Undo2 className={className} />;
    default:
      return <Inbox className={className} />;
  }
}

export function ActivityList({ entries }: { entries: ActivityEntry[] }) {
  return (
    <ul className="flex flex-col divide-y divide-sf-line">
      {entries.map((entry) => {
        const info = activityText(entry);
        return (
          <li
            key={entry.id}
            className="flex items-center gap-3 py-2.5"
          >
            <div
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${info.tone}`}
            >
              <ActivityIcon action={entry.action} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sf-ink">{info.text}</p>
            </div>
            <time
              dateTime={entry.created_at}
              className="shrink-0 text-xs text-sf-mut2"
              title={new Date(entry.created_at).toLocaleString("it-IT")}
            >
              {formatRelative(entry.created_at)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
