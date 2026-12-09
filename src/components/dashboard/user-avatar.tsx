import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const HUES = [
  "#943af2", "#0b0a10", "#6c3ad6", "#c04fd8", "#3d2a6e", "#a678ff",
  "#5a16c0", "#7d4fb8", "#24113f", "#b05cf0", "#4b3a8c", "#8a2fe8",
];

function hueFor(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) | 0;
  }
  return HUES[Math.abs(hash) % HUES.length];
}

function initialsFor(username: string): string {
  const clean = username.replace(/[._-]+/g, " ").trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  username,
  src,
  className,
}: {
  username: string;
  src?: string | null;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-10", className)}>
      {src && <img src={src} alt="" className="size-full object-cover" />}
      <AvatarFallback
        className="text-xs font-semibold text-white"
        style={{ background: `linear-gradient(145deg, ${hueFor(username)}cc, ${hueFor(username)})` }}
      >
        {initialsFor(username)}
      </AvatarFallback>
    </Avatar>
  );
}
