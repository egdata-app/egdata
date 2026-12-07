import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Isometric Mystery Vault crate emblem for Free Games.
 */
export function FreeGamesGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M10 2.5L17 6.25V13.75L10 17.5L3 13.75V6.25L10 2.5Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M10 2.5L17 6.25L10 10L3 6.25L10 2.5Z" fill="currentColor" fillOpacity="0.28" />
      <path
        d="M10 2.5L17 6.25V13.75L10 17.5L3 13.75V6.25L10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M3 6.25L10 10M10 10L17 6.25M10 10V17.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6.5 4.4L13.5 8.15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Beveled discount ticket emblem for Deals.
 */
export function DealsGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3 5.5C3 4.39543 3.89543 3.5 5 3.5H10.1716C10.702 3.5 11.2107 3.71071 11.5858 4.08579L16.7071 9.20711C17.4882 9.98816 17.4882 11.2545 16.7071 12.0355L12.0355 16.7071C11.2545 17.4882 9.98816 17.4882 9.20711 16.7071L4.08579 11.5858C3.71071 11.2107 3.5 10.702 3.5 10.1716V5.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="7.25" cy="7.25" r="1.25" fill="currentColor" />
      <path d="M9.5 13L13 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="10" r="0.85" fill="currentColor" />
      <circle cx="12.5" cy="12.5" r="0.85" fill="currentColor" />
    </svg>
  );
}

/**
 * Editorial dispatch / live signal emblem for News.
 */
export function NewsGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2.75"
        y="3.25"
        width="14.5"
        height="13.5"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="5.5" y="6" width="4.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.55" />
      <path
        d="M12 6.75H14.5M12 9.75H14.5M5.5 13.25H14.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Geometric 3-tier leaderboard podium with crown chevron for Rankings.
 */
export function RankingsGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M7.75 7.5H12.25V16.5H7.75V7.5Z"
        fill="currentColor"
        fillOpacity="0.3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M3 11H7.75V16.5H3V11Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12.25 12.75H17V16.5H12.25V12.75Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 5L10 3L12 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Hexagonal catalog node & telemetry rails for Backend Spotlight.
 */
export function BackendSpotlightGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M10 2.5L16.5 6.25V13.75L10 17.5L3.5 13.75V6.25L10 2.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M10 6.25L13.25 8.125V11.875L10 13.75L6.75 11.875V8.125L10 6.25Z"
        fill="currentColor"
        fillOpacity="0.45"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M10 2.5V6.25M16.5 13.75L13.25 11.875M3.5 13.75L6.75 11.875"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Layered editorial deck emblem for Roundup.
 */
export function RoundupGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="3"
        y="3"
        width="11"
        height="11"
        rx="2.25"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M14 6.5H15.25C16.2165 6.5 17 7.2835 17 8.25V15.25C17 16.2165 16.2165 17 15.25 17H8.25C7.2835 17 6.5 16.2165 6.5 15.25V14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M6 7.25H11M6 10H9.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Ascending bar chart with trend line for Monthly Stats.
 */
export function MonthlyStatsGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="3"
        y="11.5"
        width="3.25"
        height="5.5"
        rx="0.9"
        fill="currentColor"
        fillOpacity="0.3"
      />
      <rect
        x="8.375"
        y="8.5"
        width="3.25"
        height="8.5"
        rx="0.9"
        fill="currentColor"
        fillOpacity="0.45"
      />
      <rect
        x="13.75"
        y="5"
        width="3.25"
        height="12"
        rx="0.9"
        fill="currentColor"
        fillOpacity="0.7"
      />
      <path
        d="M3.5 8.75L8.25 5.75L11.75 7L16.5 3.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16.5" cy="3.25" r="1.25" fill="currentColor" />
    </svg>
  );
}

/**
 * Price-floor trough marker for Historical Low callouts (replaces generic sparkles).
 */
export function HistoricalLowGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3 5.25L7.5 9.75L11 6.75L15.75 12.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.75 12.5H16V9.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 16H17"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="2 2.5"
      />
    </svg>
  );
}

/**
 * Beveled game-tile mark for offer placeholders without cover artwork.
 */
export function CatalogOfferGlyph({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.75 3H13.5L16.5 6V15.25C16.5 16.2165 15.7165 17 14.75 17H4.75C3.7835 17 3 16.2165 3 15.25V4.75C3 3.7835 3.7835 3 4.75 3Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 12.5L9.5 9.5L11.5 11.5L13.75 9.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="7.25" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * Crisp solid triangle pip for positive/negative chart movement.
 */
export function RankDeltaGlyph({
  direction,
  className,
  ...props
}: IconProps & { direction: "up" | "down" }) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {direction === "up" ? (
        <path d="M6 2.5L10.25 8.75H1.75L6 2.5Z" fill="currentColor" />
      ) : (
        <path d="M6 9.5L1.75 3.25H10.25L6 9.5Z" fill="currentColor" />
      )}
    </svg>
  );
}
