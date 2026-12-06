/** The project list (home and Work): expanding rows, galleries, hover preview, filters; and the Work index. */
import { componentTiming } from "../constants";
import { addClass, all, insert, pageIs, setAttr } from "../dom";
import { gsap, ScrollTrigger } from "../gsap";
import { finePointer, motionState, reducedMotion, scheduleFrame, scrollTo } from "../runtime";
import type { Scope } from "../scope";

type Project = HTMLElement & { _collapseTimer?: number };

function initHeroMotion(scope: Scope) {
  const hero = document.querySelector<HTMLElement>(".lwa-hero");
  if (!hero) return;
  addClass(scope, hero, "is-visible");
  // The motion kit drives the hero title on scroll; the per-frame read is only its fallback.
  if (reducedMotion() || motionState.active) return;
  const render = () => {
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty("--lwa-hero-scroll", Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height * 0.72))).toFixed(3));
  };
  const request = () => scheduleFrame("work-hero", render);
  render();
  scope.on(window, "scroll", request, { passive: true });
  scope.on(window, "resize", request, { passive: true });
}

/** Mouse drag-to-scroll when the motion kit's eased version is off (reduced motion). */
function enableGalleryDrag(scope: Scope, gallery: HTMLElement) {
  all<HTMLImageElement>("img", gallery).forEach((image) => (image.draggable = false));
  if (gallery.classList.contains("mk-draggable")) return;
  let active = false;
  let startX = 0;
  let startScroll = 0;
  scope.on(gallery, "pointerdown", (event) => {
    // Touch and trackpad scrolling stay native; drag-to-scroll is for a mouse.
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    active = true;
    startX = event.clientX;
    startScroll = gallery.scrollLeft;
    gallery.classList.add("is-dragging");
    try {
      gallery.setPointerCapture(event.pointerId);
    } catch {}
  });
  scope.on(gallery, "pointermove", (event) => {
    if (!active) return;
    const delta = event.clientX - startX;
    gallery.scrollLeft = startScroll - delta * 1.15;
    if (Math.abs(delta) > 4 && event.cancelable) event.preventDefault();
  });
  const stop = (event: PointerEvent) => {
    if (!active) return;
    active = false;
    gallery.classList.remove("is-dragging");
    if (gallery.hasPointerCapture(event.pointerId)) gallery.releasePointerCapture(event.pointerId);
  };
  scope.on(gallery, "pointerup", stop);
  scope.on(gallery, "pointercancel", stop);
  scope.on(gallery, "dragstart", (event) => event.preventDefault());
}

function initGalleryProgress(scope: Scope, gallery: HTMLElement) {
  const slides = all("figure", gallery);
  if (slides.length < 2) return;
  const total = slides.length;
  const progress = document.createElement("div");
  progress.className = "lwa-gallery-progress";
  progress.innerHTML =
    `<span class="lwa-gallery-progress__count" aria-hidden="true"><span data-gallery-current>01</span><span class="lwa-gallery-progress__separator"> / </span>${String(total).padStart(2, "0")}</span>` +
    `<span class="lwa-gallery-progress__track" role="progressbar" aria-label="Gallery position" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="1" aria-valuetext="Image 1 of ${total}"><span data-gallery-fill></span></span>`;
  insert(scope, gallery.parentNode!, progress, gallery.nextSibling);
  const current = progress.querySelector<HTMLElement>("[data-gallery-current]")!;
  const track = progress.querySelector<HTMLElement>(".lwa-gallery-progress__track")!;
  const fill = progress.querySelector<HTMLElement>("[data-gallery-fill]")!;
  let frame = 0;
  const showImage = (index: number) => {
    const n = index + 1;
    current.textContent = String(n).padStart(2, "0");
    track.setAttribute("aria-valuenow", String(n));
    track.setAttribute("aria-valuetext", `Image ${n} of ${total}`);
    fill.style.transform = `scaleX(${(n / total).toFixed(4)})`;
  };
  const update = () => {
    frame = 0;
    if (gallery.scrollWidth > gallery.clientWidth + 2 && gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2) return showImage(total - 1);
    const galleryLeft = gallery.getBoundingClientRect().left + gallery.clientLeft;
    let active = 0;
    let nearest = Infinity;
    slides.forEach((slide, index) => {
      const distance = Math.abs(slide.getBoundingClientRect().left - galleryLeft);
      if (distance < nearest) {
        nearest = distance;
        active = index;
      }
    });
    showImage(active);
  };
  scope.on(gallery, "scroll", () => (frame ||= requestAnimationFrame(update)), { passive: true });
  scope.add(() => cancelAnimationFrame(frame));
  scope.on(window, "resize", update, { passive: true });
  update();
}

