"use client";

import { useState } from "react";
import { Play } from "lucide-react";

// The video file is only downloaded after the visitor presses play.
export default function IntroVideo() {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="intro-video">
      {playing ? (
        <video
          controls
          autoPlay
          playsInline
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
          onClick={() => setPlaying(true)}
          aria-label="Play video: what we do and how we work, 1 minute"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/video/helpdeskxpert-cinematic.webp"
            alt=""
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
