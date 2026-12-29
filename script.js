const data = {
    Produk: [
        "./assets/poster-produk1.webp",
        "./assets/poster-produk2.webp",
        "./assets/poster-produk3.webp",
        "./assets/Feed-1.webp",
        "./assets/Feed-2.webp",
        "./assets/Feed-3.webp",
        "./assets/dibikinin 1.webp",
        "./assets/dibikinin 2.webp"
    ],

    Poster: [
        "./assets/poster1.webp",
        "./assets/poster2.webp",
        "./assets/poster3.webp",
        "./assets/posteralek.webp",
        "./assets/feed ig.webp"
    ],

    Clothing: [
        "./assets/clothing1.webp",
        "./assets/clothing2.webp",
        "./assets/clothing3.webp"
    ],

    Thumbnail: [
        "./assets/thumbnail1.webp",
        "./assets/thumbnail2.webp"
    ],

    Banner: [
        "./assets/banner.webp"
    ]
};

const tabs = document.getElementById("tabs");
const track = document.getElementById("track");
const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const isMobilePortfolio = window.matchMedia("(max-width:768px)").matches;

let currentIndex = 0;
const allSlides = [];

/* Gabungkan semua gambar */
Object.keys(data).forEach(category => {
    data[category].forEach(src => {
        allSlides.push({ category, src });
    });
});

/* Buat tombol kategori */
if (tabs) {
    const tabFrag = document.createDocumentFragment();
    Object.keys(data).forEach(category => {
        const button = document.createElement("button");
        button.className = "tab-btn";
        button.textContent = category;

        button.onclick = () => {
            currentIndex = allSlides.findIndex(item => item.category === category);
            if (isMobilePortfolio) {
                scrollToSlideMobile(currentIndex);
                updateActiveTab();
            } else {
                renderSlides();
            }
        };

        tabFrag.appendChild(button);
    });
    tabs.appendChild(tabFrag);
}

/* Buat semua slide dalam satu DocumentFragment */
const slideImgs = [];
if (track) {
    const slideFrag = document.createDocumentFragment();
    allSlides.forEach((item, idx) => {
        const slide = document.createElement("div");
        slide.className = "slide";
        const img = document.createElement("img");
        img.alt = `${item.category} portfolio ${idx + 1}`;
        img.width = 340;
        img.height = 460;
        img.decoding = "async";
        img.loading = "lazy";

        if (isMobilePortfolio) {
            img.src = item.src;
        } else {
            img.dataset.src = item.src;
        }

        slide.appendChild(img);
        slideFrag.appendChild(slide);
        slideImgs.push(img);
    });
    track.appendChild(slideFrag);
}

const originalSlideEls = track ? Array.from(track.children) : [];
const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));

function hydrateDesktopSlide(index) {
    const len = slideImgs.length;
    if (!len) return;
    const wrapped = ((index % len) + len) % len;
    const img = slideImgs[wrapped];
    if (img && !img.getAttribute("src") && img.dataset.src) {
        img.src = img.dataset.src;
    }
}

function updateActiveTab() {
    if (!allSlides[currentIndex]) return;
    const activeCategory = allSlides[currentIndex].category;
    tabButtons.forEach(button => {
        button.classList.toggle("active", button.textContent === activeCategory);
    });
}

function renderSlides() {
    const total = originalSlideEls.length;
    if (!total) return;

    const prevIdx = (currentIndex - 1 + total) % total;
    const nextIdx = (currentIndex + 1) % total;

    // Hydrate active + immediate neighbors + 1 lookahead buffer only
    hydrateDesktopSlide(currentIndex);
    hydrateDesktopSlide(prevIdx);
    hydrateDesktopSlide(nextIdx);
    hydrateDesktopSlide(currentIndex + 2);

    originalSlideEls.forEach((slide, index) => {
        slide.className = "slide";
        if (index === currentIndex) {
            slide.classList.add("active");
        } else if (index === prevIdx) {
            slide.classList.add("prev");
        } else if (index === nextIdx) {
            slide.classList.add("next");
        }
    });
    updateActiveTab();
}

function move(direction) {
    if (!allSlides.length) return;
    currentIndex = (currentIndex + direction + allSlides.length) % allSlides.length;
    renderSlides();
}
window.move = move;

/* ========================= */
/* PORTFOLIO - MOBILE GALLERY */
/* ========================= */

