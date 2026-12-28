/**
 * Shared UI control tokens and semantic helpers.
 * Uses CSS custom properties from globals.css — never raw hex values.
 */

export const uiInput =
  "block w-full min-h-[44px] rounded-[8px] border border-line-control bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted transition-colors duration-150 focus:border-primary disabled:bg-surface-subtle disabled:text-muted";

export const uiSelect =
  "block w-full min-h-[44px] rounded-[8px] border border-line-control bg-surface px-3 py-2 text-sm text-ink transition-colors duration-150 focus:border-primary disabled:bg-surface-subtle disabled:text-muted";

export const uiLabel = "block text-sm font-medium text-ink mb-1.5";

export const uiCard = "rounded-[12px] border border-line bg-surface";

export const uiButtonPrimary =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover active:translate-y-[1px] disabled:opacity-50";

export const uiButtonSecondary =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] border border-line-control bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle active:translate-y-[1px] disabled:opacity-50";

export const uiButtonDanger =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-danger px-4 py-2.5 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 active:translate-y-[1px] disabled:opacity-50";

export function getPaymentBadgeClass(method: string): string {
  switch (method) {
    case "Credit":
      return "bg-brand-yellow-bg text-brand-yellow-text";
    case "Cash":
      return "bg-brand-cyan-bg text-brand-cyan-text";
    case "POS":
      return "bg-primary-tint text-primary-text";
    case "Transfer":
      return "bg-success-bg text-success";
    default:
      return "bg-brand-pink-bg text-brand-pink-text";
  }
}
