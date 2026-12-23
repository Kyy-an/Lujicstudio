document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");

    style.textContent = `
        .reveal-item {
            opacity: 0;
            transform: translateY(35px);
            filter: blur(5px);
            transition:
                opacity 0.7s ease,
                transform 0.7s cubic-bezier(0.22, 1, 0.36, 1),
                filter 0.7s ease;
        }

        .reveal-item.is-visible {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
        }

        @media (prefers-reduced-motion: reduce) {
            .reveal-item {
                opacity: 1;
                transform: none;
                filter: none;
                transition: none;
            }
        }
    `;

    document.head.appendChild(style);

    const selector = [
        ".rounded-3xl",
        ".rounded-2xl",
        "h1",
        "h2",
        "h3",
        "h4",
        "p",
        "img",
        "a",
        "svg",
        ".grid > *"
    ].join(",");

    const visibleSections = new WeakSet();

    function getTargets(section) {
        const elements = [...section.querySelectorAll(selector)];

        return elements.filter(element => {
            return !elements.some(parent => {
                return parent !== element && parent.contains(element);
            });
        });
    }

    function revealElements(elements) {
        elements.forEach((element, index) => {
            element.classList.add("reveal-item");

            setTimeout(() => {
                element.classList.add("is-visible");
            }, index * 120);
        });
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            const section = entry.target;
            const targets = getTargets(section);

            visibleSections.add(section);
            revealElements(targets);

            observer.unobserve(section);
        });
    }, {
        threshold: 0.08,
        rootMargin: "0px 0px -40px 0px"
    });

    document.querySelectorAll("main section").forEach(section => {
        observer.observe(section);
    });

    const portfolioGrid = document.getElementById("homePortfolioGrid");

    if (portfolioGrid) {
        const portfolioObserver = new MutationObserver(() => {
            const section = portfolioGrid.closest("section");

            if (!section || !visibleSections.has(section)) return;

            const newItems = [...portfolioGrid.children].filter(element => {
                return !element.classList.contains("reveal-item");
            });

            revealElements(newItems);
        });

        portfolioObserver.observe(portfolioGrid, {
            childList: true
        });
    }

    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }
});
