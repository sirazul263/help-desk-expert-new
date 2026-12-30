"use client";

import { Draft } from "@/lib/contactTypes";
import { buildDesignedEmail } from "@/lib/emailDesign";

/** The email as it will look with the logo, colors and button. */
export function DesignPreview({ subject, text }: Omit<Draft, "design">) {
  return (
    <iframe
      className="ct-preview"
      title="Preview of the email"
      sandbox=""
      srcDoc={buildDesignedEmail(subject, text)}
    />
  );
}

export default function DesignChoice({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (design: boolean) => void;
}) {
  return (
    <>
      <label className="ct-check">
        <input
          type="checkbox"
          checked={draft.design}
          onChange={(e) => onChange(e.target.checked)}
        />
        Use the HelpDeskXpert design
      </label>
      {draft.design && (
        <DesignPreview subject={draft.subject} text={draft.text} />
      )}
    </>
  );
}
