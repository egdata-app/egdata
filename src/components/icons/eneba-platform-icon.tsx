import { KeyRound } from "lucide-react";
import { FaSteam, FaWindows } from "react-icons/fa6";
import { SiBattledotnet, SiGogdotcom, SiRockstargames, SiUbisoft } from "react-icons/si";
import { cn } from "@/lib/utils";
import type { EnebaPlatform } from "@/types/eneba";
import { EaIcon } from "./ea";
import { EpicGamesIcon } from "./epic";

function BethesdaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path fillRule="evenodd" clipRule="evenodd" d="M3 3h18v18H3V3zm4.5 4.5v9h9v-9h-9z" />
    </svg>
  );
}

function ZenimaxIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4 4h16v3.5L9.5 16.5H20V20H4v-3.5L14.5 7.5H4V4z" />
    </svg>
  );
}

export function EnebaPlatformIcon({
  platform,
  className,
}: {
  platform: EnebaPlatform;
  className?: string;
}) {
  const iconClass = cn("shrink-0", className);

  switch (platform) {
    case "epic":
      return <EpicGamesIcon className={iconClass} aria-hidden="true" />;
    case "steam":
      return <FaSteam className={iconClass} aria-hidden="true" />;
    case "gog":
      return <SiGogdotcom className={iconClass} aria-hidden="true" />;
    case "ubisoft":
      return <SiUbisoft className={iconClass} aria-hidden="true" />;
    case "ea":
      return <EaIcon className={iconClass} aria-hidden="true" />;
    case "windows":
      return <FaWindows className={iconClass} aria-hidden="true" />;
    case "rockstar":
      return <SiRockstargames className={iconClass} aria-hidden="true" />;
    case "battlenet":
      return <SiBattledotnet className={iconClass} aria-hidden="true" />;
    case "bethesda":
      return <BethesdaIcon className={iconClass} />;
    case "zenimax":
      return <ZenimaxIcon className={iconClass} />;
    case "other_pc":
    default:
      return <KeyRound className={iconClass} aria-hidden="true" />;
  }
}
