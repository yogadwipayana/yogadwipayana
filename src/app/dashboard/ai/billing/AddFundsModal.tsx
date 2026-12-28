"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Ticket } from "lucide-react";

import { ModalDialog, ModalTitleBar, SHEET_PANEL_CLASS } from "@/components/ui/ModalDialog";
import { AI_VOUCHER_URL } from "@/lib/store-links";

const TITLE_ID = "redeem-voucher-title";

/* -------------------------------------------------------------------------- */
/*  AddFundsModal                                                              */
/* -------------------------------------------------------------------------- */

const TRIGGER_STYLES = {
  /** Small inline button, used inside the billing card footer. */
  compact:
    "rounded-md border border-white/[0.08] px-3 py-1.5 text-[12px] text-white/60 hover:bg-white/[0.04] hover:text-white/80 transition-colors",
  /** Page-header button, sized to sit next to the wallet's redeem button. */
  header:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-white/[0.1] px-3.5 py-2 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/[0.04] hover:text-white",
};

export default function AddFundsModal({
  label = "Redeem voucher",
  variant = "compact",
}: {
  label?: string;
  variant?: keyof typeof TRIGGER_STYLES;
}) {
  const router = useRouter();
  const [open, setOpen]       = useState(false);
  const [code, setCode]       = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  function close() {
    setOpen(false);
    setCode("");
    setLoading(false);
    setSuccess(false);
    setError(null);
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 4) {
      setError("Enter the voucher code from your purchase.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/voucher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        setError(body?.error ?? "Voucher redemption failed. Please try again.");
        return;
      }

      setSuccess(true);
      router.refresh();
    } catch {
      setError("Voucher redemption failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={TRIGGER_STYLES[variant]}
      >
        {variant === "header" && <Ticket className="h-4 w-4" aria-hidden />}
        {label}
      </button>

      {open && (
        <ModalDialog
          onClose={close}
          labelledBy={TITLE_ID}
          dismissible={!loading}
          className={SHEET_PANEL_CLASS}
        >
          <div className="space-y-5">
            <ModalTitleBar id={TITLE_ID} title="Redeem voucher" onClose={close} />

            {success ? (
              <div className="space-y-4">
                <div className="rounded-md border border-[#3ecf8e]/20 bg-[#3ecf8e]/[0.06] p-4">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#3ecf8e]">Voucher redeemed</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
                    Your credit has been added to your balance.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="w-full rounded-md bg-[#3ecf8e] py-2.5 text-[13px] font-medium text-[#171717] hover:bg-[#24b47e] transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleRedeem} className="space-y-5">
                <p className="text-[13px] leading-relaxed text-white/45">
                  Bought a credit voucher? Enter its code to instantly top up your AI balance.
                </p>

                <div>
                  <label htmlFor="voucher-code" className="mb-1.5 block text-[10px] uppercase tracking-[0.1em] text-white/35">Voucher code</label>
                  <div className="flex items-center rounded-md border border-white/[0.08] bg-[#1c1c1c] px-3 focus-within:border-[#3ecf8e]/40 transition-colors">
                    <Ticket className="h-4 w-4 shrink-0 text-white/30" />
                    <input
                      id="voucher-code"
                      data-autofocus
                      type="text"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        setError(null);
                      }}
                      disabled={loading}
                      placeholder="XXXX-XXXX-XXXX"
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full bg-transparent px-3 py-2.5 font-mono text-[16px] sm:text-[14px] tracking-wide text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-white/20 focus:outline-hidden disabled:opacity-50"
                    />
                  </div>
                  <a
                    href={AI_VOUCHER_URL}
                    target="_blank" rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-white/40 hover:text-white/70 transition-colors"
                  >
                    Don&apos;t have one? Order a voucher via WhatsApp
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {error && <p role="alert" className="mt-1.5 text-[12px] text-red-400">{error}</p>}
                </div>

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={close} className="inline-flex h-9 items-center rounded-md border border-white/[0.08] px-4 text-[13px] text-white/50 hover:bg-white/[0.04] transition-colors">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-9 items-center rounded-md bg-[#3ecf8e] px-4 text-[13px] font-medium text-[#171717] hover:bg-[#24b47e] transition-colors disabled:opacity-60"
                  >
                    {loading ? "Redeeming…" : "Redeem"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </ModalDialog>
      )}
    </>
  );
}
