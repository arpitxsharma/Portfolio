// ==========================================================================
// Arpit Sharma — Portfolio Scripts
// ==========================================================================

if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  const polyfillScript = document.createElement("script");
  polyfillScript.type = "module";
  polyfillScript.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
  document.head.appendChild(polyfillScript);
}

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

// --------------------------------------------------------------------------
// 1. Color-Scheme Toggle
// --------------------------------------------------------------------------
const themeMeta = document.querySelector('meta[name="color-scheme"]');
const themeToggle = document.getElementById("theme-toggle");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function getStoredScheme() {
  try {
    const value = localStorage.getItem("color-scheme");
    return value === "light" || value === "dark" ? value : null;
  } catch (_) {
    return null;
  }
}

function getSystemScheme() {
  return darkQuery.matches ? "dark" : "light";
}

function getRenderedScheme() {
  return getStoredScheme() ?? getSystemScheme();
}

function syncThemeUI() {
  const stored = getStoredScheme();
  themeMeta.content = stored ?? "light dark";
  const nextLabel = getRenderedScheme() === "dark" ? "Switch to light theme" : "Switch to dark theme";
  themeToggle.setAttribute("aria-label", nextLabel);
}

themeToggle.addEventListener("click", () => {
  const target = getRenderedScheme() === "dark" ? "light" : "dark";
  const system = getSystemScheme();

  try {
    if (target === system) {
      localStorage.removeItem("color-scheme");
    } else {
      localStorage.setItem("color-scheme", target);
    }
  } catch (_) {
    themeMeta.content = target === system ? "light dark" : target;
    themeToggle.setAttribute("aria-label", target === "dark" ? "Switch to light theme" : "Switch to dark theme");
    return;
  }

  syncThemeUI();
});

darkQuery.addEventListener("change", () => {
  if (!getStoredScheme()) syncThemeUI();
});

window.addEventListener("storage", (event) => {
  if (event.key === "color-scheme") syncThemeUI();
});

syncThemeUI();

// --------------------------------------------------------------------------
// 2. Responsive Navbar (Inline Pill when wide, Native Popover when narrow)
// --------------------------------------------------------------------------
const siteHeader = document.getElementById("site-header");
const headerInner = document.getElementById("header-inner");
const menuButton = document.getElementById("menu-button");
const siteMenu = document.getElementById("site-menu");

let lastMeasuredWidth = 0;

function updateNavLayout(forceMeasure = false) {
  const currentWidth = siteHeader.clientWidth;
  const isCurrentlyWide = siteHeader.classList.contains("is-wide");

  if (!forceMeasure && !isCurrentlyWide && currentWidth <= lastMeasuredWidth) {
    return;
  }
  lastMeasuredWidth = currentWidth;

  let wasPopoverOpen = false;
  try {
    wasPopoverOpen = !isCurrentlyWide && siteMenu.matches(":popover-open");
  } catch (_) {
    wasPopoverOpen = false;
  }

  siteHeader.classList.add("is-measuring", "is-wide");
  siteMenu.removeAttribute("popover");

  const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

  if (fitsInline) {
    siteHeader.classList.add("is-wide");
    siteMenu.removeAttribute("popover");
    menuButton.setAttribute("aria-expanded", "false");
  } else {
    siteHeader.classList.remove("is-wide");
    siteMenu.setAttribute("popover", "auto");
    if (wasPopoverOpen && typeof siteMenu.showPopover === "function") {
      try {
        siteMenu.showPopover();
      } catch (_) {
        /* Ignore */
      }
    }
  }

  requestAnimationFrame(() => {
    siteHeader.classList.remove("is-measuring");
  });
}

siteMenu.addEventListener("toggle", (event) => {
  menuButton.setAttribute("aria-expanded", String(event.newState === "open"));
});

siteMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    if (!siteHeader.classList.contains("is-wide") && typeof siteMenu.hidePopover === "function") {
      try {
        siteMenu.hidePopover();
      } catch (_) {
        /* Ignore */
      }
    }
  });
});