let mobileSlideCenters = [];
function cacheMobileSlideCenters() {
    mobileSlideCenters = originalSlideEls.map(
        slide => slide.offsetLeft + slide.offsetWidth / 2
    );
}

function scrollToSlideMobile(index) {
    const carouselEl = document.querySelector(".carousel-container");
    const target = originalSlideEls[index];
    if (!carouselEl || !target) return;

    carouselEl.scrollTo({
        left: target.offsetLeft - 14,
        behavior: "smooth"
    });
}

function initMobilePortfolioGallery() {
    const carouselEl = document.querySelector(".carousel-container");
    const hint = document.getElementById("portfolioScrollHint");
    if (!carouselEl) return;

    cacheMobileSlideCenters();
    window.addEventListener("resize", cacheMobileSlideCenters, { passive: true });

    let scrollTicking = false;
    carouselEl.addEventListener("scroll", () => {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
            scrollTicking = false;
            if (hint) {
                hint.classList.toggle("hide", carouselEl.scrollLeft > 10);
            }
            updateMobileActiveTabFromScroll(carouselEl);
        });
    }, { passive: true });
}

function updateMobileActiveTabFromScroll(carouselEl) {
    if (!mobileSlideCenters.length) cacheMobileSlideCenters();
    const containerCenter = carouselEl.scrollLeft + carouselEl.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Infinity;

    for (let i = 0; i < mobileSlideCenters.length; i++) {
        const distance = Math.abs(mobileSlideCenters[i] - containerCenter);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = i;
        }
    }

    if (closestIndex !== currentIndex) {
        currentIndex = closestIndex;
        updateActiveTab();
    }
}

/* ========================= */
/* LIGHTBOX GAMBAR */
/* ========================= */

function openPortfolioLightbox(src, alt) {
    const overlay = document.createElement("div");
    overlay.className = "portfolio-lightbox";
    overlay.innerHTML = `
        <button class="portfolio-lightbox-close" aria-label="Tutup">&times;</button>
        <img src="${src}" alt="${alt || ""}" decoding="async">
    `;

    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    requestAnimationFrame(() => overlay.classList.add("show"));

    function closeLightbox() {
        overlay.classList.remove("show");
        document.body.style.overflow = "";
        setTimeout(() => overlay.remove(), 250);
        document.removeEventListener("keydown", onKey);
    }

    function onKey(e) {
        if (e.key === "Escape") closeLightbox();
    }

    overlay.addEventListener("click", (e) => {
        if (e.target === overlay || e.target.classList.contains("portfolio-lightbox-close")) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", onKey);
}

track?.addEventListener("click", (e) => {
    const img = e.target.closest("img");
    if (img && img.src) openPortfolioLightbox(img.src, img.alt);
});

/* Jalankan fungsi sesuai ukuran layar */
let portfolioInView = false;
if (isMobilePortfolio) {
    initMobilePortfolioGallery();
    updateActiveTab();
} else {
    renderSlides();
    setInterval(() => {
        if (portfolioInView && !document.hidden) {
            move(1);
        }
    }, 5000);
}

/* Pricing CTA scroll to payment */
document.querySelectorAll(".btn").forEach(button => {
    button.addEventListener("click", () => {
        document.getElementById("payment")?.scrollIntoView({ behavior: "smooth" });
    });
});

/* ========================= */
/* UNIFIED PASSIVE SCROLL HANDLER */
/* (Sticky Navbar + Progress Bar + Active Section Link) */
/* ========================= */

const stickyNavbar = document.querySelector(".sticky-navbar");
const progressFill = document.querySelector(".scroll-progress-fill");
const sections = Array.from(document.querySelectorAll("section[id]"));
const navLinks = Array.from(document.querySelectorAll(".nav-links a"));

const heroElCached = document.getElementById("hero");
let cachedHeroThreshold = Math.max(460, window.innerHeight * 0.78);
let hideTimer = null;
let cachedMaxScroll = 1;
let cachedSectionOffsets = [];
let activeSectionId = "";

function updateLayoutMetrics() {
    cachedMaxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
    );
    cachedHeroThreshold = heroElCached
        ? Math.max(460, heroElCached.offsetHeight - 160)
        : Math.max(460, window.innerHeight * 0.78);
    cachedSectionOffsets = sections.map(section => ({
        id: section.id,
        top: section.offsetTop - 140
    }));
}

updateLayoutMetrics();
window.addEventListener("resize", updateLayoutMetrics, { passive: true });
window.addEventListener("load", updateLayoutMetrics, { passive: true });
window.addEventListener("immszkyy:intro-done", updateLayoutMetrics, { passive: true });
setTimeout(updateLayoutMetrics, 350);

let scrollRafPending = false;
function onScrollFrame() {
    scrollRafPending = false;
    const scrollY = window.scrollY;

    // 1. Sticky Navbar visibility (only after scrolling past the Elias hero)
    if (stickyNavbar) {
        if (scrollY > cachedHeroThreshold) {
            stickyNavbar.classList.remove("hide");
            stickyNavbar.classList.add("show");
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => stickyNavbar.classList.add("hide"), 1400);
        } else {
            clearTimeout(hideTimer);
            stickyNavbar.classList.remove("show", "hide");
        }
    }

    // 2. Scroll Progress Bar (GPU scaleX, 0 reflow)
    if (progressFill) {
        const ratio = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));
        progressFill.style.transform = `scaleX(${ratio})`;
    }

    // 3. Active Navigation Link
    let current = "";
    for (let i = 0; i < cachedSectionOffsets.length; i++) {
        if (scrollY >= cachedSectionOffsets[i].top) {
            current = cachedSectionOffsets[i].id;
        }
    }
    if (current !== activeSectionId) {
        activeSectionId = current;
        const targetHref = "#" + current;
        navLinks.forEach(link => {
            link.classList.toggle("active-link", link.getAttribute("href") === targetHref);
        });
    }
}

