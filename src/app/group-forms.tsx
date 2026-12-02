"use client";

import { useActionState } from "react";
import { createGroup, joinGroup, type FormState } from "@/app/actions";
import { input, primaryButton, secondaryButton } from "@/components/ui";
import { INVITE_CODE_LENGTH, MAX_GROUP_NAME_LENGTH } from "@/lib/limits";

const initial: FormState = {};

export function CreateGroupForm() {
  const [state, action, pending] = useActionState(createGroup, initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="group-name" className="font-medium">
        Create a group
      </label>
      <div className="flex gap-2">
        <input
          id="group-name"
          name="name"
          required
          maxLength={MAX_GROUP_NAME_LENGTH}
          placeholder="e.g. Makan Kakis"
          className={input}
        />
        <button type="submit" disabled={pending} className={primaryButton}>
          Create
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function JoinGroupForm() {
  const [state, action, pending] = useActionState(joinGroup, initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="invite-code" className="font-medium">
        Join with an invite code
      </label>
      <div className="flex gap-2">
        <input
          id="invite-code"
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          // Room for spaces or dashes when a code is typed in groups.
          maxLength={INVITE_CODE_LENGTH + 4}
          placeholder="e.g. K7MX2QH4PR"
          className={`${input} font-mono uppercase placeholder:font-sans placeholder:normal-case`}
        />
        <button type="submit" disabled={pending} className={secondaryButton}>
          Join
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
