"use client";

import { useEffect } from "react";
import { openedContact } from "@/lib/videoPlay";

/** On the Contact page: notes that the visitor came here after playing the video. */
export default function VideoToContact() {
  useEffect(openedContact, []);
  return null;
}
