(() => {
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

  const backTop = document.querySelector(".back-top");
  if (backTop) {
    const updateTop = () => { backTop.hidden = window.scrollY < 240; };
    window.addEventListener("scroll", updateTop, { passive: true });
    window.addEventListener("pageshow", updateTop);
    updateTop();
    backTop.addEventListener("click", () => {
      header?.querySelector(".logo")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }

  const hero = document.querySelector(".cover");
  const headerCover = hero ?? document.querySelector("#main .inner-hero");
  if (header) {
    const updateHeader = () => {
      const pastHero = headerCover
        ? headerCover.getBoundingClientRect().bottom <= header.offsetHeight
        : window.scrollY > 12;
      header.classList.toggle("scrolled", pastHero);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
  }

  if ("IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("section-enter");
        revealObserver.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -24px 0px" });

    const sections = document.querySelectorAll(
      "#main section:not(.cover):not(form section):not(section section), " +
      "#main .cover-inner, #main .inner-hero-content, #main .booking-step"
    );
    sections.forEach((section) => revealObserver.observe(section));
  }

  if (hero) {
    const slides = [...hero.querySelectorAll(".hero-slide")];
    const controls = hero.querySelector(".cover-controls");
    const dots = [...controls.querySelectorAll("[data-hero-to]")];
    dots.forEach((dot, index) => dot.addEventListener("click", () => {
      slides.forEach((slide, i) => slide.classList.toggle("is-active", i === index));
      dots.forEach((item, i) => {
        item.classList.toggle("is-active", i === index);
        item.setAttribute("aria-pressed", String(i === index));
      });
    }));
    controls.hidden = false;
  }

  const experiences = document.querySelector("[data-experiences]");
  if (experiences) {
    const cards = [...experiences.querySelectorAll(".hx-experience")];
    const updateExperience = (index) => {
      cards.forEach((card, i) => {
        const selected = i === index;
        card.classList.toggle("is-featured", selected);
        card.querySelector(".hx-expanded").hidden = !selected;
        card.querySelector("[data-experience-select]").hidden = selected;
      });
    };

    cards.forEach((card, index) => {
      card.style.setProperty("--hx-panel-name", `hx-experience-${index + 1}`);
      card.querySelector("[data-experience-select]").addEventListener("click", () => {
        if (document.startViewTransition) document.startViewTransition(() => updateExperience(index));
        else updateExperience(index);
        card.querySelector("h3").focus({
          preventScroll: window.matchMedia("(min-width: 761px)").matches
        });
      });
    });
    updateExperience(0);
    experiences.classList.add("is-enhanced");
  }

  const lightbox = document.querySelector(".hs-gallery-dialog");
  if (lightbox && typeof lightbox.showModal === "function") {
    const photos = [...document.querySelectorAll("[data-gallery-photo]")];
    const image = lightbox.querySelector(".hs-lightbox-image");
    const caption = lightbox.querySelector("[data-gallery-caption]");
    let activePhoto = 0;
    let opener;

    const showPhoto = (index) => {
      activePhoto = (index + photos.length) % photos.length;
      const photo = photos[activePhoto];
      const alt = photo.querySelector("img").alt;
      image.alt = alt;
      image.src = photo.href;
      caption.textContent = alt;
    };

    photos.forEach((photo, index) => photo.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = photo;
      showPhoto(index);
      lightbox.showModal();
    }));
    lightbox.querySelector("[data-gallery-close]").addEventListener("click", () => lightbox.close());
    lightbox.querySelector("[data-gallery-prev]").addEventListener("click", () => showPhoto(activePhoto - 1));
    lightbox.querySelector("[data-gallery-next]").addEventListener("click", () => showPhoto(activePhoto + 1));
    lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") showPhoto(activePhoto - 1);
      else if (event.key === "ArrowRight") showPhoto(activePhoto + 1);
      else return;
      event.preventDefault();
    });
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  }

  const reviewSlides = [...document.querySelectorAll("[data-review]")];
  const reviewDots = [...document.querySelectorAll("[data-review-to]")];
  if (reviewSlides.length > 1 && reviewDots.length === reviewSlides.length) {
    let active = 0;
    let timer;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    const startRotation = () => {
      window.clearInterval(timer);
      if (prefersReducedMotion) return;
      timer = window.setInterval(() => {
        if (document.visibilityState === "visible") showReview(active + 1);
      }, 6500);
    };
    reviewDots.forEach((dot, i) => dot.addEventListener("click", () => {
      showReview(i);
      startRotation();
    }));
    const reviewContent = document.querySelector(".hs-review-content");
    reviewContent?.addEventListener("mouseenter", () => window.clearInterval(timer));
    reviewContent?.addEventListener("mouseleave", startRotation);
    reviewContent?.addEventListener("focusin", () => window.clearInterval(timer));
    reviewContent?.addEventListener("focusout", (event) => {
      if (!reviewContent.contains(event.relatedTarget)) startRotation();
    });
    startRotation();
  }
})();
