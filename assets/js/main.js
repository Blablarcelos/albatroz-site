const header = document.querySelector("[data-header]");
const hero = document.querySelector(".hero");
const bird = document.querySelector(".brand-bird");

let animationFrame;

function updatePageEffects() {
  const scrollPosition = window.scrollY;

  /* Cabeçalho */
  if (header) {
    header.classList.toggle("scrolled", scrollPosition > 24);
  }

  if (!hero || !bird) {
    return;
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion) {
    bird.style.transform = "none";
    bird.style.opacity = "1";
    bird.style.filter = "none";
    return;
  }

  const heroHeight = hero.offsetHeight;

  /*
   * Progresso entre o início e o final do Hero:
   * 0 = topo
   * 1 = final
   */
  const progress = Math.min(
    Math.max(scrollPosition / (heroHeight * 0.85), 0),
    1
  );

  const isMobile = window.innerWidth <= 650;

  /*
   * A distância precisa acompanhar a altura do Hero
   * para compensar a subida natural da página.
   */
  const verticalDistance = heroHeight * (isMobile ? 0.9 : 1.08);

  const moveX = 0;
  const moveY = progress * verticalDistance;
  const rotation = progress * 2;
  const scale = 1 - progress * 0.12;

  /*
   * Começa a dissolver depois de 18% do percurso.
   */
  const fadeProgress = Math.min(
    Math.max((progress - 0.18) / 0.82, 0),
    1
  );

  const opacity = 1 - fadeProgress;
  const blur = fadeProgress * 8;

  bird.style.transform = `
    translate3d(${moveX}px, ${moveY}px, 0)
    rotate(${rotation}deg)
    scale(${scale})
  `;

  bird.style.opacity = opacity.toString();

  bird.style.filter = `
    blur(${blur}px)
    drop-shadow(0 18px 28px rgba(0, 0, 0, 0.25))
  `;
}

function requestPageUpdate() {
  if (animationFrame) {
    return;
  }

  animationFrame = requestAnimationFrame(() => {
    updatePageEffects();
    animationFrame = null;
  });
}

window.addEventListener("scroll", requestPageUpdate, {
  passive: true
});

window.addEventListener("resize", requestPageUpdate);

updatePageEffects();

/* Entrada suave dos blocos do portfólio */
const revealElements = document.querySelectorAll(".case-reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -8%"
    }
  );

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

/* Carrossel do primeiro case */
document.querySelectorAll("[data-case-carousel]").forEach((carousel) => {
  const viewport = carousel.querySelector("[data-carousel-viewport]");
  const slides = [...carousel.querySelectorAll("[data-carousel-slide]")];
  const dots = [...carousel.querySelectorAll("[data-carousel-dot]")];
  const previousButton = carousel.querySelector("[data-carousel-prev]");
  const nextButton = carousel.querySelector("[data-carousel-next]");
  const currentLabel = carousel.querySelector("[data-carousel-current]");
  let activeIndex = 0;
  let scrollTimer;

  function updateCarousel(index, shouldScroll = true) {
    activeIndex = Math.max(0, Math.min(index, slides.length - 1));

    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === activeIndex);
    });

    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("is-active", dotIndex === activeIndex);
    });

    if (currentLabel) {
      currentLabel.textContent = String(activeIndex + 1).padStart(2, "0");
    }

    previousButton.disabled = activeIndex === 0;
    nextButton.disabled = activeIndex === slides.length - 1;

    if (shouldScroll) {
      slides[activeIndex].scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "start"
      });
    }
  }

  previousButton.addEventListener("click", () => updateCarousel(activeIndex - 1));
  nextButton.addEventListener("click", () => updateCarousel(activeIndex + 1));

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => updateCarousel(index));
  });

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      updateCarousel(activeIndex - 1);
    }

    if (event.key === "ArrowRight") {
      updateCarousel(activeIndex + 1);
    }
  });

  viewport.addEventListener("scroll", () => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      const viewportLeft = viewport.getBoundingClientRect().left;
      const closestIndex = slides.reduce((closest, slide, index) => {
        const currentDistance = Math.abs(slide.getBoundingClientRect().left - viewportLeft);
        const closestDistance = Math.abs(slides[closest].getBoundingClientRect().left - viewportLeft);
        return currentDistance < closestDistance ? index : closest;
      }, 0);

      updateCarousel(closestIndex, false);
    }, 90);
  }, { passive: true });

  updateCarousel(0, false);
});

