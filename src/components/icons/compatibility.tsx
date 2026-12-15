import type * as React from "react";
import {
  FaAndroid,
  FaApple,
  FaChrome,
  FaGlobe,
  FaLinux,
  FaSteam,
  FaWindows,
} from "react-icons/fa6";
import { SiNvidia, SiPcgamingwiki, SiProtondb, SiSteamdeck } from "react-icons/si";
import type { SteamDeckCategory } from "@/lib/compatibility";
import { cn } from "@/lib/utils";
import { EpicGamesIcon } from "./epic";

type IconProps = React.SVGProps<SVGSVGElement>;

export function NvidiaIcon({ className, ...props }: IconProps) {
  return <SiNvidia className={cn("shrink-0", className)} aria-hidden="true" {...props} />;
}

export function ProtonDbIcon({ className, ...props }: IconProps) {
  return <SiProtondb className={cn("shrink-0", className)} aria-hidden="true" {...props} />;
}

export function SteamDeckIcon({ className, ...props }: IconProps) {
  return <SiSteamdeck className={cn("shrink-0", className)} aria-hidden="true" {...props} />;
}

export function PcGamingWikiIcon({ className, ...props }: IconProps) {
  return <SiPcgamingwiki className={cn("shrink-0", className)} aria-hidden="true" {...props} />;
}

export function SteamDeckStatusBadgeIcon({
  category,
  className,
}: {
  category: SteamDeckCategory;
  className?: string;
}) {
  const baseClass = cn("size-3.5 shrink-0", className);

  switch (category) {
    case "verified":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={baseClass} aria-hidden="true">
          <circle
            cx="8"
            cy="8"
            r="7"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M5 8.15 7.05 10.2 11.2 6"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "playable":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={baseClass} aria-hidden="true">
          <circle
            cx="8"
            cy="8"
            r="7"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
          <path d="M8 7.3v4.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "unsupported":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={baseClass} aria-hidden="true">
          <circle
            cx="8"
            cy="8"
            r="7"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M4.6 11.4 11.4 4.6"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export function GeForceNowOsIcon({ osLabel, className }: { osLabel: string; className?: string }) {
  const normalized = osLabel.trim().toLowerCase();
  const iconClass = cn("size-3 shrink-0", className);

  if (normalized.includes("windows")) {
    return <FaWindows className={iconClass} aria-hidden="true" />;
  }
  if (normalized.includes("mac") || normalized.includes("ios") || normalized.includes("apple")) {
    return <FaApple className={iconClass} aria-hidden="true" />;
  }
  if (normalized.includes("android")) {
    return <FaAndroid className={iconClass} aria-hidden="true" />;
  }
  if (normalized.includes("linux") || normalized.includes("steam")) {
    return <FaLinux className={iconClass} aria-hidden="true" />;
  }
  if (normalized.includes("chrome")) {
    return <FaChrome className={iconClass} aria-hidden="true" />;
  }
  return <FaGlobe className={iconClass} aria-hidden="true" />;
}

export function CloudSaveStoreIcon({
  storeKey,
  className,
}: {
  storeKey: string;
  className?: string;
}) {
  const iconClass = cn("size-3.5 shrink-0", className);
  if (storeKey === "epicGamesLauncher") {
    return <EpicGamesIcon className={iconClass} aria-hidden="true" />;
  }
  if (storeKey === "steam") {
    return <FaSteam className={iconClass} aria-hidden="true" />;
  }
  return null;
}

export function ExternalArrowIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M5.25 10.75 10.75 5.25M6 5.25h4.75V10"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SpecCheckIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.5 8.2 6.6 11.3 12.5 4.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SpecCrossIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SpecLimitedIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M8 2.4 13.8 12.6a.75.75 0 0 1-.65 1.12H2.85a.75.75 0 0 1-.65-1.12L8 2.4Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path d="M8 6.2v3.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11.3" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function SpecHackableIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M10.8 2.6a3.2 3.2 0 0 0-3.7 4.4l-4 4a1.35 1.35 0 1 0 1.9 1.9l4-4a3.2 3.2 0 0 0 4.4-3.7l-1.7 1.7-1.9-.6-.6-1.9 1.6-1.8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DrmShieldIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M8 1.9 13 3.8v3.8c0 3.2-2.1 5.4-5 6.5-2.9-1.1-5-3.3-5-6.5V3.8L8 1.9Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 8.1 7.5 9.4 10 6.7"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EngineChipIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="4.2"
        y="4.2"
        width="7.6"
        height="7.6"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.45"
      />
      <rect x="6.5" y="6.5" width="3" height="3" rx="0.5" fill="currentColor" />
      <path
        d="M6.3 2v2.2M9.7 2v2.2M6.3 11.8V14M9.7 11.8V14M2 6.3h2.2M2 9.7h2.2M11.8 6.3H14M11.8 9.7H14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloudSyncIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-3.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.6 12.2h7.1a2.6 2.6 0 0 0 .3-5.18A3.8 3.8 0 0 0 4.8 5.8a2.8 2.8 0 0 0-.2 6.4Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VideoDisplayIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="1.8"
        y="2.6"
        width="12.4"
        height="8.4"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.45"
      />
      <path
        d="M5.5 13.4h5M8 11v2.4"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InputControllerIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.6 4.6h6.8a2.8 2.8 0 0 1 2.74 2.25l.52 2.6a2.1 2.1 0 0 1-3.54 1.9l-1.17-1.15h-3.9l-1.17 1.15a2.1 2.1 0 0 1-3.54-1.9l.52-2.6A2.8 2.8 0 0 1 4.6 4.6Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M5.4 6.6v2.2M4.3 7.7h2.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="10.8" cy="7.1" r="0.7" fill="currentColor" />
      <circle cx="11.9" cy="8.2" r="0.7" fill="currentColor" />
    </svg>
  );
}

export function NetworkGlobeIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
      <ellipse cx="8" cy="8" rx="2.7" ry="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.3 8h11.4M3.2 5.2h9.6M3.2 10.8h9.6" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