function initProjects(scope: Scope) {
  const projects = all<Project>("[data-work-item]");
  if (!projects.length) return;
  const firstFeatured = document.querySelector(".ll-work [data-work-item]");
  firstFeatured?.classList.add("is-visible");
  let scrollTimer = 0;
  scope.add(() => clearTimeout(scrollTimer));

  // Off the home page, GSAP reveals the rows as they scroll in.
  const gsapReveals = !pageIs("home-index") && !reducedMotion();
  if (gsapReveals) {
    addClass(scope, document.body, "lwa-projects-gsap-ready");
    projects.forEach((project) => {
      if (project === firstFeatured || project.hidden) return;
      gsap.fromTo(
        project,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.75,
          ease: "expo.out",
          overwrite: "auto",
          onComplete: () => project.classList.add("is-visible"),
          scrollTrigger: { trigger: project, start: "top 88%", once: true },
        },
      );
    });
    ScrollTrigger.refresh();
  }

  const scrollOffset = () => {
    const dock = document.querySelector(".ll-floating-header .ll-nav-dock, .ll-floating-header .ll-contact-dock");
    return Math.max(24, Math.ceil((dock?.getBoundingClientRect().bottom ?? 0) + 16));
  };
  const scrollIntoView = (project: HTMLElement) => {
    const offset = scrollOffset();
    if (project.getBoundingClientRect().top < offset) scrollTo(project, { offset: -offset });
  };
  /** The detail panel's CSS transition length, in ms. */
  const transitionWait = () => {
    const detail = document.querySelector(".lwa-project__detail");
    if (!detail) return 0;
    return getComputedStyle(detail)
      .transitionDuration.split(",")
      .reduce((longest, value) => {
        const duration = parseFloat(value);
        return Number.isFinite(duration) ? Math.max(longest, value.trim().endsWith("ms") ? duration : duration * 1000) : longest;
      }, 0);
  };

  /*
   * Keeps the clicked row in place on screen while an open row above it closes. That row shrinks (a
   * CSS transition) while the clicked one grows, which would pull the clicked row 500px or more up the
   * screen under the pointer. Browser scroll anchoring would hold it, but the smooth scroller sets the
   * scroll position itself every frame, so the scroll is corrected here, frame by frame, for the
   * length of the transition.
   */
  let holdFrame = 0;
  const html = document.documentElement;
  scope.add(() => {
    cancelAnimationFrame(holdFrame);
    html.style.removeProperty("overflow-anchor");
  });
  const holdInPlace = (project: HTMLElement) => {
    cancelAnimationFrame(holdFrame);
    const startTop = project.getBoundingClientRect().top;
    const until = performance.now() + transitionWait() + 120;
    html.style.setProperty("overflow-anchor", "none");
    const step = (now: number) => {
      const drift = project.getBoundingClientRect().top - startTop;
      if (Math.abs(drift) >= 0.5) scrollTo(Math.max(0, scrollY + drift), { immediate: true, force: true });
      if (now < until) holdFrame = requestAnimationFrame(step);
      else html.style.removeProperty("overflow-anchor");
    };
    holdFrame = requestAnimationFrame(step);
  };

  const setExpanded = (project: Project, expanded: boolean, moveIntoView: boolean) => {
    const toggle = project.querySelector("[data-work-toggle]");
    const detail = project.querySelector<HTMLElement>("[data-work-detail]");
    const state = project.querySelector("[data-work-state]");
    if (!toggle || !detail) return;
    clearTimeout(scrollTimer);
    scrollTimer = 0;
    const index = projects.indexOf(project);
    const openAbove = expanded && projects.some((other, i) => i < index && other.classList.contains("is-expanded"));
    if (expanded) {
      // Opening a row closes the open one; hold this row where it was clicked while one above closes.
      if (openAbove && moveIntoView && !reducedMotion()) holdInPlace(project);
      projects.forEach((other) => other !== project && other.classList.contains("is-expanded") && setExpanded(other, false, false));
    }
    // A closing row keeps its open-row offset until it has finished shrinking (work-lama.css).
    clearTimeout(project._collapseTimer);
    if (!expanded && project.classList.contains("is-expanded")) {
      project.classList.add("is-collapsing");
      project._collapseTimer = window.setTimeout(() => project.classList.remove("is-collapsing"), transitionWait() + 60);
    } else if (expanded) {
      project.classList.remove("is-collapsing");
    }
    project.classList.toggle("is-expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    detail.setAttribute("aria-hidden", String(!expanded));
    detail.inert = !expanded;
    if (state) state.textContent = expanded ? "( - )" : "( + )";
    // Rows below move when a row opens or closes, so their reveal start points need a refresh.
    if (gsapReveals) scope.timeout(() => ScrollTrigger.refresh(), transitionWait() + 80);
    if (expanded && moveIntoView) {
      scrollTimer = window.setTimeout(
        () => {
          scrollTimer = 0;
          if (project.classList.contains("is-expanded")) scope.frame(() => project.classList.contains("is-expanded") && scrollIntoView(project));
        },
        openAbove && !reducedMotion() ? transitionWait() : 0,
      );
    }
  };
  scope.add(() => projects.forEach((project) => clearTimeout(project._collapseTimer)));

  projects.forEach((project, index) => {
    const toggle = project.querySelector<HTMLElement>("[data-work-toggle]");
    const detail = project.querySelector<HTMLElement>("[data-work-detail]");
    const rail = project.querySelector<HTMLElement>(".lwa-project__rail");
    let railMoved = false;
    let railStartX = 0;
    project.style.setProperty("--lwa-index", String(index));
    if (toggle && !toggle.hasAttribute("data-cursor")) setAttr(scope, toggle, "data-cursor", "next");
    if (detail) detail.inert = !project.classList.contains("is-expanded");
    if (rail) {
      scope.on(rail, "pointerdown", (event) => {
        railMoved = false;
        railStartX = event.clientX;
      });
      scope.on(rail, "pointermove", (event) => {
        if (Math.abs(event.clientX - railStartX) > 6) railMoved = true;
      });
    }
    if (toggle) {
      scope.on(toggle, "click", (event) => {
        if (railMoved) {
          event.preventDefault();
          railMoved = false;
          return;
        }
        setExpanded(project, !project.classList.contains("is-expanded"), true);
      });
    }
    const gallery = project.querySelector<HTMLElement>("[data-work-gallery]");
    if (gallery) {
      enableGalleryDrag(scope, gallery);
      initGalleryProgress(scope, gallery);
    }
  });

  if (gsapReveals) return;
  // Home page and reduced motion: rows simply appear as they scroll in.
  if (reducedMotion()) {
    projects.forEach((project) => project.classList.add("is-visible"));
    return;
  }
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -8%", threshold: 0.06 },
    ),
  );
  projects.forEach((project) => observer.observe(project));
}

