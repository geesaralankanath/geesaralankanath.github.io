(() => {
  "use strict";

  const ALLOWED_FILTERS = new Set(["all", "security", "code", "cloud", "practice"]);
  const SHORT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const COLOMBO_OFFSET_MS = 330 * 60 * 1000;

  function initLiveClock() {
    const liveTimeEl = document.getElementById("live-time");
    if (!liveTimeEl) return;

    const timeFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const dateFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const renderClock = () => {
      const now = new Date();
      try {
        const timeStr = timeFormatter.format(now);
        const dateStr = dateFormatter.format(now).toUpperCase();
        liveTimeEl.textContent = `${timeStr} // ${dateStr}`;
      } catch {
        const offsetDate = new Date(now.getTime() + COLOMBO_OFFSET_MS);
        const hh = String(offsetDate.getUTCHours()).padStart(2, "0");
        const mm = String(offsetDate.getUTCMinutes()).padStart(2, "0");
        const ss = String(offsetDate.getUTCSeconds()).padStart(2, "0");
        const dd = String(offsetDate.getUTCDate()).padStart(2, "0");
        const mmm = SHORT_MONTHS[offsetDate.getUTCMonth()];
        const yyyy = offsetDate.getUTCFullYear();
        liveTimeEl.textContent = `${hh}:${mm}:${ss} // ${dd} ${mmm} ${yyyy}`;
      }
    };

    renderClock();
    window.setInterval(renderClock, 1000);
  }

  function initCapabilityFilters() {
    const filterButtons = document.querySelectorAll(".filter-btn");
    const bentoCards = document.querySelectorAll(".bento-card[data-category]");
    if (!filterButtons.length || !bentoCards.length) return;

    bentoCards.forEach((card) => {
      card.dataset.originalWide = card.classList.contains("bento-card--wide") ? "true" : "false";
    });

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const rawFilter = button.getAttribute("data-filter") || "all";
        const selected = ALLOWED_FILTERS.has(rawFilter) ? rawFilter : "all";
        const isAll = selected === "all";

        filterButtons.forEach((btn) => {
          const active = btn === button;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        bentoCards.forEach((card) => {
          const category = card.getAttribute("data-category");
          const shouldShow = isAll || category === selected;

          if (shouldShow) {
            card.removeAttribute("hidden");
            card.classList.toggle("bento-card--full", !isAll);
            card.classList.toggle("bento-card--wide", isAll && card.dataset.originalWide === "true");
            card.classList.toggle("bento-card--narrow", isAll && card.dataset.originalWide !== "true");
          } else {
            card.setAttribute("hidden", "");
          }
        });
      });
    });
  }

  function initCopyEmail() {
    const copyEmailBtn = document.getElementById("copy-email");
    if (!copyEmailBtn) return;

    const defaultLabel = copyEmailBtn.textContent || "COPY ADDRESS";
    let resetTimerId = 0;

    copyEmailBtn.addEventListener("click", async () => {
      const email = (copyEmailBtn.getAttribute("data-email") || "").trim();
      if (!email) return;

      if (resetTimerId) {
        window.clearTimeout(resetTimerId);
      }

      try {
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
          throw new Error("Clipboard API unavailable");
        }
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = "COPIED";
      } catch {
        copyEmailBtn.textContent = "SELECT EMAIL";
      }

      resetTimerId = window.setTimeout(() => {
        copyEmailBtn.textContent = defaultLabel;
        resetTimerId = 0;
      }, 1800);
    });
  }

  function initCustomCursor() {
    const canUseCustomCursor = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    ).matches;
    if (!canUseCustomCursor) return;

    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.setAttribute("aria-hidden", "true");

    const frame = document.createElement("div");
    frame.className = "cursor-frame";
    frame.setAttribute("aria-hidden", "true");

    document.body.append(frame, dot);
    document.documentElement.classList.add("has-custom-cursor");

    let targetX = -100;
    let targetY = -100;
    let frameX = -100;
    let frameY = -100;
    let rafId = 0;
    let visible = false;

    const interactiveSelector = "a, button, [role='button']";

    const renderFrame = () => {
      const dx = targetX - frameX;
      const dy = targetY - frameY;

      frameX += dx * 0.22;
      frameY += dy * 0.22;

      frame.style.transform = `translate3d(${frameX}px, ${frameY}px, 0) translate(-50%, -50%)`;

      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        frameX = targetX;
        frameY = targetY;
        frame.style.transform = `translate3d(${frameX}px, ${frameY}px, 0) translate(-50%, -50%)`;
        rafId = 0;
      }
    };

    const setVisibility = (show) => {
      if (visible === show) return;
      visible = show;
      dot.classList.toggle("is-visible", show);
      frame.classList.toggle("is-visible", show);
    };

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;

      targetX = event.clientX;
      targetY = event.clientY;
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;

      if (!visible) {
        frameX = targetX;
        frameY = targetY;
        frame.style.transform = `translate3d(${frameX}px, ${frameY}px, 0) translate(-50%, -50%)`;
        setVisibility(true);
      }

      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    });

    document.addEventListener("mouseover", (event) => {
      const interactive = event.target instanceof Element && event.target.closest(interactiveSelector);
      frame.classList.toggle("is-hover", Boolean(interactive));
    });

    document.addEventListener("pointerdown", () => {
      dot.classList.add("is-pressed");
      frame.classList.add("is-pressed");
    });

    document.addEventListener("pointerup", () => {
      dot.classList.remove("is-pressed");
      frame.classList.remove("is-pressed");
    });

    document.addEventListener("mouseleave", () => {
      setVisibility(false);
    });

    window.addEventListener("blur", () => {
      setVisibility(false);
    });
  }

  initLiveClock();
  initCapabilityFilters();
  initCopyEmail();
  initCustomCursor();
})();
