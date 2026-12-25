(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // ---------- Scroll to top ----------
        var scrollTop = document.getElementById("scrollTop");
        if (scrollTop) {
            var toggleScrollTop = function () {
                scrollTop.classList.toggle("show", window.scrollY > 300);
            };
            toggleScrollTop();
            window.addEventListener("scroll", toggleScrollTop, { passive: true });
        }

        // ---------- Theme toggle ----------
        var themeToggle = document.getElementById("themeToggle");
        if (themeToggle) {
            var themeIcon = themeToggle.querySelector("i");

            function refreshThemeIcon() {
                var dark = document.documentElement.getAttribute("data-bs-theme") === "dark";
                if (themeIcon) {
                    themeIcon.className = dark ? "fa fa-sun-o" : "fa fa-moon-o";
                }
                var nextLabel = dark ? "Switch to light mode" : "Switch to dark mode";
                themeToggle.setAttribute("aria-label", nextLabel);
                themeToggle.setAttribute("title", nextLabel);
                themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
            }

            refreshThemeIcon();
            themeToggle.addEventListener("click", function () {
                var next = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
                document.documentElement.setAttribute("data-bs-theme", next);
                try { localStorage.setItem("theme", next); } catch (e) { /* storage unavailable */ }
                refreshThemeIcon();
            });
        }

        // ---------- Mobile navbar ----------
        var collapse = document.getElementById("navbarResponsive");
        var toggler = document.querySelector("#mainNav .navbar-toggler");

        if (collapse && toggler) {
            var icon = toggler.querySelector("i");

            function setOpen(open) {
                if (icon) {
                    icon.className = open ? "fa fa-close" : "fa fa-bars";
                }
                toggler.setAttribute("aria-expanded", open ? "true" : "false");
                document.body.classList.toggle("nav-open", open);
            }

            collapse.addEventListener("show.bs.collapse", function () { setOpen(true); });
            collapse.addEventListener("hide.bs.collapse", function () { setOpen(false); });
            collapse.addEventListener("hidden.bs.collapse", function () { setOpen(false); });

            collapse.querySelectorAll("a.nav-link").forEach(function (link) {
                link.addEventListener("click", function () {
                    if (collapse.classList.contains("show") && window.bootstrap) {
                        var bsCollapse = window.bootstrap.Collapse.getInstance(collapse);
                        if (bsCollapse) {
                            bsCollapse.hide();
                        }
                    }
                });
            });
        }

        // ---------- Writing carousel (accessible, reduced-motion aware) ----------
        var carouselEl = document.getElementById("writingCarousel");
        if (carouselEl && window.bootstrap) {
            var pauseBtn = document.getElementById("writingPause");
            var pauseIcon = pauseBtn ? pauseBtn.querySelector("i") : null;
            var userPaused = reduceMotion;
            var isPlaying = false;

            var carousel = window.bootstrap.Carousel.getOrCreateInstance(carouselEl, {
                interval: 5000,
                ride: false,
                touch: true,
                pause: "hover"
            });

            function updatePauseButton() {
                if (!pauseBtn) { return; }
                var label = userPaused ? "Play automatic slide rotation" : "Pause automatic slide rotation";
                pauseBtn.setAttribute("aria-label", label);
                pauseBtn.setAttribute("title", label);
                pauseBtn.setAttribute("aria-pressed", userPaused ? "true" : "false");
                if (pauseIcon) {
                    pauseIcon.className = userPaused ? "fa fa-play" : "fa fa-pause";
                }
            }

            function play() {
                if (isPlaying) { return; }
                carousel.cycle();
                isPlaying = true;
            }

            function pause() {
                if (!isPlaying) { return; }
                carousel.pause();
                isPlaying = false;
            }

            updatePauseButton();
            if (!reduceMotion) {
                play();
            }

            if (pauseBtn) {
                pauseBtn.addEventListener("click", function () {
                    userPaused = !userPaused;
                    if (userPaused) {
                        pause();
                    } else {
                        play();
                    }
                    updatePauseButton();
                });
            }

            // Pause while keyboard focus is inside the carousel, resume afterward.
            carouselEl.addEventListener("focusin", function () { pause(); });
            carouselEl.addEventListener("focusout", function (event) {
                if (!userPaused && !carouselEl.contains(event.relatedTarget)) {
                    play();
                }
            });
        }

        // ---------- Reading progress + table of contents on article pages ----------
        var articleBody = document.querySelector(".article-body");
        var isCaseStudy = !!document.querySelector(".project-facts");
        if (articleBody) {
            // Progress bar
            var progress = document.createElement("div");
            progress.className = "reading-progress";
            progress.setAttribute("aria-hidden", "true");
            document.body.appendChild(progress);

            var updateProgress = function () {
                var rect = articleBody.getBoundingClientRect();
                var viewport = window.innerHeight || document.documentElement.clientHeight;
                var total = rect.height - viewport;
                var scrolled = -rect.top;
                var ratio = total > 0 ? scrolled / total : (scrolled > 0 ? 1 : 0);
                ratio = Math.max(0, Math.min(1, ratio));
                progress.style.transform = "scaleX(" + ratio + ")";
            };
            updateProgress();
            window.addEventListener("scroll", updateProgress, { passive: true });
            window.addEventListener("resize", updateProgress);

            // Table of contents for blog articles with several sections
            var headings = articleBody.querySelectorAll("h2");
            if (!isCaseStudy && headings.length >= 3) {
                var toc = document.createElement("nav");
                toc.className = "article-toc";
                toc.setAttribute("aria-label", "On this page");
                var title = document.createElement("div");
                title.className = "article-toc-title";
                title.textContent = "On this page";
                toc.appendChild(title);
                var list = document.createElement("ol");
                var used = {};
                headings.forEach(function (heading) {
                    var slug = heading.textContent.trim().toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, "")
                        .replace(/\s+/g, "-")
                        .replace(/-+/g, "-");
                    if (!slug) { return; }
                    if (used[slug]) {
                        used[slug] += 1;
                        slug = slug + "-" + used[slug];
                    } else {
                        used[slug] = 1;
                    }
                    heading.id = slug;
                    var item = document.createElement("li");
                    var link = document.createElement("a");
                    link.href = "#" + slug;
                    link.textContent = heading.textContent;
                    item.appendChild(link);
                    list.appendChild(item);
                });
                if (list.children.length) {
                    toc.appendChild(list);
                    articleBody.insertBefore(toc, articleBody.firstChild);
                }
            }
        }
    });
})();

// Initialize AOS scroll animations (library loaded via script.min.js on the home page).
(function () {
    if (window.AOS) {
        window.AOS.init({
            once: true,
            offset: 80,
            duration: 700,
            easing: "ease-out-cubic"
        });
    }
})();
