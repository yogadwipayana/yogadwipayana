"use client";

import { useEffectEvent, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { DIALOG_ANNOUNCER_ATTR } from "@/lib/client/announce";
import { cn } from "@/lib/utils";

type ModalDialogProps = {
  /**
   * Called once the dialog has closed: Esc, the mobile back gesture, a click
   * outside (when allowed), or a close button that calls this directly.
   * The parent closes the dialog by unmounting it.
   */
  onClose: () => void;
  /** id of the visible title. Give `label` instead when there is none. */
  labelledBy?: string;
  label?: string;
  /** Also close on a click outside the panel. Default true. */
  closeOnBackdrop?: boolean;
  /**
   * False while closing would lose work, such as a request in flight: Esc,
   * the back gesture and outside clicks are ignored until it flips back.
   */
  dismissible?: boolean;
  /** Panel styles: width, padding, border, background. */
  className?: string;
  children: ReactNode;
};

const supportsClosedBy = () =>
  typeof HTMLDialogElement !== "undefined" &&
  "closedBy" in HTMLDialogElement.prototype;

/**
 * Native modal `<dialog>` opened with `showModal()`. The browser supplies what
 * the old div overlays rebuilt by hand: the page behind is inert, focus stays
 * inside and returns to the trigger on close, Esc and the back gesture close
 * it, and it renders in the top layer above every z-index. Render it only
 * while open (`{open && <ModalDialog …/>}`), so its state resets on close.
 */
export function ModalDialog({
  onClose,
  labelledBy,
  label,
  closeOnBackdrop = true,
  dismissible = true,
  className,
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Read the latest value from the pointer listener without re-binding it.
  const canDismiss = useEffectEvent(() => dismissible);

  // Layout effect: its cleanup runs while the <dialog> is still in the DOM,
  // so close() can hand focus back to the trigger before React removes it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // React handles `autoFocus` itself at commit, before showModal() runs, so
    // it fails on a closed dialog. Mark the initial control with
    // `data-autofocus` instead (the primary field, or the safe action in a
    // destructive confirmation); without one the browser picks the first
    // focusable element.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  // Click-outside for browsers without `closedby` (Safari). Compare the
  // pointer with the panel box: the <dialog> itself is also the target for
  // clicks on its own padding, so a target check would misfire.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || !closeOnBackdrop || supportsClosedBy()) return;
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    // Press and release must both land outside, so a text-selection drag that
    // ends on the backdrop does not dismiss.
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e) && canDismiss()) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [closeOnBackdrop]);

  const closedBy = !dismissible ? "none" : closeOnBackdrop ? "any" : "closerequest";

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      // Not yet in React's DOM types; `closedby` is a plain attribute.
      {...({ closedby: closedBy } as Record<string, string>)}
      onCancel={(e) => {
        // `closedby="none"` is not honored everywhere, so guard here too.
        if (!dismissible) e.preventDefault();
      }}
      onClose={() => {
        // React StrictMode remounts once in development: the cleanup's close()
        // queues a `close` event that arrives after showModal() reopened it.
        if (ref.current?.open) return;
        onClose();
      }}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto bg-transparent p-0 text-white",
        className,
      )}
    >
      {children}
      {/* Content behind a modal is inert, so announce() speaks from here. */}
      <div {...{ [DIALOG_ANNOUNCER_ATTR]: "" }} role="status" className="sr-only" />
    </dialog>
  );
}

/**
 * Panel look shared by the dashboard's form dialogs: a bottom sheet on phones,
 * centered from `sm` up.
 */
export const SHEET_PANEL_CLASS =
  "mb-4 mt-auto max-h-[calc(100dvh-5rem)] max-w-[480px] rounded-xl border border-white/[0.1] bg-[#171717] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.5)] sm:m-auto sm:max-h-[calc(100dvh-3rem)]";

/** Dialog title (the first heading in the modal's scope, so an h1) plus Close. */
export function ModalTitleBar({
  id,
  title,
  onClose,
}: {
  id: string;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <h1 id={id} className="text-[17px] font-medium text-white">
        {title}
      </h1>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/30 transition-colors hover:text-white/60"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
