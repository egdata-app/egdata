import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

const TRIGGER_WORDS = ["climbot", "cairn"] as const;
const MAX_BUFFER_LENGTH = Math.max(...TRIGGER_WORDS.map((word) => word.length));

const RADIO_MESSAGE_KEYS = [
  "offerDetail.climbotEasterEgg.messages.belay",
  "offerDetail.climbotEasterEgg.messages.piton",
  "offerDetail.climbotEasterEgg.messages.chalk",
  "offerDetail.climbotEasterEgg.messages.bivouac",
  "offerDetail.climbotEasterEgg.messages.junk",
] as const;

const PULLEY_Y_RATIO = 88 / 128;
const TAIL_SEGMENTS = 44;
const FIXED_STEP_SECONDS = 1 / 60;
const COLLECT_RADIUS = 70;
const REEL_IN_SPEED = 420;
const PAY_OUT_SPEED = 1800;
const ROPE_SLACK = 42;
const MAX_PITONS = 5;
const PITON_PLACED_MESSAGE_KEY = "offerDetail.climbotEasterEgg.messages.pitonPlaced";
const PITON_RECOVERED_MESSAGE_KEY = "offerDetail.climbotEasterEgg.messages.piton";
const OUT_OF_ROPE_MESSAGE_KEY = "offerDetail.climbotEasterEgg.messages.outOfRope";

const getMaxRopeLength = () =>
  typeof window === "undefined" ? 900 : Math.max(600, window.innerHeight * 1.15);

const LEGS = [
  { hip: [42, 68], knee: [18, 74], ankle: [12, 92], foot: [9, 102], back: true },
  { hip: [86, 68], knee: [110, 74], ankle: [116, 92], foot: [119, 102], back: true },
  { hip: [42, 69], knee: [28, 88], ankle: [25, 104], foot: [22, 114], back: false },
  { hip: [86, 69], knee: [100, 88], ankle: [103, 104], foot: [106, 114], back: false },
] as const;

type RopePoint = {
  x: number;
  y: number;
  ox: number;
  oy: number;
};

type Piton = {
  id: number;
  x: number;
  y: number;
};

type PointerState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  updatedAt: number;
  inside: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isEditableElement = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable ||
    Boolean(target.closest("[contenteditable='true']"))
  );
};

const normalizeTitle = (title: string) =>
  title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();

export const isCairnOfferTitle = (title: string | null | undefined) => {
  if (!title) return false;
  return /^cairn(?:\b|$)/.test(normalizeTitle(title));
};

export function useCairnClimbotEasterEgg(enabled: boolean) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);

  const hide = useCallback(
    (notify = false) => {
      visibleRef.current = false;
      setVisible(false);
      if (notify) {
        toast(t("offerDetail.climbotEasterEgg.dismissedTitle"));
      }
    },
    [t],
  );

  const toggle = useCallback(
    (notify = true) => {
      const next = !visibleRef.current;
      visibleRef.current = next;
      setVisible(next);
      if (notify) {
        if (next) {
          toast(t("offerDetail.climbotEasterEgg.deployedTitle"), {
            description: t("offerDetail.climbotEasterEgg.deployedDescription"),
          });
        } else {
          toast(t("offerDetail.climbotEasterEgg.dismissedTitle"));
        }
      }
    },
    [t],
  );

  useEffect(() => {
    if (!enabled) return;

    let buffer = "";
    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return;

      if (event.key === "Escape" && visibleRef.current) {
        hide(true);
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key.length !== 1) return;

      const char = event.key.toLowerCase();
      if (!/[a-z]/.test(char)) {
        buffer = "";
        return;
      }

      buffer = (buffer + char).slice(-MAX_BUFFER_LENGTH);

      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        buffer = "";
      }, 2200);

      if (TRIGGER_WORDS.some((word) => buffer.endsWith(word))) {
        buffer = "";
        toggle(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [enabled, hide, toggle]);

  return {
    visible: enabled && visible,
    toggle,
    hide: useCallback(() => hide(false), [hide]),
  };
}

