(() => {
  "use strict";

  const html = document.documentElement;
  const body = document.body;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const motionStorageKey = "apostrophe-motion";
  const storedMotion = (() => {
    try {
      return window.localStorage.getItem(motionStorageKey);
    } catch (error) {
      return null;
    }
  })();
  let motionEnabled = storedMotion !== "off";
  let reducedMotion = !motionEnabled;

  const motionToggle = document.getElementById("motion-toggle");

  const syncMotionToggle = () => {
    if (!motionToggle) return;
    motionToggle.setAttribute("aria-pressed", String(motionEnabled));
  };

  const setMotion = (enabled, persist = true) => {
    motionEnabled = enabled;
    reducedMotion = !enabled;
    html.classList.toggle("motion-off", !enabled);
    syncMotionToggle();

    if (!persist) return;

    try {
      window.localStorage.setItem(motionStorageKey, enabled ? "on" : "off");
    } catch (error) {}
  };

  setMotion(motionEnabled, false);

  if (motionToggle) {
    motionToggle.addEventListener("click", () => setMotion(!motionEnabled));
  }

  /* -------------------------------------------------------
     Intro loader
     ------------------------------------------------------- */

  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  let introFinished = false;

  const finishIntro = () => {
    if (introFinished) return;
    introFinished = true;
    body.classList.remove("is-loading");
    body.classList.add("is-loaded");

    if (loader) {
      loader.classList.add("is-done");
      loader.setAttribute("aria-hidden", "true");
      window.setTimeout(() => loader.remove(), 1150);
    }

    window.setTimeout(alignHashTarget, 80);
  };

  const alignHashTarget = () => {
    if (!window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
  };

  if (loader && !reducedMotion) {
    body.classList.add("is-loading");

    const startedAt = performance.now();

    const updateLoader = (now) => {
      const progress = Math.min((now - startedAt) / 1050, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      if (loaderBar) loaderBar.style.transform = `scaleX(${eased})`;
      if (loaderPercent) loaderPercent.textContent = String(Math.round(eased * 100)).padStart(2, "0");
      if (progress < 1 && !introFinished) requestAnimationFrame(updateLoader);
    };

    requestAnimationFrame(updateLoader);

    const scheduleIntro = () => {
      const elapsed = performance.now() - startedAt;
      const delay = Math.max(0, 1180 - elapsed);
      window.setTimeout(finishIntro, delay);
    };

    if (document.readyState === "complete") {
      scheduleIntro();
    } else {
      window.addEventListener("load", scheduleIntro, { once: true });
    }

    window.setTimeout(finishIntro, 3600);
  } else {
    if (loader) loader.remove();
    body.classList.add("is-loaded");
    window.setTimeout(alignHashTarget, 20);
  }

  /* -------------------------------------------------------
     Reveal observer
     ------------------------------------------------------- */

  const revealItems = [...document.querySelectorAll("[data-reveal], .split-lines")];

  if (revealItems.length) {
    if ("IntersectionObserver" in window && !reducedMotion) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
      );

      revealItems.forEach((item) => revealObserver.observe(item));
    } else {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    }
  }

  /* -------------------------------------------------------
     Animated figures
     ------------------------------------------------------- */

  const counters = [...document.querySelectorAll(".count[data-count]")];

  if (counters.length && !reducedMotion && "IntersectionObserver" in window) {
    const animateCounter = (el) => {
      const target = Number(el.dataset.count);
      const pad = Number(el.dataset.pad || 0);
      const duration = 1600;
      const started = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - started) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = String(Math.round(target * eased));
        el.textContent = pad ? value.padStart(pad, "0") : value;
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = pad ? String(target).padStart(pad, "0") : String(target);
        }
      };

      requestAnimationFrame(tick);
    };

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.65 }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  /* -------------------------------------------------------
     Parallax and scroll state
     ------------------------------------------------------- */

  const floatingNav = document.getElementById("floating-nav");
  const sectionIds = ["story", "residences", "insights", "contact"];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  const navLinks = [...document.querySelectorAll("[data-nav]")];
  const parallaxImages = [...document.querySelectorAll(".parallax")];
  const parallaxState = new Map();
  let parallaxFrame = null;
  let scrollTicking = false;

  const setActiveNav = () => {
    if (!sections.length || !navLinks.length) return;

    let activeId = "";
    const threshold = window.innerHeight * 0.46;

    sections.forEach((section) => {
      if (window.scrollY >= section.offsetTop - threshold) activeId = section.id;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10) {
      activeId = "contact";
    }

    navLinks.forEach((link) => {
      const isActive = link.dataset.nav === activeId;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const updateParallaxTargets = () => {
    const viewportHeight = window.innerHeight;

    parallaxImages.forEach((image) => {
      const frame = image.closest(".image-reveal") || image.parentElement;
      if (!frame) return;

      const rect = frame.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > viewportHeight + 120) return;

      const progress = (viewportHeight - rect.top) / (viewportHeight + rect.height);
      const distance = Number(image.dataset.speed || 0.45) * 80;
      const target = (progress - 0.5) * 2 * distance;
      const state = parallaxState.get(image) || { current: target, target };

      state.target = target;
      parallaxState.set(image, state);
    });
  };

  const animateParallax = () => {
    let moving = false;

    parallaxImages.forEach((image) => {
      const state = parallaxState.get(image);
      if (!state) return;

      state.current += (state.target - state.current) * 0.16;

      if (Math.abs(state.target - state.current) > 0.15) moving = true;

      image.style.transform = `translate3d(0, ${state.current.toFixed(2)}px, 0) scale(1.035)`;
    });

    parallaxFrame = moving ? requestAnimationFrame(animateParallax) : null;
  };

  const updateParallax = () => {
    updateParallaxTargets();

    if (!parallaxFrame) {
      parallaxFrame = requestAnimationFrame(animateParallax);
    }
  };

  const updateScrollState = () => {
    scrollTicking = false;

    if (floatingNav) {
      floatingNav.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.68);
    }

    setActiveNav();

    if (!reducedMotion) updateParallax();
  };

  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(updateScrollState);
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  requestScrollUpdate();

  /* -------------------------------------------------------
     Mobile menu
     ------------------------------------------------------- */

  const mobileMenu = document.getElementById("mobile-menu");
  const menuToggles = [...document.querySelectorAll(".js-menu-toggle")];
  const menuClose = mobileMenu ? mobileMenu.querySelector(".menu-close") : null;
  const menuLinks = mobileMenu ? [...mobileMenu.querySelectorAll('a[href^="#"]')] : [];
  let menuOpen = false;
  let menuTrigger = null;

  const getMenuFocusable = () =>
    mobileMenu
      ? [...mobileMenu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
          (el) => el.offsetParent !== null
        )
      : [];

  const syncMenuButtons = (open) => {
    menuToggles.forEach((button) => button.setAttribute("aria-expanded", String(open)));
  };

  const openMenu = (trigger) => {
    if (!mobileMenu || menuOpen) return;
    menuOpen = true;
    menuTrigger = trigger || null;
    mobileMenu.classList.add("is-open");
    mobileMenu.removeAttribute("inert");
    mobileMenu.setAttribute("aria-hidden", "false");
    body.classList.add("menu-open");
    syncMenuButtons(true);
    requestAnimationFrame(() => {
      if (menuClose) menuClose.focus({ preventScroll: true });
    });
  };

  const closeMenu = (restoreFocus = true) => {
    if (!mobileMenu || !menuOpen) return;
    menuOpen = false;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    mobileMenu.setAttribute("inert", "");
    body.classList.remove("menu-open");
    syncMenuButtons(false);

    if (restoreFocus && menuTrigger && typeof menuTrigger.focus === "function") {
      menuTrigger.focus({ preventScroll: true });
    }
    menuTrigger = null;
  };

  menuToggles.forEach((button) => {
    button.addEventListener("click", () => openMenu(button));
  });

  if (menuClose) {
    menuClose.addEventListener("click", () => closeMenu(true));
  }

  menuLinks.forEach((link) => {
    link.addEventListener("click", () => closeMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (!menuOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = getMenuFocusable();
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && (document.activeElement === first || !mobileMenu.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1280 && menuOpen) closeMenu(false);
  });

  /* -------------------------------------------------------
     Magnetic calls to action
     ------------------------------------------------------- */

  if (finePointer && !reducedMotion) {
    document.querySelectorAll("[data-magnetic]").forEach((element) => {
      element.style.willChange = "transform";

      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        element.style.transform = `translate3d(${(x * 0.14).toFixed(2)}px, ${(y * 0.16).toFixed(2)}px, 0)`;
      });

      element.addEventListener("pointerleave", () => {
        element.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  /* -------------------------------------------------------
     Residence dialog
     ------------------------------------------------------- */

  const residences = {
    helix: {
      index: "01",
      kicker: "Hillside residence",
      title: "The Helix Residence",
      location: "Estoril, Lisbon",
      description:
        "A sculptural hillside home arranged around a central garden. Deep terraces, an organic plan and a private pool bring the landscape into every room.",
      area: "620 m²",
      beds: "5",
      outlook: "Sea & garden",
      completion: "2026",
      price: "€4.8M",
      image: "assets/img/residence-helix.jpg",
      alt: "The Helix Residence, a dark timber home set among mature trees"
    },
    blocks: {
      index: "02",
      kicker: "City residence",
      title: "Minimalist Blocks",
      location: "Porto, Portugal",
      description:
        "A precise composition of white volumes above the Douro. Floor-to-ceiling glass frames the city, while a planted roof garden keeps the home entirely private.",
      area: "480 m²",
      beds: "4",
      outlook: "River & city",
      completion: "2026",
      price: "€3.2M",
      image: "assets/img/residence-blocks.jpg",
      alt: "Minimalist Blocks, a white angular building against a clear sky"
    },
    eco: {
      index: "03",
      kicker: "Penthouse collection",
      title: "Eco-Luxury Penthouses",
      location: "Comporta, Portugal",
      description:
        "Warm timber, dune grasses and a long horizon. These four penthouses pair natural materials with invisible climate, light and security systems.",
      area: "540 m²",
      beds: "4",
      outlook: "Dunes & Atlantic",
      completion: "2027",
      price: "€5.6M",
      image: "assets/img/residence-eco.jpg",
      alt: "Eco-Luxury Penthouses, a timber clad residence lit warmly at dusk"
    }
  };

  const dialog = document.getElementById("residence-dialog");

  if (dialog) {
    const dialogImage = document.getElementById("dialog-image");
    const dialogIndex = document.getElementById("dialog-index");
    const dialogKicker = document.getElementById("dialog-kicker");
    const dialogTitle = document.getElementById("dialog-title");
    const dialogLocation = document.getElementById("dialog-location");
    const dialogDescription = document.getElementById("dialog-description");
    const dialogArea = document.getElementById("dialog-area");
    const dialogBeds = document.getElementById("dialog-beds");
    const dialogOutlook = document.getElementById("dialog-outlook");
    const dialogCompletion = document.getElementById("dialog-completion");
    const dialogPrice = document.getElementById("dialog-price");
    const dialogCta = dialog.querySelector(".dialog__foot .pill-button");
    const closeButton = dialog.querySelector(".dialog__close");
    let dialogTrigger = null;
    let dialogClosing = false;

    const openResidence = (key) => {
      const residence = residences[key];
      if (!residence) return;

      dialogImage.src = residence.image;
      dialogImage.alt = residence.alt;
      dialogIndex.textContent = residence.index;
      dialogKicker.textContent = residence.kicker;
      dialogTitle.textContent = residence.title;
      dialogLocation.textContent = residence.location;
      dialogDescription.textContent = residence.description;
      dialogArea.textContent = residence.area;
      dialogBeds.textContent = residence.beds;
      dialogOutlook.textContent = residence.outlook;
      dialogCompletion.textContent = residence.completion;
      dialogPrice.textContent = residence.price;

      if (dialogCta) {
        dialogCta.href = `mailto:hello@apostrophe.international?subject=${encodeURIComponent(
          `Private viewing — ${residence.title}`
        )}`;
      }

      dialogClosing = false;
      dialog.classList.remove("is-closing");
      body.classList.add("dialog-open");

      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }

      requestAnimationFrame(() => {
        if (closeButton) closeButton.focus({ preventScroll: true });
      });
    };

    const restoreDialogState = () => {
      dialog.classList.remove("is-closing");
      dialogClosing = false;
      body.classList.remove("dialog-open");

      if (dialogTrigger && typeof dialogTrigger.focus === "function") {
        dialogTrigger.focus({ preventScroll: true });
      }

      dialogTrigger = null;
    };

    const finishClose = () => {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }

      restoreDialogState();
    };

    const closeResidence = () => {
      if (!dialog.open || dialogClosing) return;

      if (reducedMotion) {
        finishClose();
        return;
      }

      dialogClosing = true;
      dialog.classList.add("is-closing");
      window.setTimeout(finishClose, 430);
    };

    document.querySelectorAll("[data-residence]").forEach((trigger) => {
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        dialogTrigger = trigger;
        openResidence(trigger.dataset.residence);
      });
    });

    if (closeButton) {
      closeButton.addEventListener("click", closeResidence);
    }

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeResidence();
    });

    dialog.addEventListener("cancel", (event) => {
      if (!event.cancelable) return;
      event.preventDefault();
      closeResidence();
    });

    document.addEventListener(
      "keydown",
      (event) => {
        if (!dialog.open || (event.key !== "Escape" && event.key !== "Esc")) return;
        event.preventDefault();
        event.stopPropagation();
        closeResidence();
      },
      true
    );

    dialog.addEventListener("close", restoreDialogState);
  }

  /* -------------------------------------------------------
     Insights accordion
     ------------------------------------------------------- */

  const insights = [...document.querySelectorAll(".insight")];

  const setInsightOpen = (item, open) => {
    const toggle = item.querySelector(".insight__toggle");
    const panel = item.querySelector(".insight__panel");
    if (!toggle || !panel) return;

    item.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    panel.inert = !open;
  };

  insights.forEach((item) => {
    const toggle = item.querySelector(".insight__toggle");
    if (!toggle) return;

    toggle.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");

      insights.forEach((other) => {
        if (other !== item) setInsightOpen(other, false);
      });

      setInsightOpen(item, !isOpen);
    });
  });

  /* -------------------------------------------------------
     Floating image preview for insights
     ------------------------------------------------------- */

  const insightList = document.querySelector(".insights__list");
  const insightPreview = document.getElementById("insight-preview");

  if (insightList && insightPreview && finePointer && !reducedMotion) {
    const previewImage = insightPreview.querySelector("img");
    const previewLabel = insightPreview.querySelector(".insight-preview__caption span");
    let previewVisible = false;
    let activeRow = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let previewFrame = null;

    // Warm the cache so the first hover feels immediate.
    insights.forEach((item) => {
      if (!item.dataset.preview) return;
      const image = new Image();
      image.src = item.dataset.preview;
    });

    const animatePreview = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      insightPreview.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(
        2
      )}px, 0)`;

      const stillMoving = Math.abs(targetX - currentX) > 0.4 || Math.abs(targetY - currentY) > 0.4;

      if (previewVisible || stillMoving) {
        previewFrame = requestAnimationFrame(animatePreview);
      } else {
        previewFrame = null;
      }
    };

    const placePreview = (clientX, clientY) => {
      const width = insightPreview.offsetWidth || 228;
      const height = insightPreview.offsetHeight || 302;
      const edge = 16;
      let x = clientX + 28;
      let y = clientY - height / 2;

      if (x + width > window.innerWidth - edge) x = clientX - width - 28;
      x = Math.max(edge, Math.min(x, window.innerWidth - width - edge));
      y = Math.max(edge, Math.min(y, window.innerHeight - height - edge));

      targetX = x;
      targetY = y;
    };

    const hidePreview = () => {
      previewVisible = false;
      activeRow = null;
      insightPreview.classList.remove("is-visible");
    };

    const showPreview = (row) => {
      previewVisible = true;
      insightPreview.classList.add("is-visible");

      if (row !== activeRow) {
        activeRow = row;
        if (row.dataset.preview) previewImage.src = row.dataset.preview;
        previewLabel.textContent = row.dataset.previewLabel || "";
      }

      if (!previewFrame) {
        currentX = targetX;
        currentY = targetY;
        previewFrame = requestAnimationFrame(animatePreview);
      }
    };

    insightList.addEventListener("pointermove", (event) => {
      const toggle = event.target.closest(".insight__toggle");
      if (!toggle) {
        hidePreview();
        return;
      }

      const row = toggle.closest(".insight");
      if (!row) return;

      placePreview(event.clientX, event.clientY);

      if (!previewVisible) {
        currentX = targetX;
        currentY = targetY;
      }

      showPreview(row);
    });

    insightList.addEventListener("pointerleave", hidePreview);
    window.addEventListener("scroll", hidePreview, { passive: true });
    document.addEventListener("pointerleave", hidePreview);
  }

  /* -------------------------------------------------------
     Small polish
     ------------------------------------------------------- */

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Keep hero animation states clean after the intro.
  window.addEventListener("load", requestScrollUpdate, { once: true });
})();
