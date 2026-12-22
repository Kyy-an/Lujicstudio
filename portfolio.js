let portfolioProjects = [];
let activeCategory = "all";

async function getPortfolioData() {
  const response = await fetch("./data/portfolio.json");

  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }

  const data = await response.json();

  if (!Array.isArray(data.projects)) {
    throw new Error("Data projects tidak valid.");
  }

  return data;
}

function createProjectCard(project) {
  const image = project.thumbnail || project.image || "";

  return `
    <article class="group overflow-hidden rounded-2xl border border-white/10 bg-gray-900/60 transition-all duration-300 hover:border-sky-400/50">
      <button
        type="button"
        class="portfolio-image-btn relative block aspect-[4/3] w-full cursor-pointer overflow-hidden"
        data-project-id="${project.id}"
        aria-label="Lihat informasi ${project.title || "portfolio"}"
      >
        <img
          src="${image}"
          alt="${project.title || "Portfolio"}"
          loading="lazy"
          class="h-full w-full object-cover transition-transform duration-500"
        >
        <div class="portfolio-info pointer-events-none absolute inset-x-0 bottom-0 flex min-h-[45%] translate-y-full flex-col justify-end bg-gradient-to-t from-black via-black/85 to-transparent p-5 text-left opacity-0 transition-all duration-500 ease-out">
          <p class="mb-2 text-xs uppercase tracking-wider text-sky-400">
            ${(project.category || "").replaceAll("-", " ")}
          </p>
          <h3 class="text-xl font-bold text-white">
            ${project.title || ""}
          </h3>
          <p class="mt-2 text-sm text-gray-300">
            ${project.description || ""}
          </p>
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

    const featuredProjects = portfolioProjects
      .filter(project => project.featured === true)
      .slice(0, 3);

    if (featuredProjects.length === 0) {
      grid.innerHTML = `
        <p class="text-gray-400 col-span-full text-center">
          Belum ada proyek unggulan.
        </p>
      `;
      return;
    }

    grid.innerHTML = featuredProjects
      .map(project => createProjectCard(project))
      .join("");

  } catch (error) {
    console.error("Home Portfolio Error:", error);

    grid.innerHTML = `
      <p class="text-red-400 col-span-full text-center">
        Gagal memuat portfolio.
      </p>
    `;
  }
}

async function loadPortfolio() {
  const grid = document.getElementById("portfolioGrid");

  if (!grid) return;

  const loading = document.getElementById("portfolioLoading");

  try {
    const data = await getPortfolioData();

    portfolioProjects = data.projects;

    renderFilters(data.categories || []);
    renderProjects();

  } catch (error) {
    console.error("Portfolio Error:", error);

    grid.innerHTML = `
      <p class="text-red-400 col-span-full text-center">
        Gagal memuat portfolio.
      </p>
    `;

  } finally {
    if (loading) {
      loading.classList.add("hidden");
    }
  }
}

function renderFilters(categories) {
  const container = document.getElementById("portfolioFilters");

  if (!container) return;

  const allCategories = [
    { id: "all", name: "Semua" },
    ...categories
  ];

  container.innerHTML = allCategories.map(category => `
    <button
      type="button"
      data-category="${category.id}"
      class="portfolio-filter px-6 py-3 rounded-xl border border-white/10 text-sm font-medium transition-all duration-300 ${category.id === activeCategory ? "bg-sky-500 text-white border-sky-500" : "bg-gray-900 text-gray-400 hover:text-white hover:border-sky-400"}"
    >
      ${category.name}
    </button>
  `).join("");

  container.querySelectorAll(".portfolio-filter").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;

      container.querySelectorAll(".portfolio-filter").forEach(item => {
        const active = item.dataset.category === activeCategory;

        item.classList.toggle("bg-sky-500", active);
        item.classList.toggle("text-white", active);
        item.classList.toggle("border-sky-500", active);
        item.classList.toggle("bg-gray-900", !active);
        item.classList.toggle("text-gray-400", !active);
      });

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
    : portfolioProjects.filter(
        project => project.category === activeCategory
      );

  if (filteredProjects.length === 0) {
    grid.innerHTML = "";

    if (empty) {
      empty.classList.remove("hidden");
    }

    return;
  }

  if (empty) {
    empty.classList.add("hidden");
  }

  grid.innerHTML = filteredProjects
    .map(project => createProjectCard(project))
    .join("");
}

const portfolioModal = document.getElementById("portfolioModal");
const closePortfolioModal = document.getElementById("closePortfolioModal");

function openPortfolioModal(project) {
  if (!portfolioModal || !project) return;

  const image = document.getElementById("modalPortfolioImage");

  if (!image) return;

  image.src = project.image || project.thumbnail || "";
  image.alt = "Portfolio Preview";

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

  const projectId = Number(button.dataset.projectId);

  const project = portfolioProjects.find(
    item => Number(item.id) === projectId
  );

  if (!project) return;

  const info = button.querySelector(".portfolio-info");
  const image = button.querySelector("img");

  const isActive = button.dataset.active === "true";

  document.querySelectorAll(".portfolio-image-btn").forEach(item => {
    item.dataset.active = "false";

    const itemInfo = item.querySelector(".portfolio-info");
    const itemImage = item.querySelector("img");

    itemInfo.classList.add("translate-y-full", "opacity-0");
    itemInfo.classList.remove("translate-y-0", "opacity-100");
    itemImage.classList.remove("scale-105");
  });

  if (isActive) {
    openPortfolioModal(project);
    return;
  }

  button.dataset.active = "true";

  info.classList.remove("translate-y-full", "opacity-0");
  info.classList.add("translate-y-0", "opacity-100");

  image.classList.add("scale-105");
});

if (closePortfolioModal) {
  closePortfolioModal.addEventListener("click", closeModal);
}

if (portfolioModal) {
  portfolioModal.addEventListener("click", event => {
    if (event.target === portfolioModal) {
      closeModal();
    }
  });
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeModal();
  }
});

loadHomePortfolio();
loadPortfolio();
