import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { PanelsTopLeft, X } from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   SLIDE PANEL — Zoho Projects-style right-side slide-in drawer
   ═══════════════════════════════════════════════════════════════
   Props:
     open      — boolean, controls visibility
     onClose   — callback when backdrop or X is clicked
     title     — string, panel header title (optional)
     width     — "sm" | "md" | "lg" | "xl"  (default "md")
     children  — panel body content
═══════════════════════════════════════════════════════════════ */

const WIDTH_MAP = {
  sm: "max-w-full md:max-w-sm",
  md: "max-w-full md:max-w-md",
  lg: "max-w-full md:max-w-lg",
  xl: "max-w-full md:max-w-xl",
  "2xl": "max-w-full md:max-w-2xl",
  "3xl": "max-w-full md:max-w-3xl",
  "4xl": "max-w-full md:max-w-4xl",
  "5xl": "max-w-full md:max-w-5xl",
  full: "max-w-full",
};

export default function SlidePanel({ open, onClose, title, width = "md", managedFocus = false, portal = false, children }) {
  const panelRef = useRef(null);

  /* Close on Escape key */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  /* Lock body scroll while open */
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (!open || !managedFocus) return;
    const trigger = document.activeElement;
    panelRef.current?.querySelector("[aria-label='Close panel']")?.focus();
    return () => { if (trigger?.isConnected) trigger.focus(); };
  }, [open, managedFocus]);

  const keepFocus = (event) => {
    if (!managedFocus || event.key !== "Tab") return;
    const controls = [...panelRef.current.querySelectorAll("button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], summary")]
      .filter((element) => (!element.hasAttribute("tabindex") || element.tabIndex >= 0) && element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  if (!open) return null;

  const overlay = (
    <div className={`fixed inset-0 flex justify-end ${portal ? "z-[1200]" : "z-50"}`}>
      {/* ─── Backdrop ─────────────────────────────── */}
      <div
        className="workspace-scrim absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]"
        onClick={onClose}
      />

      {/* ─── Panel ────────────────────────────────── */}
      <div
        ref={panelRef}
        role={managedFocus ? "dialog" : undefined}
        aria-modal={managedFocus || undefined}
        aria-label={managedFocus ? title : undefined}
        onKeyDown={managedFocus ? keepFocus : undefined}
        className={`
          workspace-slide-panel relative w-full ${WIDTH_MAP[width] || WIDTH_MAP.md}
          h-full bg-[#0b1220] border-l border-white/10 ${portal ? "text-[var(--role-text,currentColor)]" : ""}
          shadow-[-8px_0_32px_rgba(0,0,0,0.5)]
          flex flex-col
          animate-[slideInRight_0.3s_cubic-bezier(0.16,1,0.3,1)]
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ─── Header ───────────────────────────── */}
        {title && (
          <div className="workspace-slide-panel-heading flex items-center justify-between px-6 py-4 border-b border-white/[0.08] shrink-0">
            <span className="crest-icon" aria-hidden="true"><PanelsTopLeft size={19} /></span>
            <h3 className="flex-1 text-lg font-semibold text-white pr-4">{title}</h3>
            <button
              type="button" aria-label="Close panel"
              onClick={onClose}
              className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Close button when no title */}
        {!title && (
          <button
            type="button" aria-label="Close panel"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        )}

        {/* ─── Body (scrollable) ────────────────── */}
        <div className="workspace-slide-panel-content flex-1 overflow-y-auto overflow-x-hidden p-6">
          {children}
        </div>
      </div>
    </div>
  );

  return portal ? createPortal(overlay, document.body) : overlay;
}
