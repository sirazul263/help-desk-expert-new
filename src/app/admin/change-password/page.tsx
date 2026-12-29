"use client";

import { useActionState } from "react";
import { changePassword } from "@/actions/auth";

const FIELDS = [
  ["currentPassword", "Current password", "current-password"],
  ["newPassword", "New password (at least 8 characters)", "new-password"],
  ["confirmPassword", "New password again", "new-password"],
] as const;

export default function AdminChangePasswordPage() {
  const [state, formAction, pending] = useActionState(changePassword, null);

  return (
    <div className="adm-content">
      <h2 className="cs-title">Change password</h2>
      <p className="cs-subtitle">
        This is the password you use to sign in to the admin panel.
      </p>

      {state?.error && (
        <p className="gm-message gm-bad" role="alert">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p className="gm-message gm-ok" role="status">
          {state.success}
        </p>
      )}

      <form action={formAction} className="gm-card">
        {FIELDS.map(([name, label, autoComplete]) => (
          <div key={name} className="gm-field">
            <label className="cs-dialog-label" htmlFor={name}>
              {label}
            </label>
            <input
              id={name}
              name={name}
              type="password"
              className="cs-search cs-dialog-input"
              autoComplete={autoComplete}
              minLength={name === "currentPassword" ? undefined : 8}
              required
            />
          </div>
        ))}
        <button className="cs-meeting-btn" disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </button>
      </form>
    </div>
  );
}
