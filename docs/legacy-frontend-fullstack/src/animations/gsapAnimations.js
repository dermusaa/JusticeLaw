// Reusable animation recipes. Each takes a root element and must be called
// inside gsap.context(...) so React can clean up (see useGsapContext).
import { gsap } from "./gsapSetup.js";

export function heroReveal(root) {
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(root.querySelectorAll("[data-hero-line]"), { yPercent: 40, opacity: 0, duration: 1, stagger: 0.12 })
    .from(root.querySelectorAll("[data-hero-fade]"), { y: 20, opacity: 0, duration: 0.8, stagger: 0.1 }, "-=0.5");
  return tl;
}

export function revealOnScroll(root, selector = "[data-reveal]") {
  gsap.utils.toArray(root.querySelectorAll(selector)).forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%", once: true } });
  });
}

export function staggerCards(root, selector = "[data-card]") {
  gsap.from(root.querySelectorAll(selector), { y: 50, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out",
    scrollTrigger: { trigger: root, start: "top 80%", once: true } });
}
