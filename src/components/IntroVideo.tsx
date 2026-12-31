"use client";

import { SyntheticEvent, useRef, useState } from "react";
import { Play } from "lucide-react";
import { startPlay, watched } from "@/lib/videoPlay";

// The video file is only downloaded after the visitor presses play.
export default function IntroVideo() {
  const [playing, setPlaying] = useState(false);
  const seen = useRef({ at: 0, seconds: 0 });

  const play = () => {
    setPlaying(true);
    startPlay();
  };

  // Adds up what was really played, so skipping ahead does not count.
  const onTimeUpdate = (e: SyntheticEvent<HTMLVideoElement>) => {
    const { currentTime, duration, playbackRate } = e.currentTarget;
    const step = currentTime - seen.current.at;
    seen.current.at = currentTime;
    if (step > 0 && step < 1.5 * playbackRate) seen.current.seconds += step;
    if (duration) watched(seen.current.seconds / duration);
  };

  return (
    <div className="intro-video">
      {playing ? (
        <video
          controls
          autoPlay
          playsInline
          onTimeUpdate={onTimeUpdate}
          poster="/video/helpdeskxpert-cinematic.webp"
          aria-label="What HelpDeskXpert does and how we work"
        >
          <source src="/video/helpdeskxpert-cinematic.mp4" type="video/mp4" />
          <track
            kind="captions"
            src="/video/helpdeskxpert-cinematic.vtt"
            srcLang="en"
            label="English"
          />
        </video>
      ) : (
        <button
          type="button"
          onClick={play}
          aria-label="Play video: what we do and how we work, 1 minute"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/video/helpdeskxpert-cinematic.webp"
            alt="HelpDeskXpert video: customer messages from an online store, all answered"
            width={1600}
            height={900}
            loading="lazy"
          />
          <span className="intro-video-play">
            <Play aria-hidden="true" />
            Play video
            <small>1:05</small>
          </span>
        </button>
      )}
    </div>
  );
}