if ("ResizeObserver" in window) {
  const navObserver = new ResizeObserver(() => updateNavLayout(false));
  navObserver.observe(siteHeader);
  navObserver.observe(siteMenu);
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => updateNavLayout(true)).catch(() => {});
}

updateNavLayout(true);

// --------------------------------------------------------------------------
// 3. Active Section Indicator
// --------------------------------------------------------------------------
const navLinks = Array.from(siteMenu.querySelectorAll('a[href^="#"]'));
const trackedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function setActiveLink(id) {
  navLinks.forEach((link) => {
    if (link.getAttribute("href") === id) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

let navSyncScheduled = false;

function updateActiveNavFromScroll() {
  navSyncScheduled = false;
  if (window.scrollY < 100) {
    setActiveLink("#home");
    return;
  }

  const probeY = window.innerHeight * 0.35;
  let activeSection = trackedSections[0];
  for (const section of trackedSections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= probeY && rect.bottom > probeY) {
      activeSection = section;
      break;
    }
    if (rect.top <= probeY) {
      activeSection = section;
    }
  }

  if (activeSection) {
    setActiveLink(`#${activeSection.id}`);
  }
}

if (trackedSections.length > 0) {
  updateActiveNavFromScroll();
  window.addEventListener(
    "scroll",
    () => {
      if (!navSyncScheduled) {
        navSyncScheduled = true;
        requestAnimationFrame(updateActiveNavFromScroll);
      }
    },
    { passive: true }
  );
}

// --------------------------------------------------------------------------
// 4. Live Hero Typing Role Animation
// --------------------------------------------------------------------------
const typedEl = document.getElementById("typed-role");
const roles = [
  "Full-Stack & AI/ML Developer",
  "Problem Solver"
];

if (typedEl && !reducedMotionQuery.matches) {
  let roleIndex = 0;
  let charIndex = roles[0].length;
  let deleting = false;

  const stepTyping = () => {
    const current = roles[roleIndex];

    if (!deleting) {
      if (charIndex < current.length) {
        charIndex += 1;
        typedEl.textContent = current.slice(0, charIndex);
        setTimeout(stepTyping, 48);
      } else {
        deleting = true;
        setTimeout(stepTyping, 1700);
      }
    } else if (charIndex > 0) {
      charIndex -= 1;
      typedEl.textContent = current.slice(0, charIndex);
      setTimeout(stepTyping, 28);
    } else {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      setTimeout(stepTyping, 280);
    }
  };

  setTimeout(stepTyping, 1600);
}

// --------------------------------------------------------------------------
// 5. Interactive Hero Node-Mesh Canvas
// --------------------------------------------------------------------------
const meshCanvas = document.getElementById("hero-mesh");

if (meshCanvas && meshCanvas.getContext) {
  const ctx = meshCanvas.getContext("2d");
  const heroSection = meshCanvas.closest(".hero");
  const pointer = { x: -9999, y: -9999, active: false };
  let nodes = [];
  let animFrameId = null;

  function resizeMesh() {
    const rect = heroSection.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    meshCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    meshCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(36, Math.max(16, Math.floor(rect.width / 38)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * rect.width,
      y: Math.random() * rect.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.6 + 1.4
    }));
  }

  function drawMesh() {
    const rect = heroSection.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const isDark = getRenderedScheme() === "dark";
    const dotColor = isDark ? "rgba(232, 168, 73, 0.45)" : "rgba(180, 83, 9, 0.3)";
    const lineRgb = isDark ? "123, 188, 230" : "29, 95, 138";

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      if (!reducedMotionQuery.matches) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j += 1) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          const alpha = (1 - dist / 140) * (isDark ? 0.22 : 0.14);
          ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const pdx = n.x - pointer.x;
        const pdy = n.y - pointer.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < 170) {
          const alpha = (1 - pdist / 170) * (isDark ? 0.42 : 0.26);
          ctx.strokeStyle = isDark
            ? `rgba(232, 168, 73, ${alpha.toFixed(3)})`
            : `rgba(180, 83, 9, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
    }

    if (!reducedMotionQuery.matches) {
      animFrameId = requestAnimationFrame(drawMesh);
    }
  }

  heroSection.addEventListener("pointermove", (event) => {
    const rect = heroSection.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
  });

  heroSection.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  window.addEventListener("resize", () => {
    resizeMesh();
    if (reducedMotionQuery.matches) drawMesh();
  });

  resizeMesh();
  drawMesh();
}

// --------------------------------------------------------------------------
// 6. Animated Stat Counters
// --------------------------------------------------------------------------
const counters = Array.from(document.querySelectorAll(".count-num"));

if (counters.length > 0 && !reducedMotionQuery.matches && "IntersectionObserver" in window) {
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.target || 0);
        const duration = 900;
        let start = null;

        const tick = (now) => {
          if (start === null) start = now;
          const progress = Math.min(1, Math.max(0, (now - start) / duration));
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = String(Math.round(target * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };

        requestAnimationFrame(tick);
        countObserver.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((c) => countObserver.observe(c));
}

// --------------------------------------------------------------------------
// 7. Two-Row Opposite-Direction Toolbox Marquee with Pause / Play Control
// --------------------------------------------------------------------------
const marqueeTracks = Array.from(document.querySelectorAll("[data-marquee]"));
const marqueeToggle = document.getElementById("marquee-toggle");

if (marqueeTracks.length > 0 && marqueeToggle) {
  if (reducedMotionQuery.matches) {
    marqueeToggle.hidden = true;
  } else {
    marqueeTracks.forEach((track) => {
      const items = Array.from(track.children).map((node) => {
        const clone = node.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        return clone;
      });
      items.forEach((clone) => track.appendChild(clone));
      track.classList.add("is-animated");
    });

    marqueeToggle.addEventListener("click", () => {
      const paused = marqueeTracks[0].classList.toggle("is-paused");
      marqueeTracks.slice(1).forEach((track) => {
        track.classList.toggle("is-paused", paused);
      });
      marqueeToggle.textContent = paused ? "Play" : "Pause";
    });
  }
}

// --------------------------------------------------------------------------
// 8. Scroll Entry Fallback for Project Cards (browsers without CSS view())
// --------------------------------------------------------------------------
const projectCards = Array.from(document.querySelectorAll(".project-card"));

if (
  projectCards.length > 0 &&
  !CSS.supports("(animation-timeline: view()) and (animation-range: entry)") &&
  !reducedMotionQuery.matches &&
  "IntersectionObserver" in window
) {
  const projectScrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const ratio = Math.min(1, entry.intersectionRatio / 0.45);
        entry.target.style.transform = `translateY(${(1 - ratio) * 44}px) scale(${0.94 + ratio * 0.06})`;
        const main = entry.target.querySelector(".project-main");
        if (main) {
          main.style.opacity = String(0.2 + ratio * 0.8);
        }
      });
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }
  );

  projectCards.forEach((card) => projectScrollObserver.observe(card));
}

// --------------------------------------------------------------------------
// 9. Infosys Certificate Modal (<dialog> with closedby fallback)
// --------------------------------------------------------------------------
const certOpenBtn = document.getElementById("cert-open-btn");
const certDialog = document.getElementById("cert-dialog");

if (certOpenBtn && certDialog) {
  certOpenBtn.addEventListener("click", () => {
    certDialog.showModal();
  });

  certDialog.addEventListener("close", () => {
    certDialog.returnValue = "";
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (event) => {
      const rect = certDialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    certDialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutsideDialog(event);
    });
    certDialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutsideDialog(event)) {
        certDialog.close();
      }
      pressedOutside = false;
    });
  }
}

// --------------------------------------------------------------------------
// 10. Footer Year
// --------------------------------------------------------------------------
const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}