/** On fine pointers a picture of the row follows the pointer down the list. */
function initListHoverMotion(scope: Scope) {
  const root = document.querySelector<HTMLElement>(".lwa-archive");
  if (!root || !finePointer() || reducedMotion()) return;
  const preview = document.createElement("div");
  preview.className = "lwa-hover-preview";
  preview.setAttribute("aria-hidden", "true");
  preview.innerHTML = '<img alt=""><span>View project</span>';
  insert(scope, document.body, preview);
  const image = preview.querySelector("img")!;
  let active: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;
  let currentX = 0;
  let currentY = 0;
  let placed = false;
  let lastTime = 0;
  let frame = 0;
  let width = 280;
  let height = 190;
  const measure = () => {
    width = preview.offsetWidth || 280;
    height = preview.offsetHeight || 190;
  };
  scope.on(window, "resize", measure, { passive: true });
  scope.add(() => cancelAnimationFrame(frame));

  const clear = () => {
    active?.classList.remove("is-hovered");
    active = null;
    placed = false; // the next row starts at the pointer instead of flying in from the last spot
    preview.classList.remove("is-active");
  };
  // The preview eases toward the pointer (time-based, ~70ms); its size is measured once, not per frame.
  const move = (now: number) => {
    frame = 0;
    const dt = Math.min(Math.max(now - lastTime, 0), 50) / 1000;
    lastTime = now;
    const targetX = Math.max(18, Math.min(innerWidth - width - 18, pendingX + 30));
    const targetY = Math.max(18, Math.min(innerHeight - height - 18, pendingY - height * 0.5));
    if (!placed) {
      currentX = targetX;
      currentY = targetY;
      placed = true;
    } else {
      const ease = 1 - Math.exp(-dt * 14);
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
    }
    preview.style.transform = `translate3d(${currentX.toFixed(2)}px,${currentY.toFixed(2)}px,0)`;
    if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) frame = requestAnimationFrame(move);
  };
  const position = (event: PointerEvent) => {
    pendingX = event.clientX;
    pendingY = event.clientY;
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(move);
    }
  };
  const railImage = (project: Element) => project.querySelector<HTMLImageElement>(".lwa-project__rail img");

  // Opening or closing a row hides the preview at once; it stays hidden while the rows move, until the pointer moves.
  let settling = false;
  let settleTimer = 0;
  scope.add(() => clearTimeout(settleTimer));
  const hideForToggle = () => {
    preview.classList.add("is-instant");
    clear();
    void preview.offsetWidth;
    preview.classList.remove("is-instant");
    settling = true;
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => (settling = false), 650);
  };

  scope.on(root, "pointerover", (event) => {
    if (settling) return;
    const project = (event.target as Element).closest<HTMLElement>("[data-work-item]");
    if (!project || !root.contains(project)) return;
    if (project.classList.contains("is-expanded")) return clear();
    if (active !== project) {
      const picture = railImage(project);
      if (!picture) return;
      active = project;
      image.src = picture.currentSrc || picture.src;
      measure();
      preview.classList.add("is-active");
      project.classList.add("is-hovered");
    }
    position(event);
  });
  scope.on(root, "pointermove", (event) => active && position(event), { passive: true });
  scope.on(root, "pointerout", (event) => {
    if (active && !active.contains(event.relatedTarget as Node | null)) clear();
  });
  scope.on(root, "click", (event) => {
    if ((event.target as Element).closest("[data-work-toggle]")) hideForToggle();
  });

  // Scrolling moves rows under a still pointer without pointer events: hide the preview once it is off
  // the list, or swap it to the row now underneath.
  let scrollCheck = 0;
  scope.add(() => cancelAnimationFrame(scrollCheck));
  const recheck = () => {
    scrollCheck = 0;
    if (!active) return;
    const project = document.elementFromPoint(pendingX, pendingY)?.closest<HTMLElement>("[data-work-item]") ?? null;
    if (!project || !root.contains(project) || project.classList.contains("is-expanded")) return clear();
    if (project !== active) {
      const picture = railImage(project);
      if (!picture) return clear();
      active.classList.remove("is-hovered");
      active = project;
      image.src = picture.currentSrc || picture.src;
      project.classList.add("is-hovered");
    }
  };
  scope.on(window, "scroll", () => active && !scrollCheck && (scrollCheck = requestAnimationFrame(recheck)), { passive: true });
}

