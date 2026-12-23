let portfolioProjects = [];
let portfolioCategories = [];
let activeCategory = "all";

async function getPortfolioData() {
  const response = await fetch("./data/portfolio.json");
  if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.projects)) throw new Error("Data projects tidak valid.");
  return data;
}

function getCategoryName(categoryId) {
  return portfolioCategories.find(category => String(category.id) === String(categoryId))?.name || categoryId || "";
}

function getCategoryCount(categoryId) {
  if (categoryId === "all") return portfolioProjects.length;
  return portfolioProjects.filter(project => String(project.category) === String(categoryId)).length;
}

function createProjectCard(project) {
  const image = project.thumbnail || project.image || "";
  const category = getCategoryName(project.category);

  return `
    <article class="group overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-slate-900/90 to-black transition-all duration-300 hover:border-sky-400/50">
      <button type="button" class="portfolio-image-btn relative block aspect-[4/3] w-full cursor-pointer overflow-hidden" data-project-id="${project.id}" aria-label="Lihat informasi ${project.title || "portfolio"}">
        <img src="${image}" alt="${project.title || "Portfolio"}" loading="lazy" class="h-full w-full object-cover transition-transform duration-500">
        <span class="absolute left-3 top-3 z-10 inline-flex items-center rounded-full border border-sky-400/30 bg-sky-950/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 shadow-lg backdrop-blur-md">${category}</span>
        <div class="portfolio-info pointer-events-none absolute inset-x-0 bottom-0 flex min-h-[45%] translate-y-full flex-col justify-end bg-gradient-to-t from-black via-black/85 to-transparent p-5 text-left opacity-0 transition-all duration-500 ease-out">
          <p class="mb-2 text-xs uppercase tracking-wider text-sky-400">${category}</p>
          <h3 class="text-xl font-bold text-white">${project.title || ""}</h3>
          <p class="mt-2 text-sm text-gray-300">${project.description || ""}</p>
        </div>
      </button>
    </article>
  `;
}

async function loadHomePortfolio() {
  const grid = document.getElementById("homePortfolioGrid");
  if (!grid) return;

  try {
    const data = await getPortfolioData();
    portfolioProjects = data.projects;
    portfolioCategories = data.categories || [];

    const featuredProjects = portfolioProjects.filter(project => project.featured === true).slice(0, 3);

    if (!featuredProjects.length) {
      grid.innerHTML = `<p class="col-span-full text-center text-gray-400">Belum ada proyek unggulan.</p>`;
      return;
    }

    grid.innerHTML = featuredProjects.map(createProjectCard).join("");
  } catch (error) {
    console.error("Home Portfolio Error:", error);
    grid.innerHTML = `<p class="col-span-full text-center text-red-400">Gagal memuat portfolio.</p>`;
  }
}

async function loadPortfolio() {
  const grid = document.getElementById("portfolioGrid");
  if (!grid) return;

  const loading = document.getElementById("portfolioLoading");

  try {
    const data = await getPortfolioData();
    portfolioProjects = data.projects;
    portfolioCategories = data.categories || [];

    renderFilters();
    renderProjects();
  } catch (error) {
    console.error("Portfolio Error:", error);
    grid.innerHTML = `<p class="col-span-full text-center text-red-400">Gagal memuat portfolio.</p>`;
  } finally {
    loading?.classList.add("hidden");
  }
}

function renderFilters() {
  const container = document.getElementById("portfolioFilters");
  if (!container) return;

  const allCategories = [
    { id: "all", name: "Semua" },
    ...portfolioCategories
  ];

  const availableCategories = allCategories.filter(category => {
    return category.id === "all" || getCategoryCount(category.id) > 0;
  });

  if (!availableCategories.some(category => String(category.id) === String(activeCategory))) {
    activeCategory = "all";
  }

  container.innerHTML = availableCategories.map(category => {
    const active = String(category.id) === String(activeCategory);
    const count = getCategoryCount(category.id);

    return `
      <button type="button" data-category="${category.id}" class="portfolio-filter inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-300 ${active ? "border-sky-500 bg-sky-500 text-white" : "border-white/10 bg-gray-900/80 text-gray-400 hover:border-sky-400 hover:text-white"}">
        <span>${category.name}</span>
        <span class="inline-flex min-w-5 items-center justify-center rounded-xl px-1.5 py-1 text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-sky-400/15 text-cyan-300"}">${count}</span>
      </button>
    `;
  }).join("");

  container.querySelectorAll(".portfolio-filter").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderFilters();
      renderProjects();
    });
  });
}

function renderProjects() {
  const grid = document.getElementById("portfolioGrid");
  const empty = document.getElementById("portfolioEmpty");
  if (!grid) return;

  const filteredProjects = activeCategory === "all"
    ? portfolioProjects
    : portfolioProjects.filter(project => String(project.category) === String(activeCategory));

  if (!filteredProjects.length) {
    grid.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }

  empty?.classList.add("hidden");
  grid.innerHTML = filteredProjects.map(createProjectCard).join("");
}

const portfolioModal = document.getElementById("portfolioModal");
const closePortfolioModal = document.getElementById("closePortfolioModal");

function openPortfolioModal(project) {
  if (!portfolioModal || !project) return;

  const image = document.getElementById("modalPortfolioImage");
  if (!image) return;

  image.src = project.image || project.thumbnail || "";
  image.alt = project.title || "Portfolio Preview";
  portfolioModal.classList.remove("hidden");
  portfolioModal.classList.add("flex");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  if (!portfolioModal) return;

  portfolioModal.classList.add("hidden");
  portfolioModal.classList.remove("flex");
  document.body.style.overflow = "";
}

document.addEventListener("click", event => {
  const button = event.target.closest(".portfolio-image-btn");
  if (!button) return;

  const project = portfolioProjects.find(item => String(item.id) === String(button.dataset.projectId));
  if (!project) return;

  const info = button.querySelector(".portfolio-info");
  const image = button.querySelector("img");
  const isActive = button.dataset.active === "true";

  document.querySelectorAll(".portfolio-image-btn").forEach(item => {
    item.dataset.active = "false";
    item.querySelector(".portfolio-info")?.classList.add("translate-y-full", "opacity-0");
    item.querySelector(".portfolio-info")?.classList.remove("translate-y-0", "opacity-100");
    item.querySelector("img")?.classList.remove("scale-105");
  });

  if (isActive) {
    openPortfolioModal(project);
    return;
  }

  button.dataset.active = "true";
  info?.classList.remove("translate-y-full", "opacity-0");
  info?.classList.add("translate-y-0", "opacity-100");
  image?.classList.add("scale-105");
});

closePortfolioModal?.addEventListener("click", closeModal);

portfolioModal?.addEventListener("click", event => {
  if (event.target === portfolioModal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

loadHomePortfolio();
loadPortfolio();
