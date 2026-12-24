"use client";
import { useEffect, useState } from "react";

/**
 * The part of the screen not covered by the phone keyboard. Phones shrink the "visual viewport"
 * when the keyboard opens, so a box sized to it keeps the message bar right on top of the keyboard.
 */
export function useVisualViewport() {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setBox({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  return box;
}
