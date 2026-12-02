"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";
import { leaveGroup, openMonth } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useToast } from "@/components/toast";
import { dangerButton, input, primaryButton, secondaryButton } from "@/components/ui";
import { GENERIC_ERROR_MESSAGE } from "@/lib/messages";

export function CopyInviteButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <button
        type="button"
        className={secondaryButton}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Clipboard can be blocked (e.g. non-secure context); the code is on screen anyway.
          }
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      {/* Tells screen reader users the copy worked. */}
      <span role="status" className="sr-only">
        {copied ? "Invite code copied" : ""}
      </span>
    </>
  );
}

export function OpenMonthForm({
  groupId,
  months,
}: {
  groupId: string;
  /** The months that can still be opened, as "YYYY-MM" keys and labels. */
  months: { key: string; label: string }[];
}) {
  const toast = useToast();
  return (
    <form
      action={async (formData) => {
        try {
          // On success this redirects to the new month.
          const result = await openMonth(groupId, formData);
          if (result.error) toast.show(result.error);
        } catch (e) {
          // Let Next.js handle its redirect and notFound() signals.
          unstable_rethrow(e);
          toast.show(GENERIC_ERROR_MESSAGE);
        }
      }}
      className="flex gap-2"
    >
      <label htmlFor="month" className="sr-only">
        Month to open
      </label>
      <select id="month" name="month" className={input}>
        {months.map((m) => (
          <option key={m.key} value={m.key}>
            {m.label}
          </option>
        ))}
      </select>
      <SubmitButton className={`${primaryButton} shrink-0`} pendingLabel="Opening…">
        Open month
      </SubmitButton>
    </form>
  );
}

export function LeaveGroupButton({ groupId, groupName }: { groupId: string; groupName: string }) {
  const toast = useToast();
  return (
    <form
      action={async () => {
        try {
          // On success this redirects to the home page.
          await leaveGroup(groupId);
        } catch (e) {
          unstable_rethrow(e);
          toast.show(GENERIC_ERROR_MESSAGE);
        }
      }}
      onSubmit={(e) => {
        if (!confirm(`Leave ${groupName}? Your marked dates in this group will be deleted.`)) {
          e.preventDefault();
        }
      }}
    >
      <SubmitButton className={dangerButton} pendingLabel="Leaving…">
        Leave group
      </SubmitButton>
    </form>
  );
}