window.addEventListener("scroll", () => {
    if (!scrollRafPending) {
        scrollRafPending = true;
        requestAnimationFrame(onScrollFrame);
    }
}, { passive: true });

/* ========================= */
/* SCROLL REVEAL */
/* ========================= */

const reveals = document.querySelectorAll(".reveal,.reveal-left,.reveal-right,.reveal-scale");
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("show");
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
reveals.forEach(el => revealObserver.observe(el));

/* ========================= */
/* OFF-SCREEN ANIMATION LIFECYCLE PAUSING */
/* ========================= */

const animatedSections = document.querySelectorAll("#portfolio, #prices, #payment");
if ("IntersectionObserver" in window) {
    const sectionAnimObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const visible = entry.isIntersecting;
            entry.target.dataset.animPaused = visible ? "false" : "true";
            if (entry.target.id === "portfolio") {
                portfolioInView = visible;
            }
        });
    }, { rootMargin: "150px 0px" });

    animatedSections.forEach(sec => {
        sec.dataset.animPaused = "true";
        sectionAnimObserver.observe(sec);
    });
}

document.addEventListener("visibilitychange", () => {
    document.body.classList.toggle("tab-hidden", document.hidden);
});

/* ========================= */
/* DESKTOP-ONLY POINTER EFFECTS */
/* (Skipped entirely on touch/mobile devices; rAF pauses when idle) */
/* ========================= */

