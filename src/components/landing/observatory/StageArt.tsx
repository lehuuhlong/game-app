"use client";

import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { GameVisualGraphic } from "../GameVisualGraphic";
import { ArtFrame } from "./ArtFrame";
import { HeroArt, hasHeroArt } from "./HeroArt";
import { usePausedSvg } from "./usePausedSvg";

// Shared by the /games launcher and the /leaderboard champion stage.

/**
 * Backdrop box: in flow on phones, behind the copy from `sm` up. A mask fades it into the
 * ground toward the copy (left) and the rail (bottom), so no overlay colour sits on the art.
 */
export const STAGE_ART_BOX =
  "relative aspect-[16/10] w-full [mask-image:linear-gradient(to_top,transparent_0%,#000_34%)] sm:absolute sm:inset-y-0 sm:right-0 sm:aspect-auto sm:w-[86%] sm:[mask-composite:intersect] sm:[mask-image:linear-gradient(to_right,transparent_0%,transparent_14%,#000_55%),linear-gradient(to_top,transparent_0%,#000_42%)] lg:w-[74%]";

/**
 * Leaderboard variant: the art stays clear of the long title column (left ramp starts at a
 * third of the box) and dissolves well before the cover rail, so frame edges in the card art
 * never cut through type or covers.
 */
export const STAGE_ART_BOX_DEEP =
  "relative aspect-[16/10] w-full [mask-image:linear-gradient(to_top,transparent_0%,#000_40%)] sm:absolute sm:inset-y-0 sm:right-0 sm:aspect-auto sm:w-[86%] sm:[mask-composite:intersect] sm:[mask-image:linear-gradient(to_right,transparent_0%,transparent_22%,#000_60%),linear-gradient(to_top,transparent_0%,transparent_12%,#000_55%)] lg:w-[74%] lg:[mask-image:linear-gradient(to_right,transparent_0%,transparent_32%,#000_64%),linear-gradient(to_top,transparent_0%,transparent_12%,#000_55%)]";

/**
 * Stage backdrop: the game's stage-resolution illustration when it has one, else its card
 * preview scaled up. Animation holds still under reduced motion.
 */
export function StageArt({ id, focusX }: { id: string; focusX: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePausedSvg(ref, Boolean(useReducedMotion()));
  return (
    <div ref={ref} className="relative h-full w-full">
      {hasHeroArt(id) ? (
        <div className="absolute inset-0 opacity-70">
          <HeroArt id={id} />
        </div>
      ) : (
        <ArtFrame
          id={id}
          focusX={focusX}
          className="h-full w-full opacity-60 saturate-[0.85]"
        />
      )}
    </div>
  );
}

/** Rail cover art: only the selected cover animates. */
export function CoverArt({ id, active }: { id: string; active: boolean }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const reduce = useReducedMotion();
  usePausedSvg(ref, reduce || !active);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`absolute inset-[3px] overflow-hidden rounded-[11px] transition-opacity duration-300 ${
        active ? "opacity-100" : "opacity-60 group-hover:opacity-90"
      }`}
    >
      <GameVisualGraphic id={id} />
    </span>
  );
}

