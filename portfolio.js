let portfolioProjects = [];
let portfolioCategories = [];
let activeCategory = "all";
let activeProjectId = null;
let portfolioDataPromise = null;

async function getPortfolioData() {
  if (!portfolioDataPromise) {
    portfolioDataPromise = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch("./data/portfolio.json", {
          signal: controller.signal,
          cache: "no-cache"
        });

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();

        if (!data || !Array.isArray(data.projects)) {
          throw new Error("Format data portfolio tidak valid.");
        }

        data.categories = Array.isArray(data.categories)
          ? data.categories
          : [];

        data.projects = data.projects.filter(project => {
          return project &&
            project.id !== undefined &&
            project.id !== null &&
            typeof project.media === "string" &&
            project.media.trim() !== "";
        });

        return data;

      } catch (error) {
        if (error.name === "AbortError") {
          throw new Error("Loading portfolio melewati batas waktu.");
        }

        throw error;

      } finally {
        clearTimeout(timeout);
      }
    })();
  }

  try {
    return await portfolioDataPromise;
  } catch (error) {
    portfolioDataPromise = null;
    throw error;
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function getCategoryName(categoryId) {
  return portfolioCategories.find(
    category => String(category.id) === String(categoryId)
  )?.name || categoryId || "";
}

function getCategoryCount(categoryId) {
  if (categoryId === "all") {
    return portfolioProjects.length;
  }

  return portfolioProjects.filter(
    project => String(project.category) === String(categoryId)
  ).length;
}

function getProjectMedia(project) {
  return String(project.media || "").trim();
}

function getProjectType(project) {
  const media = getProjectMedia(project)
    .split("?")[0]
    .split("#")[0]
    .toLowerCase();

  return media.endsWith(".mp4") ? "video" : "image";
}

function createProjectCard(project) {
  const type = getProjectType(project);
  const media = escapeHTML(getProjectMedia(project));
  const title = escapeHTML(project.title || "Portfolio");
  const description = escapeHTML(project.description || "");
  const category = escapeHTML(getCategoryName(project.category));
  const badge = type === "video" ? "VIDEO" : "IMAGE";

  const mediaHTML = type === "video"
    ? `
      <video
        src="${media}"
        class="pointer-events-none h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
        tabindex="-1"
        aria-label="${title}"
      ></video>
  
      <span class="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
        <span class="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white backdrop-blur-md transition group-hover:scale-110">
          <i data-lucide="play" class="h-7 w-7 fill-white"></i>
        </span>
      </span>
    `
    : `
      <img
        src="${media}"
        alt="${title}"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      >
    `;

  return `
    <article class="group overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-slate-900/90 to-black transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/50">

      <button
        type="button"
        class="portfolio-image-btn relative block aspect-[4/3] w-full cursor-pointer overflow-hidden text-left"
        data-project-id="${escapeHTML(project.id)}"
        aria-label="Lihat ${title}"
      >

        ${mediaHTML}


        <span class="absolute left-3 top-3 z-10 inline-flex items-center rounded-full border border-sky-400/30 bg-sky-950/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 shadow-lg backdrop-blur-md">
          ${category}
        </span>

        <div class="portfolio-info pointer-events-none absolute inset-x-0 bottom-0 z-10 flex min-h-[45%] translate-y-full flex-col justify-end bg-gradient-to-t from-black via-black/85 to-transparent p-5 text-left opacity-0 transition-all duration-500 ease-out">

          <p class="mb-2 text-xs uppercase tracking-wider text-sky-400">
            ${category}
          </p>

          <h3 class="text-xl font-bold text-white">
            ${title}
          </h3>

          <p class="mt-2 text-sm text-gray-300">
            ${description}
          </p>

        </div>

      </button>

    </article>
  `;
}

function updatePortfolioData(data) {
  portfolioProjects = data.projects;
  portfolioCategories = data.categories;
}

async function loadHomePortfolio() {
  const grid = document.getElementById("homePortfolioGrid");

  if (!grid) return;

  try {
    const data = await getPortfolioData();

    updatePortfolioData(data);

    const featuredProjects = portfolioProjects
      .filter(project => project.featured === true)
      .slice(0, 4);

    if (!featuredProjects.length) {
      grid.innerHTML = `
        <p class="col-span-full text-center text-gray-400">
          Belum ada proyek unggulan.
        </p>
      `;

      return;
    }

    grid.innerHTML = featuredProjects
      .map(createProjectCard)
      .join("");

    refreshIcons();

  } catch (error) {
    console.error("Home Portfolio Error:", error);

    grid.innerHTML = `
      <p class="col-span-full text-center text-red-400">
        Gagal memuat portfolio.
      </p>
    `;
  }
}

async function loadPortfolio() {
  const grid = document.getElementById("portfolioGrid");
  const loading = document.getElementById("portfolioLoading");
  const empty = document.getElementById("portfolioEmpty");

  if (!grid) return;

  loading?.classList.remove("hidden");
  empty?.classList.add("hidden");

  try {
    const data = await getPortfolioData();

    updatePortfolioData(data);

    renderFilters();
    renderProjects();

  } catch (error) {
    console.error("Portfolio Error:", error);

    grid.innerHTML = `
      <div class="col-span-full py-12 text-center">

        <div class="mb-4 flex justify-center">
          <i data-lucide="alert-circle" class="h-10 w-10 text-red-400"></i>
        </div>

        <p class="text-red-400">
          Gagal memuat portfolio.
        </p>

        <p class="mt-2 text-sm text-gray-400">
          ${escapeHTML(error.message)}
        </p>

        <button
          type="button"
          id="retryPortfolio"
          class="mt-5 rounded-full bg-sky-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-sky-400"
        >
          Coba Lagi
        </button>

      </div>
    `;

    refreshIcons();

  } finally {
    loading?.classList.add("hidden");
  }
}

function renderFilters() {
  const container = document.getElementById("portfolioFilters");

  if (!container) return;

  const allCategories = [
    {
      id: "all",
      name: "Semua"
    },
    ...portfolioCategories
  ];

  const availableCategories = allCategories.filter(category => {
    return category.id === "all" ||
      getCategoryCount(category.id) > 0;
  });

  if (!availableCategories.some(
    category => String(category.id) === String(activeCategory)
  )) {
    activeCategory = "all";
  }

  container.innerHTML = availableCategories.map(category => {
    const active = String(category.id) === String(activeCategory);
    const count = getCategoryCount(category.id);

    return `
      <button
        type="button"
        data-category="${escapeHTML(category.id)}"
        class="portfolio-filter inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-300 ${
          active
            ? "border-sky-500 bg-sky-500 text-white"
            : "border-white/10 bg-gray-900/80 text-gray-400 hover:border-sky-400 hover:text-white"
        }"
      >

        <span>${escapeHTML(category.name)}</span>

        <span class="inline-flex min-w-5 items-center justify-center rounded-xl px-1.5 py-1 text-[10px] font-bold ${
          active
            ? "bg-white/20 text-white"
            : "bg-sky-400/15 text-cyan-300"
        }">
          ${count}
        </span>

      </button>
    `;
  }).join("");
}

function renderProjects() {
  const grid = document.getElementById("portfolioGrid");
  const empty = document.getElementById("portfolioEmpty");

  if (!grid) return;

  const filteredProjects = activeCategory === "all"
    ? portfolioProjects
    : portfolioProjects.filter(
        project => String(project.category) === String(activeCategory)
      );

  if (!filteredProjects.length) {
    grid.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }

  empty?.classList.add("hidden");

  grid.innerHTML = filteredProjects
    .map(createProjectCard)
    .join("");

  refreshIcons();
}

document.getElementById("portfolioFilters")?.addEventListener(
  "click",
  event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const button = target.closest(".portfolio-filter");

    if (!button) return;

    activeCategory = button.dataset.category;

    renderFilters();
    renderProjects();
  }
);

