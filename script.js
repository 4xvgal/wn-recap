// Copy button and media slots. No dependencies.

(() => {
  // --- Copy the full npub ---
  const status = document.getElementById("copy-status");

  function copyWithSelection(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy failed");
  }

  async function copyText(text) {
    // The Clipboard API can reject or never settle (no focus, no permission, file://),
    // so give it a second and then fall back to a selection copy.
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await Promise.race([
          navigator.clipboard.writeText(text),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1000)),
        ]);
        return;
      } catch {
        /* fall through */
      }
    }
    copyWithSelection(text);
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    const label = button.querySelector(".copy__label");
    const idle = button.dataset.label || label.textContent;
    const done = button.dataset.done || "Copied";
    let timer;

    button.addEventListener("click", async () => {
      try {
        await copyText(button.dataset.copy);
        button.classList.add("is-copied");
        label.textContent = done;
        if (status) status.textContent = button.dataset.okStatus || `${done}: npub copied to the clipboard`;
      } catch {
        label.textContent = button.dataset.fail || "Select and copy";
        if (status) status.textContent = button.dataset.failStatus || "Copy failed. Select the npub and copy it manually.";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.classList.remove("is-copied");
        label.textContent = idle;
        if (status) status.textContent = "";
      }, 2000);
    });
  });

  // --- Media slots: show a video or image once it has a source ---
  // Put the file path in the element's data-src (for example data-src="assets/video/ios-1575.mp4").
  document.querySelectorAll(".slot").forEach((slot) => {
    const media = slot.querySelector("video[data-src], img[data-src]");
    const src = media && (media.dataset.src || media.getAttribute("data-src"));
    if (!media || !src) return;
    media.src = src;
    media.hidden = false;
    slot.classList.add("is-filled");
  });

  // Videos play (muted, looping) while they are on screen and pause when they are not.
  // With "reduce motion" they stay paused and the controls are the way to play them.
  const videos = document.querySelectorAll(".slot video.is-ready, .slot.is-filled video");
  if (videos.length && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const player = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const v = entry.target;
        if (entry.isIntersecting) v.play().catch(() => {});
        else v.pause();
      });
    }, { threshold: 0.5 });
    videos.forEach((v) => player.observe(v));
  }

  // --- Reveal the closing lines one after another ---
  // The contact block (.reveal--follow) is not observed on its own: it appears together with the light band.
  const lines = document.querySelectorAll(".reveal:not(.reveal--follow)");
  const followers = document.querySelectorAll(".reveal--follow");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (el) => {
    el.classList.add("is-visible");
    if (el.classList.contains("closing__band")) followers.forEach((f) => f.classList.add("is-visible"));
  };
  if (!lines.length || reduce || !("IntersectionObserver" in window)) {
    lines.forEach(show);
    followers.forEach((f) => f.classList.add("is-visible"));
  } else {
    let order = 0;
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Also reveal lines already scrolled past the trigger line (fast jumps, anchors, reloads).
        if (!entry.isIntersecting && entry.boundingClientRect.top > (entry.rootBounds ? entry.rootBounds.bottom : 0)) return;
        const el = entry.target;
        seen.unobserve(el);
        setTimeout(() => show(el), order++ * 180);
        setTimeout(() => { order = Math.max(0, order - 1); }, 900);
      });
    // Trigger line at 60% of the viewport height: a line fades in when its top crosses it
    // (the bottom 40% of the viewport is outside the observed area).
    }, { rootMargin: "0px 0px -40% 0px", threshold: 0 });
    lines.forEach((el) => seen.observe(el));
  }
})();
