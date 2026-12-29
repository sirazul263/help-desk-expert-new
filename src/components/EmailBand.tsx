"use client";

import { useState } from "react";

const EMAIL = "contact@helpdeskxpert.com";
const GMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}`;

// A mailto link does nothing when the visitor has no email app set up, so this
// offers Gmail in a new tab and a copy button instead.
export default function EmailBand() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="cta-band">
      <h2>Prefer to just send an email?</h2>
      <p>
        Write to us at{" "}
        <a href={`mailto:${EMAIL}`} className="!text-brand !underline">
          {EMAIL}
        </a>
      </p>
      <div className="cta-row">
        <a
          href={GMAIL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-lg btn-primary-lg"
        >
          Open in Gmail →
        </a>
        <button type="button" onClick={copy} className="btn-lg btn-outline-lg">
          {status === "copied" ? "Copied ✓" : "Copy email address"}
        </button>
      </div>
      <p role="status" className="!mt-4 !mb-0 text-[0.85rem]">
        {status === "copied" && "Address copied. Paste it into your email app."}
        {status === "failed" &&
          "Couldn't copy. Please select the address above."}
      </p>
    </div>
  );
}