/* Tabuleiro interativo do processo */
document.querySelectorAll("[data-process-route]").forEach((route) => {
  const steps = [...route.querySelectorAll("[data-process-step]")];
  const playButton = route.querySelector("[data-process-play]");
  const playLabel = route.querySelector("[data-process-play-label]");
  const finishMessage = route.querySelector("[data-process-finish]");
  let journeyTimers = [];
  let isPlaying = false;

  function selectProcessStep(index) {
    steps.forEach((step, stepIndex) => {
      step.classList.toggle("is-active", stepIndex === index);
      step.classList.toggle("is-complete", stepIndex < index);
    });

    const progress = index < 0 ? 0 : (index + 1) / steps.length;
    route.style.setProperty("--route-progress", `${progress}`);
    route.dataset.stage = String(index + 1);
    finishMessage.classList.toggle("is-visible", index === steps.length - 1);
  }

  function clearJourney() {
    journeyTimers.forEach((timer) => window.clearTimeout(timer));
    journeyTimers = [];
    isPlaying = false;
    route.classList.remove("is-playing");
    route.classList.add("is-finished");
    playButton.disabled = false;
    playLabel.textContent = "Iniciar novamente";
  }

  function playJourney() {
    journeyTimers.forEach((timer) => window.clearTimeout(timer));
    journeyTimers = [];
    isPlaying = true;
    route.classList.remove("is-finished");
    route.classList.add("has-started");
    route.classList.add("is-playing");
    playButton.disabled = true;
    playLabel.textContent = "Navegando...";
    selectProcessStep(-1);

    steps.forEach((step, index) => {
      const timer = window.setTimeout(() => {
        selectProcessStep(index);

        if (index === steps.length - 1) {
          const finishTimer = window.setTimeout(clearJourney, 750);
          journeyTimers.push(finishTimer);
        }
      }, 550 + index * 1050);

      journeyTimers.push(timer);
    });
  }

  steps.forEach((step, index) => {
    step.querySelector("button").addEventListener("click", () => {
      if (!isPlaying) {
        selectProcessStep(index);
      }
    });
  });

  playButton.addEventListener("click", playJourney);
  selectProcessStep(-1);

  /* Correnteza que acompanha o ponteiro */
  const canMoveWater = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let waterFrame;

  function setWaterPosition(event) {
    if (!canMoveWater || waterFrame) {
      return;
    }

    waterFrame = window.requestAnimationFrame(() => {
      const bounds = route.getBoundingClientRect();
      const normalizedX = (event.clientX - bounds.left) / bounds.width - 0.5;
      const normalizedY = (event.clientY - bounds.top) / bounds.height - 0.5;

      route.style.setProperty("--water-x", `${normalizedX * 24}px`);
      route.style.setProperty("--water-y", `${normalizedY * 18}px`);
      route.style.setProperty("--water-x-soft", `${normalizedX * 11}px`);
      route.style.setProperty("--water-y-soft", `${normalizedY * 8}px`);
      route.style.setProperty("--water-x-negative", `${normalizedX * -24}px`);
      route.style.setProperty("--water-x-soft-negative", `${normalizedX * -11}px`);
      route.style.setProperty("--water-y-soft-negative", `${normalizedY * -8}px`);
      route.classList.add("has-current");
      waterFrame = null;
    });
  }

  function resetWaterPosition() {
    route.style.setProperty("--water-x", "0px");
    route.style.setProperty("--water-y", "0px");
    route.style.setProperty("--water-x-soft", "0px");
    route.style.setProperty("--water-y-soft", "0px");
    route.style.setProperty("--water-x-negative", "0px");
    route.style.setProperty("--water-x-soft-negative", "0px");
    route.style.setProperty("--water-y-soft-negative", "0px");
    route.classList.remove("has-current");
  }

  route.addEventListener("pointermove", setWaterPosition, { passive: true });
  route.addEventListener("pointerleave", resetWaterPosition);
});
