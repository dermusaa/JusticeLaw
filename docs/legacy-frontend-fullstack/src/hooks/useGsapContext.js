// Runs animation code inside a gsap.context and reverts it on unmount.
// Skips animation entirely when the user prefers reduced motion.
import { useLayoutEffect, useRef } from "react";
import { gsap } from "../animations/gsapSetup.js";

export default function useGsapContext(setup, deps = []) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => setup(ref.current), ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
