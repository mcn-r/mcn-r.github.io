/*
  MCNR whole-module drift
  Every .module-drift wrapper moves as one object.
*/

const modules = document.querySelectorAll(".module-drift");
const strips = document.querySelectorAll(".work-strip");

let pointerX = 0;
let pointerY = 0;
let currentPointerX = 0;
let currentPointerY = 0;
let time = 0;

function ease(current, target, amount = 0.06) {
  return current + (target - current) * amount;
}

window.addEventListener("pointermove", (event) => {
  pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
  pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
});

function animateModules() {
  currentPointerX = ease(currentPointerX, pointerX);
  currentPointerY = ease(currentPointerY, pointerY);
  time += 0.01;

  modules.forEach((module, index) => {
    const phase = index * 0.85;
    const idleX = Math.sin(time + phase) * 3;
    const idleY = Math.cos(time * 0.8 + phase) * 4;
    const pointerMoveX = currentPointerX * (2 + (index % 3));
    const pointerMoveY = currentPointerY * 2;

    module.style.transform =
      `translate3d(${idleX + pointerMoveX}px, ${idleY + pointerMoveY}px, 0)`;
  });

  requestAnimationFrame(animateModules);
}

animateModules();

/* Reliable mouse / pen drag support for every horizontal work strip */
strips.forEach((strip) => {
  let isDragging = false;
  let startX = 0;
  let startScrollLeft = 0;
  let activePointerId = null;

  strip.addEventListener("dragstart", (event) => {
    event.preventDefault();
  });

  strip.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    /* Let interactive elements keep their normal pointer behavior. */
    const interactiveTarget = event.target.closest(
      "a, button, input, textarea, select, video[controls]"
    );
    if (interactiveTarget) return;

    isDragging = true;
    activePointerId = event.pointerId;
    startX = event.clientX;
    startScrollLeft = strip.scrollLeft;
    strip.classList.add("is-dragging");

    if (strip.setPointerCapture) {
      strip.setPointerCapture(event.pointerId);
    }
  });

  strip.addEventListener("pointermove", (event) => {
    if (!isDragging || event.pointerId !== activePointerId) return;

    const distance = event.clientX - startX;
    strip.scrollLeft = startScrollLeft - distance;
  });

  function stopDragging(event) {
    if (!isDragging) return;
    if (
      event.pointerId !== undefined &&
      activePointerId !== null &&
      event.pointerId !== activePointerId
    ) {
      return;
    }

    isDragging = false;
    strip.classList.remove("is-dragging");

    if (
      strip.releasePointerCapture &&
      activePointerId !== null &&
      strip.hasPointerCapture(activePointerId)
    ) {
      strip.releasePointerCapture(activePointerId);
    }

    activePointerId = null;
  }

  strip.addEventListener("pointerup", stopDragging);
  strip.addEventListener("pointercancel", stopDragging);
  strip.addEventListener("lostpointercapture", stopDragging);
});


/* =========================================================
   SOURCE-RATIO CARD WIDTHS
   Every example keeps one fixed media height.
   Width follows the original image or video's aspect ratio.
========================================================= */

const portfolioCards = document.querySelectorAll(".work-card");

function getMediaHeight(card) {
  const media = card.querySelector(".work-media, .media-placeholder");
  if (!media) return 360;

  const measuredHeight = parseFloat(getComputedStyle(media).height);
  return Number.isFinite(measuredHeight) && measuredHeight > 0
    ? measuredHeight
    : 360;
}

function setCardWidth(card, width, height) {
  if (!width || !height) return;

  const ratio = width / height;
  const mediaHeight = getMediaHeight(card);
  card.style.setProperty("--card-width", `${mediaHeight * ratio}px`);
  card.style.setProperty("--card-ratio", ratio);
}

function sizePortfolioCard(card) {
  const image = card.querySelector("img");
  const video = card.querySelector("video");

  if (image) {
    const applyImageSize = () => {
      setCardWidth(card, image.naturalWidth, image.naturalHeight);
    };

    if (image.complete && image.naturalWidth) {
      applyImageSize();
    } else {
      image.addEventListener("load", applyImageSize, { once: true });
    }

    return;
  }

  if (video) {
    const applyVideoSize = () => {
      setCardWidth(card, video.videoWidth, video.videoHeight);
    };

    if (video.readyState >= 1 && video.videoWidth) {
      applyVideoSize();
    } else {
      video.addEventListener("loadedmetadata", applyVideoSize, { once: true });
    }

    return;
  }

  const ratio = parseFloat(
    getComputedStyle(card).getPropertyValue("--card-ratio")
  );

  if (Number.isFinite(ratio) && ratio > 0) {
    const mediaHeight = getMediaHeight(card);
    card.style.setProperty("--card-width", `${mediaHeight * ratio}px`);
  }
}

function sizeAllPortfolioCards() {
  portfolioCards.forEach(sizePortfolioCard);
}

sizeAllPortfolioCards();
window.addEventListener("resize", sizeAllPortfolioCards);

/* Use a normal mouse wheel to move through a horizontal gallery.
   At either end, vertical page scrolling resumes normally. */
strips.forEach((strip) => {
  strip.addEventListener(
    "wheel",
    (event) => {
      if (strip.scrollWidth <= strip.clientWidth) return;

      const movement =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

      const atStart = strip.scrollLeft <= 0;
      const atEnd =
        strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;

      const movingLeft = movement < 0;
      const movingRight = movement > 0;

      if ((movingLeft && atStart) || (movingRight && atEnd)) {
        return;
      }

      event.preventDefault();
      strip.scrollLeft += movement;
    },
    { passive: false }
  );
});
