(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toggle = document.querySelector("#nav-toggle");
  const nav = document.querySelector(".site-header nav");
  const header = document.querySelector(".site-header");

  if (toggle && nav && header) {
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) toggle.checked = false;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.checked) {
        toggle.checked = false;
        toggle.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (toggle.checked && !header.contains(event.target)) toggle.checked = false;
    });
  }

  const hero = document.querySelector(".cover");
  if (header) {
    const updateHeader = () => {
      const pastHero = hero
        ? hero.getBoundingClientRect().bottom <= header.offsetHeight
        : window.scrollY > 12;
      header.classList.toggle("scrolled", pastHero);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
  }

  const heroSlides = [...document.querySelectorAll(".hero-slide")];
  const heroDots = [...document.querySelectorAll("[data-hero-to]")];
  const heroCount = document.querySelector("[data-hero-count]");
  if (heroSlides.length > 1 && heroDots.length === heroSlides.length) {
    let active = 0;
    let timer;
    let paused = false;
    let manuallyPaused = false;
    const pauseButton = document.querySelector('[data-hero-pause]');

    const showHero = (index) => {
      active = (index + heroSlides.length) % heroSlides.length;
      heroSlides.forEach((slide, i) => slide.classList.toggle("is-active", i === active));
      heroDots.forEach((dot, i) => {
        const selected = i === active;
        dot.classList.toggle("is-active", selected);
        dot.setAttribute("aria-pressed", String(selected));
      });
      if (heroCount) heroCount.textContent = String(active + 1).padStart(2, "0");
    };
    const startHero = () => {
      clearInterval(timer);
      if (!reducedMotion) timer = setInterval(() => {
        if (!paused && !manuallyPaused && document.visibilityState === "visible") showHero(active + 1);
      }, 5600);
    };
    heroDots.forEach((dot, i) => dot.addEventListener("click", () => { showHero(i); startHero(); }));
    pauseButton?.addEventListener('click', () => {
      manuallyPaused = !manuallyPaused;
      pauseButton.setAttribute('aria-pressed', String(manuallyPaused));
      pauseButton.setAttribute('aria-label', manuallyPaused ? 'Riprendi la presentazione' : 'Metti in pausa la presentazione');
      pauseButton.querySelector('path')?.setAttribute('d', manuallyPaused ? 'M8 5l11 7-11 7Z' : 'M9 5v14M15 5v14');
    });
    hero?.addEventListener("mouseenter", () => { paused = true; });
    hero?.addEventListener("mouseleave", () => { paused = false; });
    hero?.addEventListener("focusin", () => { paused = true; });
    hero?.addEventListener("focusout", () => { paused = false; });
    startHero();
  }

  const reviewSlides = [...document.querySelectorAll("[data-review]")];
  const reviewDots = [...document.querySelectorAll("[data-review-to]")];
  const reviewPrev = document.querySelector("[data-review-prev]");
  const reviewNext = document.querySelector("[data-review-next]");
  if (reviewSlides.length > 1 && reviewDots.length === reviewSlides.length) {
    let active = 0;
    let timer;
    const stage = document.querySelector(".review-stage");
    const showReview = (index) => {
      active = (index + reviewSlides.length) % reviewSlides.length;
      reviewSlides.forEach((slide, i) => {
        const selected = i === active;
        slide.classList.toggle("is-active", selected);
        slide.setAttribute("aria-hidden", String(!selected));
      });
      reviewDots.forEach((dot, i) => {
        const selected = i === active;
        dot.classList.toggle("is-active", selected);
        dot.setAttribute("aria-pressed", String(selected));
      });
    };
    const startReviews = () => {
      clearInterval(timer);
      // Reviews advance only on request, allowing time to read each summary.
    };
    reviewDots.forEach((dot, i) => dot.addEventListener("click", () => { showReview(i); startReviews(); }));
    reviewPrev?.addEventListener("click", () => { showReview(active - 1); startReviews(); });
    reviewNext?.addEventListener("click", () => { showReview(active + 1); startReviews(); });
    stage?.addEventListener("mouseenter", () => clearInterval(timer));
    stage?.addEventListener("mouseleave", startReviews);
    stage?.addEventListener("focusin", () => clearInterval(timer));
    stage?.addEventListener("focusout", startReviews);
    startReviews();
  }
})();
