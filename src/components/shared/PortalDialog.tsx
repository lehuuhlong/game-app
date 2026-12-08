"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

let activeScrollLocks = 0;
let savedBodyOverflow = "";
let savedHtmlOverflow = "";
let savedBodyPaddingRight = "";

function acquireScrollLock() {
  if (typeof document === "undefined") return;
  if (activeScrollLocks === 0) {
    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyPaddingRight = document.body.style.paddingRight;

    const scrollBarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    if (scrollBarWidth > 0) {
      const computedPad = parseFloat(
        window.getComputedStyle(document.body).paddingRight || "0",
      );
      document.body.style.paddingRight = `${computedPad + scrollBarWidth}px`;
    }
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("lenis:stop"));
  }
  activeScrollLocks += 1;
}

function releaseScrollLock() {
  if (typeof document === "undefined" || activeScrollLocks === 0) return;
  activeScrollLocks -= 1;
  if (activeScrollLocks === 0) {
    document.body.style.overflow = savedBodyOverflow;
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.paddingRight = savedBodyPaddingRight;
    window.dispatchEvent(new CustomEvent("lenis:start"));
  }
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((el) => {
    if (el.hasAttribute("disabled")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    return el.getClientRects().length > 0;
  });
}

export interface PortalDialogProps {
  open?: boolean;
  onClose?: () => void;
  allowClose?: boolean;
  labelledBy?: string;
  describedBy?: string;
  ariaLabel?: string;
  surface?: "observatory" | "arena";
  maxWidthClassName?: string;
  panelClassName?: string;
  backdropClassName?: string;
  showCloseButton?: boolean;
  closeLabel?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/**
 * Accessible modal dialog rendered into `document.body` via `createPortal` so parent
 * `backdrop-filter` or `transform` containers (such as the sticky Navbar) never clip it.
 */
export function PortalDialog({
  open = true,
  onClose,
  allowClose,
  labelledBy,
  describedBy,
  ariaLabel,
  surface,
  maxWidthClassName = "max-w-sm",
  panelClassName = "",
  backdropClassName = "",
  showCloseButton,
  closeLabel,
  initialFocusRef,
  children,
}: PortalDialogProps) {
  const isClient = useIsClient();
  const reduceMotion = useReducedMotion();
  const t = useTranslations("common");
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const canClose = Boolean(onClose) && allowClose !== false;
  const renderCloseButton = (showCloseButton ?? true) && canClose;

  // Scroll lock & Lenis coordination
  useEffect(() => {
    if (!open || !isClient) return;
    acquireScrollLock();
    return () => {
      releaseScrollLock();
    };
  }, [open, isClient]);

  // Focus management, focus trap, focus restoration, and Escape handling
  useEffect(() => {
    if (!open || !isClient) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    const rafId = window.requestAnimationFrame(() => {
      if (!panel) return;
      const target =
        initialFocusRef?.current ??
        panel.querySelector<HTMLElement>("[data-autofocus]") ??
        getFocusableElements(panel).find(
          (el) => el.dataset.dialogClose !== "true",
        ) ??
        getFocusableElements(panel)[0] ??
        panel;

      if (target && !panel.contains(document.activeElement)) {
        target.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (canClose && !e.defaultPrevented) {
          e.preventDefault();
          onCloseRef.current?.();
        }
        return;
      }

      if (e.key !== "Tab" || !panel) return;
      const focusables = getFocusableElements(panel);
      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!active || !panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
        return;
      }

      if (e.shiftKey) {
        if (active === first || active === panel) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open, isClient, canClose, initialFocusRef]);

  if (!open || !isClient) return null;

  // Dialogs are sheets of paper; `arena` keeps a dialog on the dark game-screen tokens (and
  // its `dark:` variants) for content drawn for a screen. `observatory` is a legacy alias.
  const surfaceClass = surface === "arena" ? "dark" : "";

  return createPortal(
    <div
      ref={backdropRef}
      data-lenis-prevent
      data-surface={surface === "arena" ? "arena" : undefined}
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto !bg-[rgb(36_32_22/0.5)] p-4 backdrop-blur-[2px] webkit:backdrop-blur-none ${surfaceClass} ${backdropClassName}`}
      onPointerDown={(e) => {
        pointerDownOnBackdropRef.current = e.target === backdropRef.current;
      }}
      onClick={(e) => {
        if (
          canClose &&
          pointerDownOnBackdropRef.current &&
          e.target === backdropRef.current
        ) {
          onCloseRef.current?.();
        }
        pointerDownOnBackdropRef.current = false;
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-label={!labelledBy ? ariaLabel : undefined}
        tabIndex={-1}
        data-lenis-prevent
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -14, rotate: -1.2 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0, rotate: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10, rotate: 0.8 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: "spring", stiffness: 400, damping: 32 }
        }
        className={`relative my-auto w-full ${maxWidthClassName} overflow-hidden rounded-[14px] border border-border bg-surface text-foreground shadow-surface-xl focus:outline-none ${panelClassName}`}
        onClick={(e) => e.stopPropagation()}
      >
        {renderCloseButton && (
          <button
            type="button"
            data-dialog-close="true"
            onClick={() => onCloseRef.current?.()}
            aria-label={closeLabel ?? t("closeDialog")}
            className="absolute right-2.5 top-2.5 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-pen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6.5 6.2c3.6 3.7 7.4 7.6 11.2 11.4" />
              <path d="M17.6 6.4c-3.9 3.6-7.6 7.4-11.3 11.2" />
            </svg>
          </button>
        )}
        {children}
      </motion.div>
    </div>,
    document.body,
  );
}
