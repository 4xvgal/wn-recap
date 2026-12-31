// Version B: scroll-driven closing. Progress while the stage is pinned decides which lines appear.
// Lines never hide again, and once all three have been seen the extra scroll distance is removed.
(() => {
  const track = document.querySelector(".closing");
  const stage = track && track.querySelector(".closing__stage");
  const steps = track ? [...track.querySelectorAll(".step")] : [];
  if (!stage || !steps.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js-b");
  const at = [null, 0.3, 0.6, 0.6];         // progress while pinned: line 2 at 30%, the band and the contact block together at 60%; line 1 appears as the stage pins
  let ticking = false;
  function update() {
    ticking = false;
    const vh = window.innerHeight;
    // Pin so that the whole stage fits: near the top for tall screens, higher up when the stage is taller.
    stage.style.top = Math.min(vh * 0.14, vh - stage.offsetHeight - 24) + "px";
    const r = track.getBoundingClientRect();
    const pinTop = parseFloat(getComputedStyle(stage).top) || 0;
    const range = Math.max(1, r.height - stage.offsetHeight);          // pinned scroll distance
    const p = Math.min(1, Math.max(0, (pinTop - r.top) / range));
    steps.forEach((el, i) => {
      if (el.classList.contains("is-visible")) return;                 // never hide again
      if (i === 0 ? r.top <= vh * 0.3 : p >= at[i]) el.classList.add("is-visible");
    });
    if (!track.classList.contains("is-done") && steps.every((el) => el.classList.contains("is-visible"))) {
      // Remove the extra distance once the stage is released (p = 1), or while the whole track is below the screen.
      // The scroll position is corrected by the same amount, so nothing visible moves.
      if (p >= 1) {
        const y = window.scrollY, before = track.getBoundingClientRect().height;
        track.classList.add("is-done");
        window.scrollTo(0, y - (before - track.getBoundingClientRect().height));
      } else if (r.top >= vh) {
        track.classList.add("is-done");
      }
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
})();
