"use client";

import { useState } from "react";
import { leaveGroup } from "@/app/actions";
import { dangerButton, secondaryButton } from "@/components/ui";

export function CopyInviteButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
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
  );
}

export function LeaveGroupButton({ groupId, groupName }: { groupId: string; groupName: string }) {
  return (
    <form
      action={leaveGroup.bind(null, groupId)}
      onSubmit={(e) => {
        if (!confirm(`Leave ${groupName}? Your marked dates in this group will be deleted.`)) {
          e.preventDefault();
        }
      }}
    >
      <button type="submit" className={dangerButton}>
        Leave group
      </button>
    </form>
  );
}
