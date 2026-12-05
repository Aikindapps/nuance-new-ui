import type { ReactNode } from "react";
import { PageShell } from "../../components/ui/CenteredMessage";

// Shared layout of the email-link pages (NIC-1153). Mirrors CenteredMessage
// (which stays untouched) and adds phone sizes: base classes are phone, lg: desktop.

export const EMAIL_LINK_CLASS =
  "text-label font-medium text-brand-purple underline underline-offset-2 hover:no-underline lg:text-body";

function CheckingSpinner() {
  return (
    <svg
      className="mx-auto mb-6 size-[calc(64*var(--fpx))] animate-spin"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden
    >
      <circle cx="32" cy="32" r="30" stroke="#373A49" strokeOpacity="0.1" strokeWidth="4" />
      <circle
        cx="32"
        cy="32"
        r="30"
        stroke="#5405D4"
        strokeWidth="4"
        strokeDasharray="141.4 188.5"
      />
    </svg>
  );
}

type EmailLinkPageProps = {
  heading: string;
  body: string;
  // Confirm page only: the ring above the heading while checking.
  spinner?: boolean;
  busy?: boolean;
  children?: ReactNode;
};

export function EmailLinkPage({ heading, body, spinner, busy, children }: EmailLinkPageProps) {
  return (
    <PageShell>
      <main
        aria-live="polite"
        aria-busy={busy ? true : undefined}
        className="mx-auto max-w-[calc(932*var(--fpx))] px-6 py-24 text-center"
      >
        {spinner ? <CheckingSpinner /> : null}
        <h1 className="text-title-sm font-bold text-ink lg:text-title-md">{heading}</h1>
        <p className="mt-2 wrap-break-word text-label text-ink-80 lg:text-body">{body}</p>
        {children}
      </main>
    </PageShell>
  );
}
