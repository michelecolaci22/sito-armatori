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
      if (event.key === "Escape") {
        toggle.checked = false;
        toggle.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (toggle.checked && !header.contains(event.target)) toggle.checked = false;
    });
  }

  if (header) {
    const updateHeader = () => header.classList.toggle("scrolled", window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  const heroSlides = [...document.querySelectorAll(".hero-slide")];
  if (heroSlides.length > 1 && !reducedMotion) {
    let active = 0;
    setInterval(() => {
      if (document.visibilityState !== "visible") return;
      active = (active + 1) % heroSlides.length;
      heroSlides.forEach((slide, index) => slide.classList.toggle("is-active", index === active));
    }, 5600);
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
