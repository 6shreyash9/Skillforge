import gsap from "gsap";

// Animate small visual landmarks. Inputs, document previews and card hit areas
// retain their layout and remain interactive for the entire reveal.
const markers = ".learn-mark, .learn-skill > svg, .learn-art-ring, .learn-node > i";
const headings = ".panel > h2, .sf-pane > .sf-panemeta, .sf-report h3, .learn-kicker, .sf-rkicker, .pageIntro .eyebrow";
const selector = markers + ", " + headings;

export function workspaceReveals(main: HTMLElement) {
  const active = new Map<Element, gsap.core.Tween>();
  const seen = new WeakSet<Element>();
  function register(el: Element) {
    if (seen.has(el)) return;
    seen.add(el);
    const marker = el.matches(markers);
    const tween = gsap.fromTo(el,
      marker ? { scale: 0.86, opacity: 0.55 } : { y: 6, opacity: 0.65 },
      {
        ...(marker ? { scale: 1 } : { y: 0 }), opacity: 1,
        ease: "power2.out", duration: marker ? 0.36 : 0.3,
        immediateRender: false, clearProps: "transform,opacity",
        scrollTrigger: { trigger: el, start: "top 95%", once: true },
        onComplete: () => { active.delete(el); },
      },
    );
    active.set(el, tween);
  }
  main.querySelectorAll(selector).forEach(register);
  // Filters, pagination and local analysis can add results after route entry.
  const observer = new MutationObserver((changes) => {
    let removed = false;
    for (const change of changes) {
      for (const node of change.removedNodes) if (node instanceof Element) removed = true;
      for (const node of change.addedNodes) {
        if (!(node instanceof Element) || !main.contains(node)) continue;
        if (node.matches(selector)) register(node);
        node.querySelectorAll(selector).forEach(register);
      }
    }
    if (removed) for (const [el, tween] of active) {
      if (main.contains(el)) continue;
      tween.revert();
      active.delete(el);
      seen.delete(el);
    }
  });
  observer.observe(main, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    for (const tween of active.values()) tween.revert();
    active.clear();
  };
}