function ClimbotLeg({ hip, knee, ankle, foot, back }: (typeof LEGS)[number]) {
  const upper = `M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]}`;
  const lower = `M${knee[0]} ${knee[1]} L${ankle[0]} ${ankle[1]}`;
  const orange = back ? "#cf621f" : "#f47b2a";
  const shell = back ? "#b8b1a4" : "#ded8ca";

  return (
    <g opacity={back ? 0.92 : 1}>
      <path
        d={upper}
        fill="none"
        stroke="#1c2228"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={upper}
        fill="none"
        stroke={orange}
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={lower}
        fill="none"
        stroke="#1c2228"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={lower}
        fill="none"
        stroke={shell}
        strokeWidth="5.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={knee[0]} cy={knee[1]} r="5.5" fill="#1c2228" />
      <circle cx={knee[0]} cy={knee[1]} r="3" fill={orange} />
      <g transform={`translate(${foot[0]} ${foot[1]}) rotate(${back ? -12 : 12})`}>
        <path
          d="M0 -10 L2.3 -2.4 L10 0 L2.3 2.4 L0 10 L-2.3 2.4 L-10 0 L-2.3 -2.4 Z"
          fill="#1c2228"
          stroke="#1c2228"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M0 -10 L2.3 -2.4 L10 0 L2.3 2.4 L0 10 L-2.3 2.4 L-10 0 L-2.3 -2.4 Z"
          fill={orange}
          stroke="#1c2228"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="2" fill="#1c2228" />
      </g>
    </g>
  );
}

