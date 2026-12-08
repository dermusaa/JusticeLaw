import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SELECTORS = [
  ".section .container > *",
  ".book-left > *",
  ".book-right",
  ".page .container > *",
].join(",");

let cleanupMotion = null;

export function initMotion() {
  if (typeof window === "undefined") return;

  cleanupMotion?.();

  const root = document.getElementById("root");

  if (!root) return;

  // Disable the previous CSS animation system.
  document.documentElement.classList.remove("js-motion");

  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

  const animations = new Map();

  let frame = 0;

  function clearAnimations() {
    animations.forEach((animation) => {
      animation.scrollTrigger?.kill();
      animation.revert();
    });

    animations.clear();
  }

  function scan() {
    frame = 0;

    animations.forEach((animation, element) => {
      if (!element.isConnected) {
        animation.scrollTrigger?.kill();
        animation.revert();
        animations.delete(element);
      }
    });

    if (preference.matches) {
      clearAnimations();
      return;
    }

    root.querySelectorAll(SELECTORS).forEach((element) => {
      if (animations.has(element)) return;

      if (element.closest(".hero, .dash-main, .sr, [role='dialog']")) {
        return;
      }

      if (element.matches("form, input, select, textarea, button, .sr")) {
        return;
      }

      const rect = element.getBoundingClientRect();

      // Keep content already on screen visible.
      if (rect.top < window.innerHeight) return;

      const animation = gsap.fromTo(
        element,
        {
          opacity: 0,
          y: 24,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: element,
            start: "top 92%",
            toggleActions: "play none none none",
            once: true,
          },
        },
      );

      animations.set(element, animation);
    });

    ScrollTrigger.refresh();
  }

  function scheduleScan() {
    if (frame) return;

    frame = requestAnimationFrame(scan);
  }

  const observer = new MutationObserver(scheduleScan);

  observer.observe(root, {
    childList: true,
    subtree: true,
  });

  preference.addEventListener("change", scheduleScan);

  scheduleScan();

  cleanupMotion = () => {
    observer.disconnect();

    preference.removeEventListener("change", scheduleScan);

    if (frame) cancelAnimationFrame(frame);

    clearAnimations();

    cleanupMotion = null;
  };

  return cleanupMotion;
}
