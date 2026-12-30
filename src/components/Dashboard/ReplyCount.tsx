"use client";

import { useAdminAlerts } from "./useAdminAlerts";

export default function ReplyCount() {
  const count = useAdminAlerts().data?.replies.length ?? 0;
  if (!count) return null;
  return (
    <b className="adm-nav-count" aria-label={`${count} new replies`}>
      {count}
    </b>
  );
}