if (isFinePointer) {
    /* Mouse Glow + Custom Cursor unified rAF loop */
    const mouseGlow = document.querySelector(".mouse-glow");
    const cursorDot = document.querySelector(".cursor-dot");
    const cursorRing = document.querySelector(".cursor-ring");
    const cursorText = document.querySelector(".cursor-text");

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let glowX = targetX, glowY = targetY;
    let ringX = targetX, ringY = targetY;
    let pointerRafId = null;

    function animatePointer() {
        pointerRafId = null;
        if (document.hidden) return;

        let needsMore = false;

        if (cursorRing) {
            const drx = targetX - ringX;
            const dry = targetY - ringY;
            ringX += drx * 0.22;
            ringY += dry * 0.22;
            cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
            if (Math.abs(drx) > 0.2 || Math.abs(dry) > 0.2) needsMore = true;
        }

        if (needsMore) {
            pointerRafId = requestAnimationFrame(animatePointer);
        }
    }

    let cachedEliasEl = null;
    let lastInHero = false;
    let eliasCheckAt = 0;

    document.addEventListener("mousemove", (e) => {
        const targetEl = e.target instanceof Element ? e.target : null;
        const overTopOverlay = Boolean(
            targetEl?.closest("#tubelight-nav-root, .v4-indicator, .v3-intro-overlay, #intro")
        );
        let inHero = false;
        if (!overTopOverlay) {
            inHero = Boolean(targetEl?.closest('[data-slot="elias"]'));
            if (!inHero) {
                const now = e.timeStamp;
                if (!cachedEliasEl || !cachedEliasEl.isConnected) {
                    cachedEliasEl = document.querySelector('[data-slot="elias"]');
                }
                if (cachedEliasEl && now - eliasCheckAt > 120) {
                    eliasCheckAt = now;
                    const r = cachedEliasEl.getBoundingClientRect();
                    inHero = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
                } else {
                    inHero = lastInHero;
                }
            }
        }
        if (inHero !== lastInHero) {
            lastInHero = inHero;
            document.body.classList.toggle("in-elias-hero", inHero);
        }

        targetX = e.clientX;
        targetY = e.clientY;
        if (cursorDot) {
            cursorDot.style.transform = `translate3d(${targetX - 1.5}px, ${targetY - 1.5}px, 0)`;
        }
        if (!inHero && !pointerRafId) {
            pointerRafId = requestAnimationFrame(animatePointer);
        }
    }, { passive: true });

    /* Cursor Hover Effect (delegated so dynamically mounted navbar & Skip Intro buttons work) */
    const hoverSelector = "a, button, .btn, .cta-button, .contact-btn, .nav-links a";
    document.addEventListener("pointerover", (e) => {
        const t = e.target instanceof Element ? e.target : null;
        if (t?.closest(hoverSelector)) {
            cursorRing?.classList.add("active");
            if (cursorText) cursorText.textContent = "";
        }
    }, { passive: true });
    document.addEventListener("pointerout", (e) => {
        const t = e.target instanceof Element ? e.target : null;
        const related = e.relatedTarget instanceof Element ? e.relatedTarget : null;
        if (t?.closest(hoverSelector) && !related?.closest(hoverSelector)) {
            cursorRing?.classList.remove("active");
            if (cursorText) cursorText.textContent = "";
        }
    }, { passive: true });

    /* Parallax Card Effect (cached rect on mouseenter + rAF) */
    document.querySelectorAll(".card").forEach(card => {
        let rect = null;
        let cardRaf = null;
        let cx = 0, cy = 0;

        card.addEventListener("mouseenter", () => {
            rect = card.getBoundingClientRect();
        });
        card.addEventListener("mousemove", (e) => {
            if (!rect) rect = card.getBoundingClientRect();
            cx = (e.clientX - rect.left) / rect.width - 0.5;
            cy = (e.clientY - rect.top) / rect.height - 0.5;
            if (!cardRaf) {
                cardRaf = requestAnimationFrame(() => {
                    cardRaf = null;
                    card.style.transform = `perspective(1000px) rotateY(${cx * 10}deg) rotateX(${cy * -10}deg) scale(1.02)`;
                });
            }
        }, { passive: true });
        card.addEventListener("mouseleave", () => {
            rect = null;
            if (cardRaf) { cancelAnimationFrame(cardRaf); cardRaf = null; }
            card.style.transform = "";
        });
    });

    /* Magnetic Button Effect (cached rect on mouseenter + rAF) */
    document.querySelectorAll(".btn, .cta-button").forEach(btn => {
        let rect = null;
        let btnRaf = null;
        let bx = 0, by = 0;

        btn.addEventListener("mouseenter", () => {
            rect = btn.getBoundingClientRect();
        });
        btn.addEventListener("mousemove", (e) => {
            if (!rect) rect = btn.getBoundingClientRect();
            bx = (e.clientX - rect.left) - rect.width / 2;
            by = (e.clientY - rect.top) - rect.height / 2;
            if (!btnRaf) {
                btnRaf = requestAnimationFrame(() => {
                    btnRaf = null;
                    btn.style.transform = `translate3d(${bx * 0.2}px, ${by * 0.2}px, 0)`;
                });
            }
        }, { passive: true });
        btn.addEventListener("mouseleave", () => {
            rect = null;
            if (btnRaf) { cancelAnimationFrame(btnRaf); btnRaf = null; }
            btn.style.transform = "";
        });
    });
}

/* Tombol Menu Mobile */
const mobileBtn = document.querySelector(".mobile-menu-btn");
const mainNav = document.getElementById("mainNav");
mobileBtn?.addEventListener("click", () => {
    mainNav?.classList.toggle("show");
});

/* Tombol Menu di Sticky Navbar */
const stickyMenuBtn = document.getElementById("stickyMenuBtn");
stickyMenuBtn?.addEventListener("click", () => {
    document.getElementById("hero")?.scrollIntoView({ behavior: "smooth" });
});
