// Fixed, standalone script. Keep its bytes identical in HTML and the local server allowlist.
export const motionScript = String.raw`
(() => {
  "use strict";
  const { dobliMotion, family, duration, gap, paused } =
    document.currentScript.dataset;
  const body = document.body;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const economy =
    navigator.connection?.saveData ||
    navigator.deviceMemory <= 2 ||
    navigator.hardwareConcurrency <= 2;
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  const ease = "cubic-bezier(.19,.78,.22,1)";
  const all = (q) => [...document.querySelectorAll(q)];
  const viewer = document.querySelector("dialog.viewer");
  const screen = viewer.querySelector(".screen");
  const previous = viewer.querySelector("[data-prev]");
  const next = viewer.querySelector("[data-next]");
  const exit = viewer.querySelector("[data-exit]");
  let observer,
    mode,
    gesture,
    hover,
    pointerFrame = 0,
    slideFrame = 0;
  const running = new Set();
  function play(el, frames, time, delay = 0) {
    if (!el || mode === "off" || !el.animate || document.hidden) return;
    const animation = el.animate(frames, {
      duration: time,
      delay,
      fill: "backwards",
      easing: ease,
    });
    running.add(animation);
    animation.oncancel = animation.onfinish = () => running.delete(animation);
    return animation;
  }
  function arrive(el, n) {
    const art = el.matches(
      ".spotlight,.workMedia,.gallery img,.grid article,.workZoom,.desk button,.hero aside,.sky,.strip,.splitView",
    );
    const heading = el.matches("h1,.wall strong");
    const amount = mode === "cinema" ? 1 : 0.45;
    const direction = n % 2 ? -1 : 1;
    const delay = Math.min(n, 3) * gap * amount;
    if (mode === "light")
      return play(el, [{ opacity: 0.7 }, { opacity: 1 }], 145);
    const end = { opacity: 1, transform: "none" };
    let start = {
      opacity: 0.24,
      transform: "translateY(" + (art ? 22 : 14) * amount + "px)",
    };
    if (mode === "cinema") {
      switch (family) {
        case "leaf":
          start.transform =
            "perspective(1100px) rotateY(" +
            direction * 7 +
            "deg) translateY(19px)";
          start.transformOrigin = "0% 50%";
          end.transformOrigin = "0% 50%";
          break;
        case "desk":
          start.transform =
            "translateY(16px) scale(.86) rotate(" + direction * 4 + "deg)";
          break;
        case "mosaic":
          start.transform =
            "translateY(17px) scale(.94) rotate(" + direction * 1.4 + "deg)";
          break;
        case "panel":
          start.transform = "translateY(6px)";
          break;
        case "depth":
          start.transform =
            "perspective(950px) translateZ(-72px) rotateX(6deg)";
          break;
        case "orbit":
          start.transform =
            "translateY(22px) rotate(" + direction * 3 + "deg) scale(.92)";
          break;
        case "frame":
          start.transform = "translateY(14px) scale(.965)";
          break;
        case "lift":
          start.transform = "translateY(26px) scale(.955)";
          break;
      }
      if (heading || ((family === "frame" || family === "line") && art)) {
        const sideways =
          family === "line" || family === "leaf" || family === "panel";
        start.clipPath = sideways
          ? "inset(0 80% 0 0 round 5px)"
          : "inset(0 0 72% 0 round 8px)";
        end.clipPath = "inset(0 0 0 0 round 0px)";
      }
    }
    // A tilted card or orbit should settle at the angle set by its own model.
    if(art){
      const base=getComputedStyle(el).transform;
      if(base!=="none"){
        start.transform+=" "+base;
        end.transform=base;
      }
    }
    play(el, [start, end], mode === "cinema" ? +duration : 310, delay);
  }
  function clearHover() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    if (hover) hover.style.rotate = "";
    hover = null;
  }
  function configure() {
    clearHover();
    cancelDrag();
    for (const a of running) a.cancel();
    running.clear();
    observer?.disconnect();
    mode = paused || media.matches ? "off" : economy ? "light" : dobliMotion;
    body.dataset.motion = mode;
    if (mode === "off" || !("IntersectionObserver" in window)) return;
    const candidates = all(
      "main h1,.wall strong,.desk button,main .spotlight,main .sky, main .hero .cta,main section>h2,main summary,main .workCopy,main .workMedia,main .gallery img,main .grid article,main #caminho article,main .strip,main .signature,main .tags,main .hero p",
    );
    observer = new IntersectionObserver(
      (entries) => {
        let n = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          // Content is visible before observation and whenever motion is interrupted.
          if (n < 10) arrive(entry.target, n++);
        }
      },
      { rootMargin: "0px 0px -4% 0px" },
    );
    candidates.forEach((el) => observer.observe(el));
  }
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        mode !== "cinema" ||
        !fine.matches ||
        e.pointerType === "touch" ||
        viewer.open
      )
        return;
      const el = e.target.closest(
        ".spotlight,.grid article,.workZoom,.hero .sky,.hero aside",
      );
      if (hover !== el) {
        clearHover();
        hover = el;
      }
      if (!el || pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        if (hover !== el) return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        el.style.rotate =
          -y + " " + x + " 0 " + Math.min(4, Math.hypot(x, y) * 7) + "deg";
      });
    },
    { passive: true },
  );
  document.addEventListener("pointerout", (e) => {
    if (hover && !hover.contains(e.relatedTarget)) clearHover();
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      const el = e.target.closest("button,a,summary");
      if (!el || mode === "off" || mode === "light") return;
      play(
        el,
        [
          { scale: "1" },
          { scale: ".96", offset: 0.28 },
          { scale: mode === "soft" ? "1" : "1.018", offset: 0.74 },
          { scale: "1" },
        ],
        260,
      );
    },
    { passive: true },
  );
  document.addEventListener("click", (e) => {
    const button = e.target.closest("[data-open],[data-panel],summary");
    if (!button || mode === "off") return;
    if (button.matches("summary")) {
      const box = button.parentElement;
      if (!box.open)
        requestAnimationFrame(() => {
          if (box.open) arrive(box.querySelector("p") || box, 0);
        });
    } else {
      const target = document.getElementById(
        button.dataset.open || button.dataset.panel,
      );
      if (target) arrive(target, 0);
    }
  });
  const offset = () => screen.firstElementChild;
  let direction = 0, released=null;
  function cancelDrag() {
    cancelAnimationFrame(slideFrame);
    slideFrame = 0;
    if (gesture) {
      const img = gesture.img;
      img.style.transform = "";
      img.style.opacity = "";
      if (screen.hasPointerCapture(gesture.id))
        screen.releasePointerCapture(gesture.id);
    }
    gesture = null;
  }
  function revert() {
    const img = gesture?.img;
    if (!img) return;
    const start = {
      transform: img.style.transform || "none",
      opacity: img.style.opacity || 1,
    };
    cancelDrag();
    if (mode === "cinema" || mode === "soft")
      play(img, [start, { transform: "none", opacity: 1 }], 180);
  }
  // Take over the viewer surface only. Page scrolling, comparison sliders and
  // native pinch zoom are left to the browser.
  if ("PointerEvent" in window) {
    screen.addEventListener("touchstart", (e) => e.stopImmediatePropagation(), {
      passive: true,
      capture: true,
    });
    screen.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || gesture || e.button !== 0 || !offset()) {
        cancelDrag();
        return;
      }
      gesture = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        img: offset(),
        width: screen.clientWidth,
      };
      screen.setPointerCapture(e.pointerId);
    });
    screen.addEventListener("pointermove", (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const g = gesture,
        dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 9)
        g.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? "x" : "y";
      if (!g.axis || mode === "off" || mode === "light") return;
      g.dx = dx;
      g.dy = dy;
      if (slideFrame) return;
      slideFrame = requestAnimationFrame(() => {
        slideFrame = 0;
        if (g !== gesture) return;
        const x = g.axis === "x" ? g.dx * (next.hidden ? 0.12 : 0.8) : 0;
        const y = g.axis === "y" ? Math.max(0, g.dy) * 0.68 : 0;
        const amount = Math.min(1, Math.hypot(x, y) / Math.max(g.width, 1));
        g.img.style.transform =
          "translate(" +
          x +
          "px," +
          y +
          "px) scale(" +
          (1 - amount * 0.09) +
          ")";
        g.img.style.opacity = String(1 - amount * 0.48);
      });
    });
    screen.addEventListener("pointerup", (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const dx = e.clientX - gesture.x,
        dy = e.clientY - gesture.y;
      if (
        !next.hidden &&
        Math.abs(dx) > Math.max(44, Math.min(96, gesture.width * 0.16)) &&
        Math.abs(dx) > Math.abs(dy) * 1.3
      ) {
        released={transform:gesture.img.style.transform,opacity:gesture.img.style.opacity};
        cancelDrag();
        (dx < 0 ? next : previous).click();
      } else if (dy > 86 && dy > Math.abs(dx) * 1.4) {
        cancelDrag();
        exit.click();
      } else revert();
    });
    screen.addEventListener("pointercancel", cancelDrag);
    screen.addEventListener("lostpointercapture", (e) => {
      if (e.pointerId === gesture?.id) revert();
    });
  }
  viewer.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("[data-next]")) direction = 1;
      if (e.target.closest("[data-prev]")) direction = -1;
    },
    true,
  );
  viewer.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        direction = e.key === "ArrowRight" ? 1 : -1;
    },
    true,
  );
  viewer.addEventListener("close", () => {
    cancelDrag();
    direction = 0;
    released=null;
    viewer.querySelector(".photoTrail")?.remove();
  });
  new MutationObserver((records) => {
    cancelDrag();
    const img = offset();
    if (!img || !viewer.open) return;
    const [i, total] = viewer
      .querySelector("output")
      .textContent.split("/")
      .map(Number);
    screen.style.setProperty("--seen", total ? String(i / total) : "0");
    if (mode === "cinema" || mode === "soft") {
      const last = records[0].removedNodes[0];
      const x = direction * (mode === "soft" ? 14 : 40);
      if (last && x) {
        last.setAttribute("aria-hidden", "true");
        // Use a temporary sibling outside the observed screen.
        viewer.querySelector(".photoTrail")?.remove();
        const layer = document.createElement("div");
        layer.className = "photoTrail";
        layer.style.cssText =
          "position:absolute;pointer-events:none;overflow:hidden;inset:0";
        const ghost = last;
        ghost.style.cssText =
          "position:absolute;object-fit:contain;left:" +
          screen.offsetLeft +
          "px;top:" +
          screen.offsetTop +
          "px;width:" +
          screen.clientWidth +
          "px;height:" +
          screen.clientHeight +
          "px";
        layer.append(ghost);
        viewer.append(layer);
        const a = play(
          ghost,
          [
            { opacity: released?.opacity||0.65, transform: released?.transform||"none" },
            { opacity: 0, transform: "translateX(" + (released?.transform?-Math.sign(x)*screen.clientWidth:-x) + "px) scale(.96)" },
          ],
          180,
        );
        if (a)
          a.onfinish = a.oncancel = () => {
            running.delete(a);
            layer.remove();
          };
        else layer.remove();
      }
      play(
        img,
        [
          { opacity: 0.2, transform: "translateX(" + x + "px) scale(.96)" },
          { opacity: 1, transform: "none" },
        ],
        mode === "soft" ? 200 : 320,
      );
    }
    direction = 0;
    released=null;
  }).observe(screen, { childList: true });
  function resetInput() {
    clearHover();
    cancelDrag();
  }
  window.addEventListener("blur", resetInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetInput();
  });
  media.addEventListener?.("change", configure);
  configure();
})();
`;
