"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import EntranceCanvas from "../Entrance/EntranceCanvas";

const SKIP_ANIMATION_KEY = "n4.skipOpeningAnimation";
const RETURN_HOME_KEY = "n4.returnHome";
const SKIP_ANIMATION_EVENT = "n4:skip-opening-animation";
let sessionSkipAnimation = false;
let homeMountedInDocument = false;

function subscribeToSkipAnimation(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(SKIP_ANIMATION_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(SKIP_ANIMATION_EVENT, notify);
  };
}

function readSkipAnimation() {
  try {
    return window.localStorage.getItem(SKIP_ANIMATION_KEY) === "true";
  } catch {
    return sessionSkipAnimation;
  }
}

function readServerSkipAnimation(): null {
  return null;
}

const links = [
  { label: "博客", href: "/blog" },
  { label: "日常", href: "/moments" },
  { label: "介绍", href: "/about" },
  { label: "留言板", href: "/commentboard" },
  { label: "建设历史", href: "/gitversions" },
];

function isReturningHome() {
  const navigation = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  const initialPath = navigation ? new URL(navigation.name).pathname : window.location.pathname;
  let clickedHomeLink = false;
  try {
    clickedHomeLink = window.sessionStorage.getItem(RETURN_HOME_KEY) === "true";
  } catch {
    // Navigation still works if session storage is unavailable.
  }
  return clickedHomeLink || homeMountedInDocument || initialPath !== window.location.pathname;
}

function HeroContent({ skipAnimation }: { skipAnimation: boolean }) {
  const [homeReady, setHomeReady] = useState(false);
  const [{ skipOpeningThisVisit, returningHome }] = useState(() => {
    const returning = isReturningHome();
    return { skipOpeningThisVisit: skipAnimation || returning, returningHome: returning };
  });
  const revealHome = useCallback(() => setHomeReady(true), []);
  const showHome = homeReady || skipOpeningThisVisit === true;

  useEffect(() => {
    homeMountedInDocument = true;
    try {
      window.sessionStorage.removeItem(RETURN_HOME_KEY);
    } catch {
      // Private browsing may block session storage.
    }

    try {
      const savedPreference = window.localStorage.getItem(SKIP_ANIMATION_KEY);
      if (!returningHome || savedPreference === null) {
        window.localStorage.setItem(SKIP_ANIMATION_KEY, "true");
        sessionSkipAnimation = true;
        window.dispatchEvent(new Event(SKIP_ANIMATION_EVENT));
      }
    } catch {
      if (!returningHome) {
        sessionSkipAnimation = true;
        window.dispatchEvent(new Event(SKIP_ANIMATION_EVENT));
      }
    }
  }, [returningHome]);

  const toggleSkipAnimation = () => {
    const next = !skipAnimation;
    sessionSkipAnimation = next;
    try {
      window.localStorage.setItem(SKIP_ANIMATION_KEY, String(next));
    } catch {
      // Private browsing may block persistent storage.
    }
    window.dispatchEvent(new Event(SKIP_ANIMATION_EVENT));
  };

  return (
    <>
      <EntranceCanvas onHomeReady={revealHome} skipAnimation={skipOpeningThisVisit} />
      <button
        type="button"
        className={`weave-skip-switch${showHome ? " weave-skip-switch-visible" : ""}`}
        role="switch"
        aria-checked={skipAnimation === true}
        aria-label="下次进入时跳过开场动画"
        data-hint={skipAnimation ? "下次播放动画" : "下次跳过动画"}
        disabled={!showHome}
        aria-hidden={!showHome}
        tabIndex={showHome ? 0 : -1}
        onClick={toggleSkipAnimation}
      >
        {skipAnimation ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m7 4 12 8-12 8V4Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m4 5 10 7-10 7V5Z" />
            <path d="M18 5v14" />
          </svg>
        )}
      </button>
      <nav
        className={`weave-home-links${showHome ? " weave-home-links-visible" : ""}`}
        aria-label="首页导航"
        aria-hidden={!showHome}
      >
        {links.map(({ label, href }) => (
          <Link href={href} key={href} tabIndex={showHome ? 0 : -1}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export default function Hero() {
  const skipAnimation = useSyncExternalStore(
    subscribeToSkipAnimation,
    readSkipAnimation,
    readServerSkipAnimation,
  );

  return (
    <section className="weave-home" aria-label="N4gasaki 首页">
      <h1 className="sr-only">N4gasaki</h1>
      {skipAnimation !== null && <HeroContent skipAnimation={skipAnimation} />}
    </section>
  );
}
