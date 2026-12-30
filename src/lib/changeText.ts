export interface Written {
  subject: string;
  text: string;
}

/** One unsent email before and after a change. */
export interface DraftChange {
  id: string;
  was: Written;
  now: Written;
}

export const oneLineEnd = (s: string) => s.replace(/\r\n?/g, "\n").trim();

/** Puts `next` wherever exactly `find` is written, in the subject too. */
export function changeText(
  draft: Written,
  find: string,
  next: string,
): Written | null {
  if (!find) return null;
  const put = (s: string) => {
    if (!s.includes(find)) return s;
    const changed = s.split(find).join(next);
    // Taking words out must not leave double spaces or empty lines behind.
    return next
      ? changed
      : changed
          .replace(/ {2,}/g, " ")
          .replace(/ +$/gm, "")
          .replace(/^ +/gm, "")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
  };
  const now = {
    // A subject is one line.
    subject: next.includes("\n") ? draft.subject : put(draft.subject),
    text: put(draft.text),
  };
  return now.subject === draft.subject && now.text === draft.text ? null : now;
}
