"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

// Popover is Baseline "newly available" (Jan 2025): load the polyfill only
// where the browser lacks it, never unconditionally.
if (typeof window !== "undefined" && !Object.hasOwn(HTMLElement.prototype, "popover")) {
  void import("@oddbird/popover-polyfill");
}

export type PopoverPlacement = {
  /** Open below (`bottom`) or above (`top`) the anchor. */
  side: "top" | "bottom";
  /** Line up with the anchor's left edge, its right edge, or span its width. */
  align: "start" | "end" | "stretch";
  /** Gap between anchor and popover in px. Default 8. */
  gap?: number;
  /** Extra distance in from the anchor's right edge, for `end`. */
  endInset?: number;
};

const SM_UP = "(min-width: 640px)";

/**
 * The element an `absolute` child at this spot would be positioned against:
 * the nearest positioned ancestor. Using it as the anchor keeps the layouts
 * the menus had before (e.g. full composer width on mobile via `sm:relative`).
 */
function containingBlock(el: HTMLElement | null): HTMLElement {
  for (let node = el; node; node = node.parentElement) {
    if (getComputedStyle(node).position !== "static") return node;
  }
  return document.documentElement;
}

function place(pop: HTMLElement, anchor: HTMLElement, p: PopoverPlacement) {
  const r = anchor.getBoundingClientRect();
  const root = document.documentElement;
  const gap = p.gap ?? 8;
  const s = pop.style;
  s.position = "fixed";
  s.margin = "0";
  s.inset = "auto";
  if (p.side === "bottom") s.top = `${r.bottom + gap}px`;
  else s.bottom = `${root.clientHeight - r.top + gap}px`;
  s.width = p.align === "stretch" ? `${r.width}px` : "";
  if (p.align === "end") s.right = `${root.clientWidth - r.right + (p.endInset ?? 0)}px`;
  else s.left = `${r.left}px`;
}

type AnchoredPopoverProps = Omit<HTMLAttributes<HTMLDivElement>, "popover"> & {
  /** Referenced by the trigger's `popoverTarget`. */
  id: string;
  /** Mirror of the native open state, for trigger styling and closing. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placement: PopoverPlacement;
  /** Placement from the `sm` breakpoint up, when it differs. */
  smPlacement?: PopoverPlacement;
  /** Avoid display utilities here: they would override the hidden state. */
  className?: string;
  children: ReactNode;
};

/**
 * Menu or panel built on the Popover API (`popover="auto"`). Open it with a
 * `<button popoverTarget={id}>`. The browser then handles what the old
 * hand-rolled dropdowns approximated: light dismiss on an outside click, Esc,
 * one open menu at a time, top-layer stacking, and a tab order that goes from
 * the trigger straight into the menu. There is no invisible backdrop button.
 *
 * CSS anchor positioning is not yet Baseline, so the popover is placed from
 * the anchor's box when it opens and follows it on scroll and resize.
 */
export function AnchoredPopover({
  id,
  open,
  onOpenChange,
  placement,
  smPlacement,
  className,
  children,
  ...rest
}: AnchoredPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  const position = useEffectEvent(() => {
    const pop = ref.current;
    if (!pop) return;
    const p = smPlacement && window.matchMedia(SM_UP).matches ? smPlacement : placement;
    place(pop, containingBlock(pop.parentElement), p);
  });
  const report = useEffectEvent((next: boolean) => onOpenChange(next));

  // Native state -> React: trigger clicks, light dismiss and Esc.
  useEffect(() => {
    const pop = ref.current;
    if (!pop) return;
    const onBeforeToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") position();
    };
    const onToggle = (e: Event) => report((e as ToggleEvent).newState === "open");
    pop.addEventListener("beforetoggle", onBeforeToggle);
    pop.addEventListener("toggle", onToggle);
    return () => {
      pop.removeEventListener("beforetoggle", onBeforeToggle);
      pop.removeEventListener("toggle", onToggle);
    };
  }, []);

  // React -> native state, e.g. closing after an item is picked.
  useEffect(() => {
    const pop = ref.current;
    // Before the polyfill has loaded there is nothing to drive yet.
    if (!pop || typeof pop.showPopover !== "function") return;
    const isOpen = pop.matches(":popover-open");
    if (open && !isOpen) pop.showPopover();
    else if (!open && isOpen) pop.hidePopover();
  }, [open]);

  // Follow the anchor while open.
  useEffect(() => {
    if (!open) return;
    const follow = () => position();
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  return (
    <div ref={ref} id={id} popover="auto" className={cn("p-0", className)} {...rest}>
      {children}
    </div>
  );
}