function initFilters(scope: Scope) {
  const filter = document.querySelector<HTMLElement>("[data-work-filter]");
  const projects = all("[data-work-item]");
  if (!filter || !projects.length) return;
  const buttons = all("[data-filter]", filter);
  const count = filter.querySelector(".lwa-filter__count");
  const apply = (value: string) => {
    let visible = 0;
    buttons.forEach((button) => {
      const selected = button.getAttribute("data-filter") === value;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    projects.forEach((project) => {
      const wasHidden = project.hidden;
      const matches = value === "all" || (project.getAttribute("data-categories") || "").split(/\s+/).includes(value);
      project.hidden = !matches;
      if (!matches) {
        project.classList.remove("is-expanded");
        project.querySelector("[data-work-toggle]")?.setAttribute("aria-expanded", "false");
        const detail = project.querySelector<HTMLElement>("[data-work-detail]");
        if (detail) {
          detail.setAttribute("aria-hidden", "true");
          detail.inert = true;
        }
        const state = project.querySelector("[data-work-state]");
        if (state) state.textContent = "( + )";
        return;
      }
      visible += 1;
      project.classList.add("is-visible");
      if (wasHidden && !reducedMotion() && typeof project.animate === "function") {
        const { duration, easing } = componentTiming();
        project.animate([{ opacity: 0, transform: "translate3d(0, 14px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }], { duration, easing });
      }
    });
    if (count) count.textContent = `[ ${String(visible).padStart(2, "0")} ]`;
  };
  buttons.forEach((button) => scope.on(button, "click", () => apply(button.getAttribute("data-filter") || "all")));
  apply("all");
  // The filter pill is fixed to the bottom of the screen; it fades out as the footer arrives so it
  // never sits on the footer's links.
  const footer = document.querySelector("footer.cs-footer, .lwa-footer");
  if (footer) {
    scope
      .observer(
        new IntersectionObserver((entries) => entries.forEach((entry) => filter.classList.toggle("is-docked", entry.isIntersecting)), {
          rootMargin: "0px 0px -72px 0px",
          threshold: 0,
        }),
      )
      .observe(footer);
  }
}

/* Work page index: pointing at or tabbing to a row shows its picture and number beside the list. */
function initWorkIndex(scope: Scope) {
  const root = document.querySelector("[data-lwx]");
  if (!root) return;
  const rows = all("[data-lwx-row]", root);
  const slides = all<HTMLImageElement>("[data-lwx-slide]", root);
  const number = root.querySelector("[data-lwx-number]");
  let activeRow = rows.find((row) => row.classList.contains("is-active")) ?? null;
  const show = (row: HTMLElement) => {
    const slideIndex = Number(row.getAttribute("data-lwx-no")) - 1;
    if (row === activeRow || !Number.isInteger(slideIndex) || !slides[slideIndex]) return;
    activeRow = row;
    rows.forEach((item) => item.classList.toggle("is-active", item === row));
    slides.forEach((slide, index) => slide.classList.toggle("is-active", index === slideIndex));
    if (number) number.textContent = row.getAttribute("data-lwx-no") || "";
  };
  rows.forEach((row) => {
    scope.on(row, "pointerenter", (event) => (event.pointerType === "mouse" || event.pointerType === "pen") && show(row));
    scope.on(row, "focus", () => show(row));
  });
  // Fetch the other pictures once the page is idle, so the first swap is instant.
  const warm = () => slides.forEach((slide) => (slide.loading = "eager"));
  if ("requestIdleCallback" in window) {
    const handle = requestIdleCallback(warm, { timeout: 2500 });
    scope.add(() => cancelIdleCallback(handle));
  } else scope.timeout(warm, 1200);
}

export function setupWork(scope: Scope): void {
  if (document.querySelector("[data-work-item]")) {
    initHeroMotion(scope);
    initProjects(scope);
    initListHoverMotion(scope);
    initFilters(scope);
  }
  initWorkIndex(scope);
}
