"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Text to paste somewhere else, with a button that copies it. */
export default function CopyText({
  label,
  text,
}: {
  label: string;
  text: string;
}) {
  const [state, setState] = useState<"" | "copied" | "failed">("");

  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(""), 2500);
    return () => clearTimeout(t);
  }, [state]);

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState("copied"),
      () => setState("failed"),
    );

  return (
    <figure className="copy-text">
      <figcaption>
        {label}
        <button type="button" onClick={copy} aria-label={`Copy: ${label}`}>
          {state === "copied" ? (
            <Check aria-hidden="true" />
          ) : (
            <Copy aria-hidden="true" />
          )}
          <span role="status">
            {state === "copied"
              ? "Copied"
              : state === "failed"
                ? "Select the text to copy it"
                : "Copy"}
          </span>
        </button>
      </figcaption>
      <blockquote>{text}</blockquote>
    </figure>
  );
}