document.getElementById("portfolioGrid")?.addEventListener(
  "click",
  event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const retryButton = target.closest("#retryPortfolio");

    if (retryButton) {
      loadPortfolio();
      return;
    }

    const button = target.closest(".portfolio-image-btn");

    if (!button) return;

    const project = portfolioProjects.find(
      item => String(item.id) === String(button.dataset.projectId)
    );

    if (!project) return;

    const isActive = button.dataset.active === "true";

    document.querySelectorAll(".portfolio-image-btn").forEach(item => {
      item.dataset.active = "false";

      const info = item.querySelector(".portfolio-info");

      info?.classList.add(
        "translate-y-full",
        "opacity-0"
      );

      info?.classList.remove(
        "translate-y-0",
        "opacity-100"
      );

      item.querySelector("img")?.classList.remove("scale-105");
      item.querySelector("video")?.classList.remove("scale-105");
    });

    if (isActive) {
      openPortfolioModal(project);
      return;
    }

    button.dataset.active = "true";

    button.querySelector(".portfolio-info")?.classList.remove(
      "translate-y-full",
      "opacity-0"
    );

    button.querySelector(".portfolio-info")?.classList.add(
      "translate-y-0",
      "opacity-100"
    );

    button.querySelector("img")?.classList.add("scale-105");
    button.querySelector("video")?.classList.add("scale-105");
  }
);

const portfolioModal = document.getElementById("portfolioModal");
const closePortfolioModal = document.getElementById("closePortfolioModal");
const portfolioModalContent = document.getElementById("portfolioModalContent");

function openPortfolioModal(project) {
  if (!portfolioModal || !portfolioModalContent || !project) return;

  const type = getProjectType(project);
  const media = getProjectMedia(project);

  if (!media) return;

  activeProjectId = project.id;

  portfolioModalContent.innerHTML = "";

  if (type === "video") {
    const video = document.createElement("video");

    video.src = media;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.className = "max-h-[85vh] w-full rounded-xl object-contain";
    video.setAttribute("aria-label", project.title || "Portfolio video");

    portfolioModalContent.appendChild(video);

    video.play().catch(() => {});

  } else {
    const image = document.createElement("img");

    image.src = media;
    image.alt = project.title || "Portfolio Preview";
    image.className = "max-h-[85vh] w-full rounded-xl object-contain";

    portfolioModalContent.appendChild(image);
  }

  portfolioModal.classList.remove("hidden");
  portfolioModal.classList.add("flex");
  portfolioModal.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";

  closePortfolioModal?.focus();
}

function closeModal() {
  if (!portfolioModal) return;

  const video = portfolioModalContent?.querySelector("video");

  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  if (portfolioModalContent) {
    portfolioModalContent.innerHTML = "";
  }

  portfolioModal.classList.add("hidden");
  portfolioModal.classList.remove("flex");
  portfolioModal.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";

  activeProjectId = null;
}

closePortfolioModal?.addEventListener("click", closeModal);

portfolioModal?.addEventListener("click", event => {
  if (event.target === portfolioModal) {
    closeModal();
  }
});

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    portfolioModal &&
    !portfolioModal.classList.contains("hidden")
  ) {
    closeModal();
  }
});

const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

loadHomePortfolio();
loadPortfolio();