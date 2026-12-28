/** id of the empty role="status" region rendered by the root layout. */
export const ANNOUNCER_ID = "live-announcer";

/** Marks a status region inside a modal dialog (see components/ui/Dialog). */
export const DIALOG_ANNOUNCER_ATTR = "data-announcer";

type Notifiable = { ariaNotify?: (message: string) => void };

/**
 * Speak a short status message to screen readers, e.g. "Copied to clipboard".
 *
 * Content behind an open modal <dialog> is inert, so a live region there is
 * never announced. The message is therefore sent from inside the top-most
 * modal when one is open, and from the document otherwise. `ariaNotify()` is
 * used where the browser has it; elsewhere it falls back to an empty
 * role="status" region that already exists in the DOM (a region inserted
 * together with its text is not announced).
 */
export function announce(message: string): void {
  if (typeof document === "undefined" || !message) return;

  const modal = document.querySelector<HTMLDialogElement>("dialog:modal");
  const target = (modal ?? document) as (Element | Document) & Notifiable;
  if (typeof target.ariaNotify === "function") {
    target.ariaNotify(message);
    return;
  }

  const region = modal
    ? modal.querySelector<HTMLElement>(`[${DIALOG_ANNOUNCER_ATTR}]`)
    : document.getElementById(ANNOUNCER_ID);
  if (!region) return;

  // Clear first, then set in a later frame, so repeating the same message
  // ("Copied" twice) is announced again.
  region.textContent = "";
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}
