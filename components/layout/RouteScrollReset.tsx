"use client";

import { useEffect } from "react";
import { useRouter } from "next/router";

function scrollToTopInstant() {
  const html = document.documentElement;
  const previousBehavior = html.style.scrollBehavior;

  html.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);

  requestAnimationFrame(() => {
    window.scrollTo(0, 0);
    html.style.scrollBehavior = previousBehavior;
  });
}

export function RouteScrollReset() {
  const router = useRouter();

  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    const handleRouteChange = () => scrollToTopInstant();

    // Only reset once the new page has rendered; doing it on start scrolls the
    // *old* page to its hero while the next page is still loading.
    router.events.on("routeChangeComplete", handleRouteChange);

    return () => {
        router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [router.events]);

  return null;
}