function ClimbotRobot({
  pinging,
  robot3dRef,
  spoolRef,
}: {
  pinging: boolean;
  robot3dRef: RefObject<HTMLDivElement | null>;
  spoolRef: RefObject<SVGGElement | null>;
}) {
  const backLegs = LEGS.filter((leg) => leg.back);
  const frontLegs = LEGS.filter((leg) => !leg.back);

  return (
    <div className="climbot-perspective">
      <div className={pinging ? "climbot-ping" : undefined}>
        <div ref={robot3dRef} className="climbot-3d relative aspect-square w-[86px] sm:w-[108px]">
          <svg
            viewBox="0 0 128 128"
            className="climbot-layer climbot-layer-back overflow-visible"
            aria-hidden="true"
          >
            {backLegs.map((leg, index) => (
              <ClimbotLeg key={`back-${index}`} {...leg} />
            ))}
          </svg>

          <svg
            viewBox="0 0 128 128"
            className="climbot-layer climbot-layer-body overflow-visible drop-shadow-[0_14px_18px_rgba(0,0,0,0.35)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="climbot-shell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f5f1e8" />
                <stop offset="0.55" stopColor="#e7e1d4" />
                <stop offset="1" stopColor="#c5bdac" />
              </linearGradient>
              <linearGradient id="climbot-orange" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff9547" />
                <stop offset="1" stopColor="#e4651c" />
              </linearGradient>
              <linearGradient id="climbot-rope-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#eef2f5" />
                <stop offset="1" stopColor="#9aa3ac" />
              </linearGradient>
            </defs>

            {/* Belay pulley and ribbed compactor core */}
            <circle cx="64" cy="88" r="12" fill="#1c2228" />
            <circle cx="64" cy="88" r="8.5" fill="#3a424b" />
            <g ref={spoolRef} className="climbot-spool">
              <path
                d="M64 80 L64 96 M56 88 L72 88 M58.5 82.5 L69.5 93.5 M69.5 82.5 L58.5 93.5"
                stroke="#6b747e"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="64" cy="80.5" r="1.5" fill="#f3cf9b" />
              <circle cx="64" cy="95.5" r="1.3" fill="#8f9aa5" />
            </g>
            <circle cx="64" cy="88" r="4" fill="#f47b2a" stroke="#1c2228" strokeWidth="2" />
            <path
              d="M55 79 Q48 86 54 96"
              fill="none"
              stroke="#1c2228"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d="M55 79 Q48 86 54 96"
              fill="none"
              stroke="url(#climbot-rope-metal)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <rect
              x="44"
              y="63"
              width="40"
              height="20"
              rx="5"
              fill="#2a3037"
              stroke="#1c2228"
              strokeWidth="2.4"
            />
            <path
              d="M50 68 V78 M56 68 V78 M64 68 V78 M72 68 V78 M78 68 V78"
              stroke="#4d5660"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Luggage-rack carrying handle */}
            <path
              d="M37 28 L46 10 L82 10 L91 28"
              fill="none"
              stroke="#1c2228"
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M37 28 L46 10 L82 10 L91 28"
              fill="none"
              stroke="url(#climbot-orange)"
              strokeWidth="7.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M50 13 H78"
              fill="none"
              stroke="#1c2228"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M50 13 H78"
              fill="none"
              stroke="url(#climbot-orange)"
              strokeWidth="3.8"
              strokeLinecap="round"
            />

            {/* Main boxy shell */}
            <rect
              x="22"
              y="24"
              width="84"
              height="46"
              rx="12"
              fill="url(#climbot-shell)"
              stroke="#1c2228"
              strokeWidth="2.8"
            />
            <path d="M94 27 Q103 29 103 37 V58 Q103 66 94 67 Z" fill="#000" opacity="0.12" />
            <path
              d="M28 34 Q31 31 38 31 H71"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M31 42 L37 46 M35 54 L40 51 M46 60 L49 57 M86 38 L91 42 M88 54 L93 51"
              stroke="#7c766a"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path d="M84 31 V63" stroke="#b3ac9c" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="28.5" cy="29.5" r="2.2" fill="#1c2228" />
            <circle cx="99.5" cy="29.5" r="2.2" fill="#1c2228" />
            <circle cx="28.5" cy="64.5" r="2.2" fill="#1c2228" />
            <circle cx="99.5" cy="64.5" r="2.2" fill="#1c2228" />

            {/* Harness strap and status lights */}
            <path
              d="M32 64 Q64 74 96 64"
              fill="none"
              stroke="#1c2228"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M32 64 Q64 74 96 64"
              fill="none"
              stroke="#f47b2a"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle
              className="climbot-beacon"
              cx="34"
              cy="37"
              r="3"
              fill="#f47b2a"
              stroke="#1c2228"
              strokeWidth="1.4"
            />
            <circle cx="42" cy="37" r="2" fill="#7dd3fc" />
          </svg>

          <svg
            viewBox="0 0 128 128"
            className="climbot-layer climbot-layer-front overflow-visible"
            aria-hidden="true"
          >
            {frontLegs.map((leg, index) => (
              <ClimbotLeg key={`front-${index}`} {...leg} />
            ))}
          </svg>

          <svg
            viewBox="0 0 128 128"
            className="climbot-layer climbot-layer-radio overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M103 46 L115 45 L116 27"
              fill="none"
              stroke="#1c2228"
              strokeWidth="5.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M103 46 L115 45 L116 27"
              fill="none"
              stroke="#4d5660"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="103"
              y="9"
              width="21"
              height="14"
              rx="3.5"
              fill="#f47b2a"
              stroke="#1c2228"
              strokeWidth="2.4"
            />
            <path
              d="M108 13.5 L112 18.5 M112 13.5 L108 18.5 M116 13.5 L120 18.5 M120 13.5 L116 18.5"
              stroke="#1c2228"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export function CairnClimbotEasterEgg({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [pitons, setPitons] = useState<Piton[]>([]);
  const [messageKey, setMessageKey] = useState<string | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [pinging, setPinging] = useState(false);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pitonsRef = useRef<Piton[]>([]);
  const nextPitonIdRef = useRef(1);
  const messageIndexRef = useRef(-1);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const robotButtonRef = useRef<HTMLButtonElement | null>(null);
  const robot3dRef = useRef<HTMLDivElement | null>(null);
  const ropeShadowRef = useRef<SVGPathElement | null>(null);
  const ropeBaseRef = useRef<SVGPathElement | null>(null);
  const ropeHighlightRef = useRef<SVGPathElement | null>(null);
  const ropeEndRef = useRef<SVGGElement | null>(null);
  const endTautRef = useRef<SVGCircleElement | null>(null);
  const spoolRef = useRef<SVGGElement | null>(null);
  const pointerRef = useRef<PointerState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    updatedAt: 0,
    inside: false,
  });
  const impulseRef = useRef(0);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (pingTimerRef.current) clearTimeout(pingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    pitonsRef.current = pitons;
  }, [pitons]);

  useEffect(() => {
    let rafId = 0;
    let points: RopePoint[] = [];
    let ropeLength = 16;
    let segmentLength = 16;
    let previousRopeLength = 16;
    let spoolAngle = 0;
    let lastFrameTime = performance.now();
    let accumulator = 0;
    let lastImpulse = impulseRef.current;
    let previousRobotY: number | null = null;
    let smoothRx = 3;
    let smoothRy = -10;
    let smoothRz = 0;
    let elapsed = 0;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    pointerRef.current = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      vx: 0,
      vy: 0,
      updatedAt: performance.now(),
      inside: false,
    };

    const handlePointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const previous = pointerRef.current;
      const dt = Math.max(1, now - previous.updatedAt) / 1000;
      const rawVx = (event.clientX - previous.x) / dt;
      const rawVy = (event.clientY - previous.y) / dt;

      pointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        vx: clamp(previous.vx * 0.65 + rawVx * 0.35, -1800, 1800),
        vy: clamp(previous.vy * 0.65 + rawVy * 0.35, -1800, 1800),
        updatedAt: now,
        inside: true,
      };
    };

    const handlePointerDown = (event: PointerEvent) => {
      pointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        vx: 0,
        vy: 0,
        updatedAt: performance.now(),
        inside: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current.inside = false;
      pointerRef.current.vx = 0;
      pointerRef.current.vy = 0;
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        handlePointerLeave();
      }
    };

    const readGeometry = () => {
      const strip = stripRef.current;
      const robot = robotButtonRef.current;
      if (!strip || !robot) return null;

      const stripRect = strip.getBoundingClientRect();
      const robotRect = robot.getBoundingClientRect();
      return {
        anchorX: stripRect.left + stripRect.width / 2,
        anchorY: window.innerHeight * 0.1 - 5,
        pulleyX: robotRect.left + robotRect.width / 2,
        pulleyY: robotRect.top + robotRect.height * PULLEY_Y_RATIO,
        robotCenterX: robotRect.left + robotRect.width / 2,
        robotCenterY: robotRect.top + robotRect.height * 0.48,
        robotFinalPulleyY: window.innerHeight * 0.25 + robotRect.height * PULLEY_Y_RATIO,
      };
    };

    const hangingRopeLength = (finalPulleyY: number) =>
      Math.max(260, window.innerHeight - finalPulleyY + 96);

    const initializeRope = (pulleyX: number, pulleyY: number, finalPulleyY: number) => {
      ropeLength = hangingRopeLength(finalPulleyY);
      previousRopeLength = ropeLength;
      segmentLength = ropeLength / TAIL_SEGMENTS;
      points = Array.from({ length: TAIL_SEGMENTS + 1 }, (_, index) => ({
        x: pulleyX,
        y: pulleyY + index * segmentLength,
        ox: pulleyX,
        oy: pulleyY + index * segmentLength,
      }));
    };

    const applyRopePaths = (
      anchorX: number,
      anchorY: number,
      pulleyX: number,
      pulleyY: number,
      curveOffset: number,
      showEndMarker: boolean,
    ) => {
      const midX = (anchorX + pulleyX) / 2 + curveOffset;
      const midY = (anchorY + pulleyY) / 2;
      let path = `M ${anchorX.toFixed(1)} ${anchorY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${pulleyX.toFixed(1)} ${pulleyY.toFixed(1)}`;

      for (let index = 1; index < points.length - 1; index++) {
        const point = points[index];
        const next = points[index + 1];
        const controlX = point.x.toFixed(1);
        const controlY = point.y.toFixed(1);
        const endX = ((point.x + next.x) / 2).toFixed(1);
        const endY = ((point.y + next.y) / 2).toFixed(1);
        path += ` Q ${controlX} ${controlY} ${endX} ${endY}`;
      }

      const last = points[points.length - 1];
      if (last) {
        path += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      }

      ropeShadowRef.current?.setAttribute("d", path);
      ropeBaseRef.current?.setAttribute("d", path);
      ropeHighlightRef.current?.setAttribute("d", path);
      if (ropeHighlightRef.current) {
        ropeHighlightRef.current.style.strokeDashoffset = `${(-elapsed * 26) % 10}px`;
      }
      if (ropeEndRef.current) {
        if (last) {
          ropeEndRef.current.setAttribute(
            "transform",
            `translate(${last.x.toFixed(1)} ${last.y.toFixed(1)})`,
          );
        }
        ropeEndRef.current.style.opacity = showEndMarker ? "1" : "0";
      }
    };

    const renderStaticRope = () => {
      const geometry = readGeometry();
      if (!geometry) return;
      if (!points.length) {
        initializeRope(geometry.pulleyX, geometry.pulleyY, geometry.robotFinalPulleyY);
      }
      const p0 = points[0];
      if (p0) {
        p0.x = geometry.pulleyX;
        p0.y = geometry.pulleyY;
        p0.ox = p0.x;
        p0.oy = p0.y;
      }
      applyRopePaths(
        geometry.anchorX,
        geometry.anchorY,
        geometry.pulleyX,
        geometry.pulleyY,
        0,
        false,
      );
    };

    const resetRope = () => {
      const geometry = readGeometry();
      if (!geometry) return;
      initializeRope(geometry.pulleyX, geometry.pulleyY, geometry.robotFinalPulleyY);
      previousRobotY = geometry.pulleyY;
      spoolAngle = 0;
      spoolRef.current?.setAttribute("transform", "rotate(0 64 88)");
      applyRopePaths(
        geometry.anchorX,
        geometry.anchorY,
        geometry.pulleyX,
        geometry.pulleyY,
        0,
        false,
      );
    };

    const simulateStep = (dt: number) => {
      const geometry = readGeometry();
      if (!geometry || !points.length) return;
      const p0 = points[0];
      const lastPoint = points[points.length - 1];
      if (!p0 || !lastPoint) return;

      elapsed += dt;

      const { anchorX, pulleyX, pulleyY, robotCenterX, robotCenterY, robotFinalPulleyY } = geometry;
      const pointer = pointerRef.current;
      const pointerDistance = Math.hypot(pointer.x - pulleyX, pointer.y - pulleyY);
      const attached = pointer.inside;
      const collected = attached && pointerDistance < COLLECT_RADIUS;
      const activePitons = attached && !collected ? pitonsRef.current : [];
      const maxRopeLength = getMaxRopeLength();
      const maxRouteLength = Math.max(40, maxRopeLength - ROPE_SLACK);
      const reachablePitons: Piton[] = [];

      let routeLength = 0;
      let routePreviousX = pulleyX;
      let routePreviousY = pulleyY;
      let endPointX = pointer.x;
      let endPointY = pointer.y;
      let maxedOut = false;

      if (attached && !collected) {
        for (const piton of activePitons) {
          const segment = Math.hypot(piton.x - routePreviousX, piton.y - routePreviousY);
          if (routeLength + segment <= maxRouteLength) {
            reachablePitons.push(piton);
            routeLength += segment;
            routePreviousX = piton.x;
            routePreviousY = piton.y;
          } else {
            const remaining = Math.max(0, maxRouteLength - routeLength);
            const fraction = segment > 0 ? remaining / segment : 0;
            endPointX = routePreviousX + (piton.x - routePreviousX) * fraction;
            endPointY = routePreviousY + (piton.y - routePreviousY) * fraction;
            routeLength = maxRouteLength;
            maxedOut = true;
            break;
          }
        }

        if (!maxedOut) {
          const segment = Math.hypot(pointer.x - routePreviousX, pointer.y - routePreviousY);
          if (routeLength + segment > maxRouteLength) {
            const remaining = Math.max(0, maxRouteLength - routeLength);
            const fraction = segment > 0 ? remaining / segment : 0;
            endPointX = routePreviousX + (pointer.x - routePreviousX) * fraction;
            endPointY = routePreviousY + (pointer.y - routePreviousY) * fraction;
            routeLength = maxRouteLength;
            maxedOut = true;
          } else {
            routeLength += segment;
            endPointX = pointer.x;
            endPointY = pointer.y;
          }
        }
      }

      if (attached) {
        const targetLength = collected
          ? 10
          : Math.min(maxRopeLength, Math.max(routeLength + ROPE_SLACK, 70));
        if (targetLength > ropeLength) {
          ropeLength = targetLength;
        } else {
          ropeLength = Math.max(targetLength, ropeLength - REEL_IN_SPEED * dt);
        }
      } else {
        const targetLength = Math.min(maxRopeLength, hangingRopeLength(robotFinalPulleyY));
        if (targetLength > ropeLength) {
          ropeLength = Math.min(targetLength, ropeLength + PAY_OUT_SPEED * dt);
        } else {
          ropeLength = Math.max(targetLength, ropeLength - REEL_IN_SPEED * dt);
        }
      }

      ropeLength = clamp(ropeLength, 8, maxRopeLength);
      segmentLength = ropeLength / TAIL_SEGMENTS;
      if (endTautRef.current) {
        endTautRef.current.style.visibility = maxedOut ? "visible" : "hidden";
      }

      const lengthDelta = ropeLength - previousRopeLength;
      previousRopeLength = ropeLength;
      if (Math.abs(lengthDelta) > 0.001) {
        spoolAngle = (spoolAngle + lengthDelta * 6.5) % 360;
        spoolRef.current?.setAttribute("transform", `rotate(${spoolAngle.toFixed(1)} 64 88)`);
      }

      p0.x = pulleyX;
      p0.y = pulleyY;
      p0.ox = pulleyX;
      p0.oy = pulleyY;

      const damping = 0.985;

      if (impulseRef.current !== lastImpulse) {
        const direction = impulseRef.current % 2 === 1 ? 1 : -1;
        for (let index = 2; index < points.length; index++) {
          const point = points[index];
          if (!point) continue;
          const wave = Math.sin(index * 0.42);
          point.ox -= wave * direction * 1.7;
        }
        lastImpulse = impulseRef.current;
      }

      for (let index = 1; index < points.length; index++) {
        const point = points[index];
        if (!point) continue;
        const vx = (point.x - point.ox) * damping;
        const vy = (point.y - point.oy) * damping;
        point.ox = point.x;
        point.oy = point.y;

        const depth = index / points.length;
        const ax =
          Math.sin(elapsed * 1.5 + index * 0.34) * (0.012 + depth * 0.012) +
          Math.sin(elapsed * 0.63 + index * 0.11) * 0.008;
        const ay = 0.34;

        point.x += vx + ax;
        point.y += vy + ay;
      }

      const pinX = collected ? pulleyX : endPointX;
      const pinY = collected ? pulleyY : endPointY;
      const pinnedPoints = new Map<number, { x: number; y: number }>();

      if (attached) {
        pinnedPoints.set(points.length - 1, { x: pinX, y: pinY });
        if (!collected && reachablePitons.length && routeLength > 0.001) {
          let cumulative = 0;
          let pitonPreviousX = pulleyX;
          let pitonPreviousY = pulleyY;
          let lastPitonIndex = 0;

          reachablePitons.forEach((piton, pitonIndex) => {
            cumulative += Math.hypot(piton.x - pitonPreviousX, piton.y - pitonPreviousY);
            pitonPreviousX = piton.x;
            pitonPreviousY = piton.y;

            const remainingPitons = reachablePitons.length - 1 - pitonIndex;
            const rawIndex = Math.round((cumulative / routeLength) * (TAIL_SEGMENTS - 1));
            const minIndex = lastPitonIndex + 1;
            const maxIndex = Math.max(minIndex, TAIL_SEGMENTS - 1 - remainingPitons);
            const index = clamp(rawIndex, minIndex, maxIndex);
            if (index < points.length - 1) {
              pinnedPoints.set(index, { x: piton.x, y: piton.y });
              lastPitonIndex = index;
            }
          });
        }
      }

      for (let iteration = 0; iteration < 8; iteration++) {
        p0.x = pulleyX;
        p0.y = pulleyY;
        for (const [index, pin] of pinnedPoints) {
          const point = points[index];
          if (point) {
            point.x = pin.x;
            point.y = pin.y;
          }
        }

        for (let index = 1; index < points.length; index++) {
          const point = points[index];
          const previous = points[index - 1];
          if (!previous || !point) continue;
          const pointPinned = pinnedPoints.has(index);
          const previousPinned = index === 1 || pinnedPoints.has(index - 1);
          if (pointPinned && previousPinned) continue;

          const deltaX = point.x - previous.x;
          const deltaY = point.y - previous.y;
          const distance = Math.hypot(deltaX, deltaY) || 0.0001;
          const difference = (distance - segmentLength) / distance;

          if (previousPinned) {
            point.x -= deltaX * difference;
            point.y -= deltaY * difference;
          } else if (pointPinned) {
            previous.x += deltaX * difference;
            previous.y += deltaY * difference;
          } else {
            const halfX = deltaX * difference * 0.5;
            const halfY = deltaY * difference * 0.5;
            previous.x += halfX;
            previous.y += halfY;
            point.x -= halfX;
            point.y -= halfY;
          }
        }

        for (const [index, pin] of pinnedPoints) {
          const point = points[index];
          if (point) {
            point.x = pin.x;
            point.y = pin.y;
          }
        }
      }

      const velocityY =
        previousRobotY == null ? 0 : (pulleyY - previousRobotY) / Math.max(dt, 0.001);
      previousRobotY = pulleyY;

      const pointerX = clamp((pointer.x - robotCenterX) / 240, -1, 1);
      const pointerY = clamp((pointer.y - robotCenterY) / 220, -1, 1);
      const targetRy = Math.sin(elapsed * 0.9) * 7 + pointerX * 9;
      const targetRx = Math.cos(elapsed * 1.15) * 2.4 + pointerY * 5 - 3;
      const targetRz =
        Math.sin(elapsed * 2.2) * 1.4 +
        clamp(-velocityY * 0.0022, -5, 5) +
        (collected ? Math.sin(elapsed * 8) * 1.8 : 0);
      const smoothing = 1 - Math.pow(0.001, dt);

      smoothRy += (targetRy - smoothRy) * smoothing;
      smoothRx += (targetRx - smoothRx) * smoothing;
      smoothRz += (targetRz - smoothRz) * smoothing;

      if (robot3dRef.current) {
        robot3dRef.current.style.transform = `rotateX(${smoothRx.toFixed(2)}deg) rotateY(${smoothRy.toFixed(2)}deg) rotateZ(${smoothRz.toFixed(2)}deg)`;
      }

      const ropeCurveOffset = Math.sin(elapsed * 1.1) * 1.6 + smoothRz * 0.5;
      applyRopePaths(
        anchorX,
        geometry.anchorY,
        pulleyX,
        pulleyY,
        ropeCurveOffset,
        attached && !collected,
      );
    };

    const handleResize = () => {
      resetRope();
    };

    if (reducedMotion) {
      renderStaticRope();
      window.addEventListener("resize", handleResize);
      return () => {
        window.removeEventListener("resize", handleResize);
      };
    }

    resetRope();
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerUp, { passive: true });
    window.addEventListener("blur", handlePointerLeave);
    document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastFrameTime = now;
        return;
      }

      const frameSeconds = Math.min((now - lastFrameTime) / 1000, 0.1);
      lastFrameTime = now;
      accumulator += frameSeconds;

      let steps = 0;
      while (accumulator >= FIXED_STEP_SECONDS && steps < 3) {
        simulateStep(FIXED_STEP_SECONDS);
        accumulator -= FIXED_STEP_SECONDS;
        steps += 1;
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("blur", handlePointerLeave);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const showBubble = useCallback((key: string) => {
    setMessageKey(key);
    setBubbleVisible(true);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubbleVisible(false), 2800);
  }, []);

  const handleRobotClick = () => {
    messageIndexRef.current = (messageIndexRef.current + 1) % RADIO_MESSAGE_KEYS.length;
    showBubble(RADIO_MESSAGE_KEYS[Math.max(messageIndexRef.current, 0)] ?? RADIO_MESSAGE_KEYS[0]);
    setPinging(true);
    impulseRef.current += 1;

    if (pingTimerRef.current) clearTimeout(pingTimerRef.current);
    pingTimerRef.current = setTimeout(() => setPinging(false), 520);
  };

  const placePiton = useCallback(
    (x: number, y: number) => {
      let placedX = x;
      let placedY = y;
      const strip = stripRef.current;
      const robot = robotButtonRef.current;

      if (strip && robot) {
        const robotRect = robot.getBoundingClientRect();
        const pulleyX = robotRect.left + robotRect.width / 2;
        const pulleyY = robotRect.top + robotRect.height * PULLEY_Y_RATIO;
        const maxRouteLength = Math.max(40, getMaxRopeLength() - ROPE_SLACK);

        let used = 0;
        let previousX = pulleyX;
        let previousY = pulleyY;
        for (const piton of pitonsRef.current) {
          const segment = Math.hypot(piton.x - previousX, piton.y - previousY);
          if (used + segment > maxRouteLength) break;
          used += segment;
          previousX = piton.x;
          previousY = piton.y;
        }

        const remaining = maxRouteLength - used;
        if (remaining <= 6) {
          showBubble(OUT_OF_ROPE_MESSAGE_KEY);
          return;
        }

        const deltaX = x - previousX;
        const deltaY = y - previousY;
        const distance = Math.hypot(deltaX, deltaY);
        if (distance > remaining) {
          const scale = remaining / distance;
          placedX = previousX + deltaX * scale;
          placedY = previousY + deltaY * scale;
        }
      }

      const nextPiton: Piton = {
        id: nextPitonIdRef.current,
        x: clamp(placedX, 18, window.innerWidth - 18),
        y: clamp(placedY, 18, window.innerHeight - 18),
      };
      nextPitonIdRef.current += 1;
      setPitons((current) => {
        const next = [...current, nextPiton];
        return next.length > MAX_PITONS ? next.slice(next.length - MAX_PITONS) : next;
      });
      showBubble(PITON_PLACED_MESSAGE_KEY);
    },
    [showBubble],
  );

  const recoverPiton = useCallback(
    (id: number) => {
      setPitons((current) => current.filter((piton) => piton.id !== id));
      showBubble(PITON_RECOVERED_MESSAGE_KEY);
    },
    [showBubble],
  );

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      if (
        event.target.closest(
          "a, button, input, textarea, select, [role='button'], [contenteditable='true'], [data-climbot-ui]",
        )
      ) {
        return;
      }
      placePiton(event.clientX, event.clientY);
    };

    window.addEventListener("click", handleDocumentClick);
    return () => {
      window.removeEventListener("click", handleDocumentClick);
    };
  }, [placePiton]);

  if (typeof document === "undefined") return null;

  const activeMessageKey = messageKey ?? RADIO_MESSAGE_KEYS[0];

  return (
    <>
      {createPortal(
        <div className="pointer-events-none fixed inset-0 z-40 select-none overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            {pitons.map((piton) => (
              <button
                key={piton.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  recoverPiton(piton.id);
                }}
                aria-label={t("offerDetail.climbotEasterEgg.recoverPiton")}
                title={t("offerDetail.climbotEasterEgg.recoverPiton")}
                className="climbot-piton pointer-events-auto absolute h-12 w-12 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ left: `${piton.x}px`, top: `${piton.y}px` }}
              >
                <span className="climbot-piton-body block h-full w-full">
                  <svg
                    viewBox="0 0 48 48"
                    className="h-full w-full overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.55)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M22 18 L27 17 L32 42 L27 45 L22 44 L19 26 Z"
                      fill="#c4ccd3"
                      stroke="#1c2228"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    <path d="M22.5 22 L25 22 L27.5 38 L24 39 Z" fill="#ffffff" opacity="0.35" />
                    <circle cx="24" cy="16" r="9" fill="none" stroke="#1c2228" strokeWidth="5" />
                    <circle cx="24" cy="16" r="9" fill="none" stroke="#f47b2a" strokeWidth="2.8" />
                    <circle
                      cx="24"
                      cy="16"
                      r="4.5"
                      fill="#2a3037"
                      stroke="#1c2228"
                      strokeWidth="1.6"
                    />
                    <circle cx="24" cy="16" r="1.8" fill="#0f1316" />
                  </svg>
                </span>
                <span className="climbot-piton-spark" aria-hidden="true" />
              </button>
            ))}
          </div>

          <svg
            className="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_0_2px_rgba(0,0,0,0.65)]"
            aria-hidden="true"
          >
            <path
              ref={ropeShadowRef}
              fill="none"
              stroke="rgba(28, 34, 40, 0.55)"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              ref={ropeBaseRef}
              fill="none"
              stroke="#c98a4a"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              ref={ropeHighlightRef}
              fill="none"
              stroke="#f3cf9b"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeDasharray="3 5"
            />
            <g ref={ropeEndRef} style={{ opacity: 0 }}>
              <circle
                ref={endTautRef}
                r="10"
                className="climbot-taut-ring"
                fill="none"
                stroke="#f47b2a"
                strokeWidth="1.5"
              />
              <circle r="5.4" fill="#f47b2a" stroke="#1c2228" strokeWidth="2" />
              <circle r="1.9" fill="#1c2228" />
              <circle cx="-1.5" cy="-1.5" r="1" fill="#ffd2a8" opacity="0.9" />
            </g>
          </svg>

          <div
            ref={stripRef}
            data-climbot-ui
            className="absolute inset-y-0 right-3 w-[86px] sm:right-5 sm:w-[108px]"
          >
            <svg
              viewBox="0 0 22 32"
              className="absolute left-1/2 top-[calc(10vh-18px)] h-8 w-auto -translate-x-1/2 drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
              aria-hidden="true"
            >
              <path
                d="M3 7 Q11 0 19 7"
                fill="none"
                stroke="#1c2228"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M3 7 Q11 0 19 7"
                fill="none"
                stroke="#f47b2a"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M11 3 L17 13 L14 18 L14 29 L8 29 L8 18 L5 13 Z"
                fill="#c4ccd3"
                stroke="#1c2228"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="11" cy="13" r="2.4" fill="#1c2228" />
            </svg>

            <div className="absolute inset-x-0 top-[25vh] flex justify-center">
              <button
                ref={robotButtonRef}
                type="button"
                onClick={handleRobotClick}
                aria-label={t("offerDetail.climbotEasterEgg.radioCheck")}
                title={t("offerDetail.climbotEasterEgg.radioCheck")}
                className="climbot-enter pointer-events-auto cursor-pointer rounded-2xl border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
              >
                <ClimbotRobot pinging={pinging} robot3dRef={robot3dRef} spoolRef={spoolRef} />
              </button>
            </div>

            {bubbleVisible && (
              <div
                role="status"
                className="climbot-bubble pointer-events-none absolute right-[calc(100%+10px)] top-[calc(25vh+18px)] w-max max-w-[min(220px,60vw)] rounded-xl border border-border/80 bg-card/95 px-3 py-2 text-xs leading-relaxed text-card-foreground shadow-xl shadow-black/40 backdrop-blur-md"
              >
                <span
                  className="mr-1.5 inline-block size-1.5 rounded-full bg-[#f47b2a] align-middle"
                  aria-hidden="true"
                />
                {t(activeMessageKey)}
              </div>
            )}
          </div>

          <div
            data-climbot-ui
            className="pointer-events-auto fixed bottom-16 right-4 z-50 flex items-center gap-1 rounded-full border border-border/70 bg-card/85 px-2.5 py-1 font-mono text-[11px] text-muted-foreground shadow-lg shadow-black/40 backdrop-blur-md"
          >
            <span className="text-[#f47b2a]" aria-hidden="true">
              ✦
            </span>
            <span>{t("offerDetail.climbotEasterEgg.badge")}</span>
            <span className="text-border" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("offerDetail.climbotEasterEgg.dismiss")}
              title={t("offerDetail.climbotEasterEgg.dismiss")}
              className="inline-flex size-5 items-center justify-center rounded-full transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
