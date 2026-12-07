(() => {
  "use strict";

  const systemReduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const motionReduced = () =>
    root.dataset.motion === "reduce" ||
    (root.dataset.motion !== "full" && systemReduceMotion.matches);
  const scrollBehavior = () => (motionReduced() ? "auto" : "smooth");
  const pageNames = {
    home: "Surveying, mapping & geospatial intelligence",
    solutions: "Survey and geospatial solutions",
    akshaa: "Akshaa geospatial intelligence",
    technology: "Our survey methods",
    team: "The Iris Aerial team",
    careers: "Careers at Iris Aerial",
  };
  const pages = [...document.querySelectorAll(".page")];
  const pageLinks = [...document.querySelectorAll("[data-page]")];
  let pageTransition;
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector(".mobile-nav");
  const mainContent = document.querySelector("main");
  const footer = document.querySelector(".site-footer");

  function initHomeCarousel() {
    const carousel = document.querySelector(".home-carousel");
    if (!carousel) return;
    const slides = [...carousel.querySelectorAll(".home-carousel-slide")];
    const dotsContainer = carousel.querySelector(".home-carousel-dots");
    const toggleButton = carousel.querySelector(".home-carousel-toggle");
    const status = carousel.querySelector(".home-carousel-status");
    if (slides.length < 2 || !dotsContainer || !status) return;

    let activeIndex = 0;
    let timer;
    let userPaused = false;
    let onScreen = true;
    const dots = slides.map((slide, index) => {
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
      const dot = document.createElement("button");
      dot.className = "home-carousel-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `Show slide ${index + 1}`);
      dot.addEventListener("click", () => showSlide(index, true));
      dotsContainer.append(dot);
      return dot;
    });

    function showSlide(index, announce = false) {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, dotIndex) => {
        if (dotIndex === activeIndex) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (announce) {
        const heading = slides[activeIndex].querySelector("h2");
        status.textContent = `Slide ${activeIndex + 1} of ${slides.length}: ${heading?.textContent || ""}`;
      }
      restartTimer();
    }

    function updateToggle() {
      if (!toggleButton) return;
      toggleButton.textContent = userPaused ? "Play" : "Pause";
      toggleButton.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow");
      toggleButton.setAttribute("aria-pressed", String(userPaused));
    }

    function restartTimer() {
      clearTimeout(timer);
      if (userPaused || !onScreen || document.hidden) return;
      timer = setTimeout(() => {
        showSlide(activeIndex + 1);
      }, 4000);
    }

    if (toggleButton) {
      toggleButton.addEventListener("click", () => {
        userPaused = !userPaused;
        updateToggle();
        restartTimer();
      });
    }
    carousel.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      showSlide(activeIndex + (event.key === "ArrowRight" ? 1 : -1), true);
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) restartTimer();
      else clearTimeout(timer);
    });
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) restartTimer();
      else clearTimeout(timer);
    });
    observer.observe(carousel);
    showSlide(0);
    updateToggle();
  }
  initHomeCarousel();

  systemReduceMotion.addEventListener("change", () => {
    pageTransition?.cancel();
    pageTransition = null;
  });

  function finishMenuClose(event) {
    if (event.target !== mobileNav || event.animationName !== "menu-close")
      return;
    mobileNav.classList.remove("closing");
    mobileNav.removeEventListener("animationend", finishMenuClose);
  }

  function closeMenu() {
    const wasOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    mobileNav.classList.remove("open");
    mobileNav.classList.remove("closing");
    mobileNav.removeEventListener("animationend", finishMenuClose);
    if (wasOpen && !motionReduced() && matchMedia("(max-width: 1000px)").matches) {
      mobileNav.classList.add("closing");
      mobileNav.addEventListener("animationend", finishMenuClose);
    }
    mobileNav.inert = true;
    mainContent.inert = false;
    footer.inert = false;
    document.body.classList.remove("menu-open");
  }

  function showPage(id, { focus = true, push = true } = {}) {
    if (!Object.hasOwn(pageNames, id)) id = "home";
    const currentPage = pages.find((page) => !page.hidden);
    const pageChanged = currentPage?.id !== id;
    pages.forEach((page) => {
      page.hidden = page.id !== id;
    });
    pageTransition?.cancel();
    pageTransition = null;
    const nextPage = pages.find((page) => page.id === id);
    if (
      pageChanged &&
      !motionReduced() &&
      typeof nextPage.animate === "function"
    ) {
      pageTransition = nextPage.animate(
        [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 620,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }
    pageLinks.forEach((link) => {
      if (link.dataset.page === id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.title = `${pageNames[id]} | Iris Aerial Innovations`;
    document.body.dataset.route = id;
    const openViewer = document.querySelector("#image-viewer[open]");
    if (openViewer) openViewer.close();
    if (push && location.hash !== `#${id}`)
      history.pushState({ page: id }, "", `#${id}`);
    closeMenu();
    if (id === "home") atlas.play();
    else atlas.pause();
    scrollTo({ top: 0, behavior: "instant" });
    if (focus)
      document.querySelector(`#${id} h1`)?.focus({ preventScroll: true });
  }

  pageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      showPage(link.dataset.page);
    });
  });
  window.irisNavigate = showPage;
  window.irisToggleMenu = () => {
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    if (open) {
      closeMenu();
      return;
    }
    mobileNav.removeEventListener("animationend", finishMenuClose);
    mobileNav.classList.remove("closing");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute(
      "aria-label",
      "Close navigation",
    );
    mobileNav.classList.add("open");
    mobileNav.inert = false;
    mainContent.inert = true;
    footer.inert = true;
    document.body.classList.add("menu-open");
  };
  let touchStartY = null;
  document.addEventListener(
    "wheel",
    (event) => {
      if (
        event.deltaY > 0 &&
        menuToggle.getAttribute("aria-expanded") === "true"
      )
        closeMenu();
    },
    { passive: true },
  );
  document.addEventListener(
    "touchstart",
    (event) => {
      if (menuToggle.getAttribute("aria-expanded") === "true")
        touchStartY = event.touches[0]?.clientY ?? null;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchmove",
    (event) => {
      const currentY = event.touches[0]?.clientY;
      if (
        touchStartY !== null &&
        currentY !== undefined &&
        currentY < touchStartY - 8 &&
        menuToggle.getAttribute("aria-expanded") === "true"
      ) {
        touchStartY = null;
        closeMenu();
      }
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    () => {
      touchStartY = null;
    },
    { passive: true },
  );
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menuToggle.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
      menuToggle.focus();
    }
  });
  matchMedia("(min-width: 1001px)").addEventListener("change", (event) => {
    if (event.matches) closeMenu();
  });
  const header = document.querySelector(".site-header");
  const updateHeader = () => {
    header.classList.toggle("scrolled", scrollY > 12);
  };
  let headerFrame = 0;
  addEventListener(
    "scroll",
    () => {
      if (headerFrame) return;
      headerFrame = requestAnimationFrame(() => {
        headerFrame = 0;
        updateHeader();
      });
    },
    { passive: true },
  );
  updateHeader();
  function openHash({ focus = true } = {}) {
    const id = location.hash.slice(1) || "home";
    const target = document.getElementById(id);
    const owner = target?.closest(".page");
    showPage(owner?.id || id, { focus, push: false });
    if (owner && owner.id !== id) scrollToSection(id);
  }
  addEventListener("hashchange", () => openHash());

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const style = getComputedStyle(target);
    if (style.position === "sticky") {
      // A pinned card reports its pinned position, so scrollIntoView would not
      // move. Measure where the card naturally sits and scroll there instead.
      const pin = parseFloat(style.top) || 0;
      target.style.position = "static";
      const top = target.getBoundingClientRect().top + scrollY - pin;
      target.style.position = "";
      scrollTo({ top, behavior: scrollBehavior() });
    } else {
      target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    }
    const heading = target.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  window.irisScrollTo = scrollToSection;
  window.irisOpenContact = (topic) => {
    const email = document.querySelector("#project-email-link");
    email.href = `mailto:info@irisaerial.in?subject=${encodeURIComponent(topic || "Project enquiry for Iris Aerial")}`;
    showPage("home", { focus: false });
    scrollToSection("contact");
  };

  // The field gallery supports manual selection and optional playback. It never autoplays.
  function createGallery({
    itemSelector,
    dotsSelector,
    playSelector,
    progressSelector,
    label,
    delay,
    autoplay = false,
    onChange,
  }) {
    const items = [...document.querySelectorAll(itemSelector)];
    const dotsContainer = document.querySelector(dotsSelector);
    if (!dotsContainer) {
      const heroVideo = document.querySelector(".hero-video");
      return {
        pause: () => heroVideo?.pause(),
        play: () => { heroVideo?.play().catch(() => {}); },
        toggle: () => {
          if (!heroVideo) return;
          if (heroVideo.paused) heroVideo.play().catch(() => {});
          else heroVideo.pause();
        },
        next: () => {},
      };
    }
    const playButton = document.querySelector(playSelector);
    const progress = progressSelector
      ? document.querySelector(progressSelector)
      : null;
    const gallery = dotsContainer.closest(".project-atlas");
    if (progress) progress.style.setProperty("--atlas-delay", `${delay}ms`);
    const announcement = document.createElement("span");
    announcement.className = "visually-hidden";
    announcement.setAttribute("role", "status");
    announcement.setAttribute("aria-live", "polite");
    gallery.append(announcement);
    let current = 0;
    let playing = false;
    let timer;
    const dots = items.map((item, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "atlas-dot";
      dot.setAttribute("aria-label", `Show ${label} ${index + 1}`);
      dot.addEventListener("click", () => {
        pause();
        select(index, true);
      });
      dotsContainer.append(dot);
      return dot;
    });
    function select(index, announce = false) {
      current = (index + items.length) % items.length;
      items.forEach((item, i) => {
        item.classList.toggle("active", i === current);
        item.setAttribute("aria-hidden", String(i !== current));
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === current);
        if (i === current) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      onChange?.(current, items.length);
      if (announce) {
        const caption = items[current].querySelector("figcaption");
        announcement.textContent = `${label} ${current + 1} of ${items.length}. ${caption?.textContent.trim() || ""}`;
      }
    }
    function startTimer() {
      clearInterval(timer);
      timer = setInterval(() => select(current + 1), delay);
      if (progress) {
        progress.classList.remove("running");
        void progress.offsetWidth;
        progress.classList.add("running");
      }
    }
    function stopTimer() {
      clearInterval(timer);
      progress?.classList.remove("running");
    }
    function pause() {
      stopTimer();
      playing = false;
      playButton.textContent = "Play";
      playButton.setAttribute("aria-label", `Play ${label} slideshow`);
      playButton.setAttribute("aria-pressed", "false");
    }
    function play() {
      if (motionReduced() || playing) return;
      playing = true;
      playButton.textContent = "Pause";
      playButton.setAttribute("aria-label", `Pause ${label} slideshow`);
      playButton.setAttribute("aria-pressed", "true");
      startTimer();
    }
    function toggle() {
      if (playing) pause();
      else play();
    }
    // Hovering or tabbing into the gallery holds the current frame.
    ["mouseenter", "focusin"].forEach((type) =>
      gallery.addEventListener(type, () => {
        if (playing) stopTimer();
      }),
    );
    ["mouseleave", "focusout"].forEach((type) =>
      gallery.addEventListener(type, () => {
        if (playing && !gallery.contains(document.activeElement)) startTimer();
      }),
    );
    select(0);
    pause();
    if (autoplay) play();
    gallery.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      pause();
      select(current + (event.key === "ArrowRight" ? 1 : -1), true);
    });
    return {
      pause,
      play,
      toggle,
      next: (delta) => {
        select(current + delta, true);
        if (playing) startTimer();
      },
    };
  }
  const atlas = createGallery({
    itemSelector: ".atlas-frame",
    dotsSelector: ".atlas-dots",
    playSelector: ".atlas-control:nth-of-type(3)",
    progressSelector: ".atlas-progress",
    label: "field image",
    delay: 2500,
    autoplay: true,
    onChange: (index, count) => {
      document.querySelector(".atlas-head span:first-child").textContent =
        `On site · ${index + 1} of ${count}`;
    },
  });
  window.irisAtlas = atlas.next;
  window.irisAtlasPause = atlas.toggle;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) atlas.pause();
    else if (document.body.dataset.route === "home") atlas.play();
  });
  if (document.body.dataset.route === "home" || !document.body.dataset.route) atlas.play();
  systemReduceMotion.addEventListener("change", () => {
    if (motionReduced()) atlas.pause();
    updateHeader();
  });

  const team = [
    ["Nikhil Saini", "Founder & CEO", "nikhil-2026-desk.jpg"],
    ["Deep Kumar", "Co-founder & CTO", "deep-2026-team-portrait.jpeg"],
    [
      "Manjeet Singh Dhillon",
      "(Advisor - Water and irrigation), Retd. IES and former chairman of GFCC.",
      "manjeet_dhillon.png",
    ],
    ["Saumya Verma", "AGM · Business Development", "saumya-2026-portrait-wide.jpg"],
    ["Hitesh Sharma", "Project Manager", "hitesh-2026.jpg"],
    ["Ashish Suhag", "Project Coordinator", "ashish-2026-portrait.jpg"],
    ["Ravi Rai", "Accounts & Finance", "ravi-rai-portrait.png"],
    ["Aditya Raj", "Business Analyst", "adityaraj.png"],
    ["Piyush Gupta", "HOD Akshaa", "piyush-2026-photo.jpg"],
    ["Shivangi Rai", "Accounts & Finance", "shivangi-rai-portrait.jpg"],
    ["Vikash Sorout", "Survey Team", "vikas-2026-portrait.jpg"],
    ["Arko Halder", "UI/UX & content", "arko.jpeg"],
    ["Lakshay Sharma", "AI Team", "lakshay.jpeg"],
    ["Parth Gupta", "AI Team", "parth-2026-headshot.jpg"],
    ["Sahil Pazare", "AI Team", "sahil-2026-headshot.jpg"],
  ];
  const teamGrid = document.querySelector("#team-grid");
  team.forEach(([name, role, photo], index) => {
    const article = document.createElement("article");
    article.className = `person-row${index < 2 ? " person-row-lead" : ""}`;
    if (name === "Aditya Raj") article.classList.add("person-row-aditya");
    if (name === "Ravi Rai") article.classList.add("person-row-ravi");
    const portrait = document.createElement("div");
    portrait.className = "person-portrait";
    const image = document.createElement("img");
    image.src = `assets/team/${photo}`;
    image.alt = name;
    image.loading = "lazy";
    image.width = 240;
    image.height = 300;
    const imageButton = document.createElement("button");
    imageButton.type = "button";
    imageButton.className = "image-open";
    imageButton.setAttribute("aria-label", `Enlarge portrait of ${name}`);
    imageButton.addEventListener("click", () =>
      window.irisPreviewImage(imageButton),
    );
    imageButton.append(image);
    portrait.append(imageButton);
    const copy = document.createElement("div");
    copy.className = "person-copy";
    const heading = document.createElement("h3");
    heading.textContent = name;
    const designation = document.createElement("span");
    designation.className = "member-role";
    designation.textContent = role;
    copy.append(heading, designation);
    article.append(portrait, copy);
    teamGrid.append(article);
  });

  // One native modal owns inspection of photographs and technical source imagery.
  const imageViewer = document.querySelector("#image-viewer");
  const viewerPhoto = document.querySelector("#image-viewer-photo");
  let viewerOpener;
  window.irisPreviewImage = (button) => {
    const image = button.querySelector("img");
    if (!image) return;
    viewerOpener = button;
    viewerPhoto.src = image.currentSrc || image.src;
    viewerPhoto.alt = image.alt;
    viewerPhoto.width = image.naturalWidth || image.width;
    viewerPhoto.height = image.naturalHeight || image.height;
    document.querySelector("#image-viewer-caption").textContent = image.alt;
    imageViewer.classList.toggle("team-photo-viewer", Boolean(button.closest("#team")));
    imageViewer.showModal();
  };
  window.irisCloseImage = () => imageViewer.close();
  imageViewer.addEventListener("click", (event) => {
    if (event.target !== imageViewer) return;
    const bounds = imageViewer.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      imageViewer.close();
  });
  imageViewer.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      imageViewer.querySelector(".image-viewer-close").focus();
    }
  });
  imageViewer.addEventListener("close", () => {
    viewerPhoto.removeAttribute("src");
    if (viewerOpener?.isConnected && !viewerOpener.closest(".page")?.hidden)
      viewerOpener.focus({ preventScroll: true });
  });

  // Team photo albums: the wall's photos (numbered 1-29 in page order) are
  // grouped into collage cards; a card grows into a full album when opened.
  const albumSource = document.querySelector("#crew-photo-source");
  const albumCards = document.querySelector("#crew-albums");
  const albumViewer = document.querySelector("#crew-album-viewer");
  if (albumSource && albumCards && albumViewer) {
    const photos = [...albumSource.querySelectorAll(".album-photo")];
    const albums = [
      { title: "Expo & Conferences", note: "Expos, talks and conferences", photos: [1, 10, 5, 19, 4, 46, 12, 41, 9, 17, 18, 42] },
      { title: "Operations", note: "Out on the ground", photos: [3, 6, 30, 31, 32, 33, 34, 40] },
      { title: "Office Fun", note: "Breaks, games and cake", photos: [2, 13, 20, 48, 49, 50] },
      { title: "Outings", note: "Days away from the desk", photos: [11, 36, 38, 43, 45, 47] },
      { title: "Festivals", note: "Celebrating together", photos: [8, 14, 22, 29, 51, 52] },
      { title: "3rd Anniversary", note: "Celebrating three years together", photos: [53, 25, 26, 27, 28, 44, 54] },
    ];
    const panel = albumViewer.querySelector(".crew-album-panel");
    const grid = albumViewer.querySelector("#crew-album-viewer-grid");
    const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const plural = (n) => `${n} photo${n === 1 ? "" : "s"}`;
    let openCard = null;
    let closing = false;

    albums.forEach((album, index) => {
      const items = album.photos.map((n) => photos[n - 1]).filter(Boolean);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "album-card";
      card.style.setProperty("--card-index", index);
      card.setAttribute("aria-haspopup", "dialog");
      card.setAttribute("aria-label", `Open ${album.title} album, ${plural(items.length)}`);
      const pile = document.createElement("span");
      pile.className = "album-pile";
      pile.dataset.count = Math.min(items.length, 3);
      items.slice(0, 3).reverse().forEach((figure) => {
        const source = figure.querySelector("img");
        const img = document.createElement("img");
        img.src = source.getAttribute("src");
        img.alt = "";
        img.loading = "lazy";
        img.width = source.width;
        img.height = source.height;
        pile.append(img);
      });
      const copy = document.createElement("span");
      copy.className = "album-card-copy";
      copy.innerHTML = `<span class="album-card-title"></span>`;
      copy.querySelector(".album-card-title").textContent = album.title;
      card.append(pile, copy);
      card.addEventListener("click", () => openAlbum(card, album, items));
      albumCards.append(card);
    });

    // Transform that maps the open panel back onto the card it came from.
    const fromCard = (card) => {
      const a = card.getBoundingClientRect();
      const b = panel.getBoundingClientRect();
      return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
    };

    function openAlbum(card, album, items) {
      openCard = card;
      albumViewer.querySelector("#crew-album-viewer-title").textContent = album.title;
      grid.replaceChildren(
        ...items.map((figure, i) => {
          const copy = figure.cloneNode(true);
          copy.style.setProperty("--photo-index", i);
          copy.querySelector("img").loading = "eager";
          return copy;
        }),
      );
      grid.dataset.count = items.length;
      document.documentElement.classList.add("crew-album-open");
      albumViewer.showModal();
      panel.scrollTop = 0;
      if (reduceMotion()) return;
      card.classList.add("is-opening");
      panel.animate(
        [
          { transform: fromCard(card), opacity: 0.4, borderRadius: "14px" },
          { transform: "none", opacity: 1, borderRadius: "18px" },
        ],
        { duration: 560, easing: "cubic-bezier(0.2, 0.85, 0.25, 1)" },
      );
      albumViewer.classList.remove("is-entering");
      void albumViewer.offsetWidth;
      albumViewer.classList.add("is-entering");
    }

    function closeAlbum() {
      if (closing || !albumViewer.open) return;
      const card = openCard;
      const finish = () => {
        closing = false;
        albumViewer.close();
      };
      if (reduceMotion() || !card?.isConnected) return finish();
      closing = true;
      albumViewer.classList.add("is-leaving");
      panel
        .animate(
          [
            { transform: "none", opacity: 1 },
            { transform: fromCard(card), opacity: 0 },
          ],
          { duration: 380, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" },
        )
        .finished.then(finish, finish);
    }

    albumViewer.addEventListener("close", () => {
      albumViewer.classList.remove("is-entering", "is-leaving");
      panel.getAnimations().forEach((animation) => animation.cancel());
      document.documentElement.classList.remove("crew-album-open");
      if (openCard) {
        openCard.classList.remove("is-opening");
        openCard.focus({ preventScroll: true });
      }
      grid.replaceChildren();
    });
    albumViewer.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeAlbum();
    });
    albumViewer.querySelector(".crew-album-close").addEventListener("click", closeAlbum);
    albumViewer.addEventListener("click", (event) => {
      if (event.target === albumViewer) closeAlbum();
    });
  }

  const appPanel = document.querySelector("#application-panel");
  const form = document.querySelector("#application-form");
  const roleInput = document.querySelector("#app-role");
  const roleLabel = document.querySelector("#application-role-label");
  const applyButtons = [...document.querySelectorAll(".apply-button")];
  let activeApplyButton;
  window.irisApply = (button) => {
    activeApplyButton = button;
    appPanel.hidden = false;
    applyButtons.forEach((item) =>
      item.setAttribute("aria-expanded", String(item === button)),
    );
    roleInput.value = button.dataset.role;
    roleLabel.textContent = button.dataset.role;
    document.querySelector("#form-success").hidden = true;
    appPanel.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    document.querySelector("#app-name").focus({ preventScroll: true });
  };
  window.irisCloseApplication = () => {
    appPanel.hidden = true;
    applyButtons.forEach((button) =>
      button.setAttribute("aria-expanded", "false"),
    );
    activeApplyButton?.focus();
  };

  const resume = document.querySelector("#resume");
  const uploadZone = document.querySelector("#upload-zone");
  const fileSummary = document.querySelector("#file-summary");
  const fileName = document.querySelector("#file-name");
  const resumeError = document.querySelector("#resume-error");
  let selectedFile = null;
  function validateFile(file) {
    if (!file) return "Add your resume in PDF, DOC, or DOCX format.";
    if (!/\.(pdf|doc|docx)$/i.test(file.name))
      return "Choose a PDF, DOC, or DOCX file.";
    if (file.size === 0) return "The selected file is empty.";
    if (file.size > 5 * 1024 * 1024)
      return "The resume must be no larger than 5 MB.";
    return "";
  }
  function setFile(file) {
    const error = validateFile(file);
    resumeError.textContent = error;
    resume.setAttribute("aria-invalid", String(Boolean(error)));
    selectedFile = error ? null : file;
    fileSummary.hidden = Boolean(error);
    if (error) {
      resume.value = "";
      return;
    }
    fileName.textContent = `${file.name} · ${Math.max(1, Math.round(file.size / 1024))} KB`;
    document.querySelector("#form-success").hidden = true;
  }
  resume.addEventListener("change", () => setFile(resume.files[0]));
  ["dragenter", "dragover"].forEach((type) =>
    uploadZone.addEventListener(type, (event) => {
      event.preventDefault();
      uploadZone.classList.add("dragging");
    }),
  );
  ["dragleave", "drop"].forEach((type) =>
    uploadZone.addEventListener(type, (event) => {
      event.preventDefault();
      uploadZone.classList.remove("dragging");
    }),
  );
  uploadZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer.files[0];
    if (file) setFile(file);
  });
  window.irisRemoveFile = () => {
    selectedFile = null;
    resume.value = "";
    fileSummary.hidden = true;
    resumeError.textContent = "";
    resume.removeAttribute("aria-invalid");
    document.querySelector("#form-success").hidden = true;
    resume.focus();
  };

  const rules = {
    "app-name": (value) =>
      value.trim().length >= 2 ? "" : "Enter your full name.",
    "app-email": (value) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
        ? ""
        : "Enter a valid email address.",
    "app-phone": (value) =>
      value.replace(/\D/g, "").length >= 8 ? "" : "Enter a valid phone number.",
    "app-address": (value) =>
      value.trim().length >= 2 ? "" : "Enter your current city.",
    "app-note": (value) =>
      value.trim() ? "" : "Tell us what you would like to build here.",
    "app-link": (value) =>
      !value.trim() || /^https?:\/\//i.test(value.trim())
        ? ""
        : "Use a complete link beginning with http:// or https://.",
  };
  function validateField(field) {
    const error = rules[field.id](field.value);
    const errorNode = document.getElementById(
      `${field.id.replace("app-", "")}-error`,
    );
    errorNode.textContent = error;
    field.setAttribute("aria-invalid", String(Boolean(error)));
    return !error;
  }
  Object.keys(rules).forEach((id) => {
    const field = document.getElementById(id);
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
    });
  });
  form.addEventListener("input", () => {
    document.querySelector("#form-success").hidden = true;
  });
  form.querySelectorAll("textarea").forEach((textarea) => {
    textarea.addEventListener("input", () => {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight + 2}px`;
    });
  });
  const toast = document.querySelector("#toast");
  let toastTimer;
  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("show");
    toastTimer = setTimeout(() => toast.classList.remove("show"), 5000);
  }
  let openingDraft = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (openingDraft) return;
    const fields = Object.keys(rules).map((id) => document.getElementById(id));
    const fieldsValid = fields.map(validateField).every(Boolean);
    const fileError = validateFile(selectedFile);
    resumeError.textContent = fileError;
    resume.setAttribute("aria-invalid", String(Boolean(fileError)));
    if (!fieldsValid || fileError) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      firstInvalid?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "center",
      });
      return;
    }
    const value = (id) => document.getElementById(id).value.trim();
    const subject = `Application — ${value("app-role")} — ${value("app-name")}`;
    const body = [
      "Hello Iris Aerial careers team,",
      "",
      `I would like to apply for ${value("app-role")}.`,
      "",
      `Name: ${value("app-name")}`,
      `Email: ${value("app-email")}`,
      `Phone: ${value("app-phone")}`,
      `Current city: ${value("app-address")}`,
      value("app-link") ? `LinkedIn / portfolio: ${value("app-link")}` : "",
      value("app-note")
        ? `What I would like to build at Iris Aerial: ${value("app-note")}`
        : "",
      "",
      `Resume selected on the website: ${selectedFile.name}`,
      "Please attach the résumé file to this email before sending.",
    ].join("\n");
    const mailLink = `mailto:careers@irisaerial.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.querySelector("#career-email-fallback").href = mailLink;
    const success = document.querySelector("#form-success");
    success.hidden = false;
    success.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
    showToast(
      "Your application email is ready. Attach your résumé before sending.",
    );
    const submit = form.querySelector('[type="submit"]');
    openingDraft = true;
    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    setTimeout(() => {
      window.location.href = mailLink;
    }, 120);
    setTimeout(() => {
      openingDraft = false;
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
    }, 1200);
  });

  document.querySelector("#year").textContent = new Date().getFullYear();
  openHash({ focus: false });
})();
