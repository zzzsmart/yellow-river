/* ==========================================================
   LOW CLOSET · 交互脚本（三分离：JS 独立文件）
   1. 阅读进度条
   2. 移动端汉堡菜单开关
   3. 返回顶部按钮显隐与点击回顶
   4. 滚动淡入（IntersectionObserver）
   5. 首屏三图自动轮播（含手动切换 / 悬停暂停 / 键盘 / 滑动）
   6. 数据条数字滚动
   7. 一周搭配标签切换
   8. FAQ 折叠面板
   9. 订阅表单校验
   10. 自动写入页脚年份
   ========================================================== */

(function () {
    "use strict";

    var $ = function (sel, ctx) {
        return (ctx || document).querySelector(sel);
    };

    var $$ = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
    };

    /* ---------- 1. 阅读进度条 ---------- */
    var progress = $("#progress");

    function updateProgress() {
        if (!progress) return;
        var doc = document.documentElement;
        var scrollable = doc.scrollHeight - window.innerHeight;
        var ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
        progress.style.width = Math.min(ratio * 100, 100) + "%";
    }

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    /* ---------- 2. 汉堡菜单 ---------- */
    var menuBtn = $("#menuBtn");
    var navLinks = $("#navLinks");

    function toggleMenu(isOpen) {
        if (!menuBtn || !navLinks) return;
        menuBtn.classList.toggle("is-open", isOpen);
        navLinks.classList.toggle("is-open", isOpen);
        menuBtn.setAttribute("aria-expanded", String(isOpen));
    }

    if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", function () {
            toggleMenu(!navLinks.classList.contains("is-open"));
        });

        // 点击任意导航链接后，自动收起移动端菜单
        $$("a", navLinks).forEach(function (link) {
            link.addEventListener("click", function () {
                toggleMenu(false);
            });
        });
    }

    /* ---------- 3. 返回顶部 ---------- */
    var backTop = $("#backTop");

    if (backTop) {
        window.addEventListener("scroll", function () {
            backTop.classList.toggle("is-show", window.scrollY > 400);
        }, { passive: true });

        backTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    /* ---------- 4. 滚动淡入 ---------- */
    var revealEls = $$(".reveal");

    function showAll() {
        revealEls.forEach(function (el) {
            el.classList.add("in");
        });
    }

    if (revealEls.length) {
        if ("IntersectionObserver" in window) {
            var revealObserver = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting) {
                            entry.target.classList.add("in");
                            revealObserver.unobserve(entry.target); // 只触发一次
                        }
                    });
                },
                { threshold: 0.15 }
            );

            revealEls.forEach(function (el) {
                revealObserver.observe(el);
            });

            // 兜底：加载 1.2s 后仍未入场的元素直接显示，避免内容永久隐藏
            window.addEventListener("load", function () {
                setTimeout(showAll, 1200);
            });
        } else {
            showAll();
        }
    }

    /* ---------- 5. 首屏轮播 ---------- */
    var carousel = $("#heroCarousel");

    if (carousel) {
        var slides = $$(".slide", carousel);
        var dots = $$(".dot", carousel);
        var nowLabel = $("#slideNow");
        var prevBtn = $("#slidePrev");
        var nextBtn = $("#slideNext");
        var current = 0;
        var timer = null;
        var DELAY = 4600; // 自动切换间隔（毫秒）

        function pad(n) {
            return n < 10 ? "0" + n : String(n);
        }

        function render(index) {
            slides.forEach(function (slide, i) {
                slide.classList.toggle("is-active", i === index);
            });
            dots.forEach(function (dot, i) {
                dot.classList.toggle("is-active", i === index);
            });
            if (nowLabel) nowLabel.textContent = pad(index + 1);
        }

        function goTo(index) {
            current = (index + slides.length) % slides.length;
            render(current);
        }

        function nextSlide() {
            goTo(current + 1);
        }

        function prevSlide() {
            goTo(current - 1);
        }

        function startAuto() {
            stopAuto();
            timer = window.setInterval(nextSlide, DELAY);
        }

        function stopAuto() {
            if (timer) {
                window.clearInterval(timer);
                timer = null;
            }
        }

        // 手动操作后重新计时，避免刚点完就自动跳走
        function manual(action) {
            action();
            startAuto();
        }

        if (slides.length > 1) {
            dots.forEach(function (dot, i) {
                dot.addEventListener("click", function () {
                    manual(function () {
                        goTo(i);
                    });
                });
            });

            if (nextBtn) {
                nextBtn.addEventListener("click", function () {
                    manual(nextSlide);
                });
            }

            if (prevBtn) {
                prevBtn.addEventListener("click", function () {
                    manual(prevSlide);
                });
            }

            // 悬停 / 聚焦时暂停
            carousel.addEventListener("mouseenter", stopAuto);
            carousel.addEventListener("mouseleave", startAuto);
            carousel.addEventListener("focusin", stopAuto);
            carousel.addEventListener("focusout", startAuto);

            // 键盘左右方向键
            carousel.addEventListener("keydown", function (event) {
                if (event.key === "ArrowRight") {
                    manual(nextSlide);
                } else if (event.key === "ArrowLeft") {
                    manual(prevSlide);
                }
            });

            // 移动端滑动切换
            var startX = null;
            carousel.addEventListener("touchstart", function (event) {
                startX = event.touches[0].clientX;
                stopAuto();
            }, { passive: true });

            carousel.addEventListener("touchend", function (event) {
                if (startX === null) return;
                var delta = event.changedTouches[0].clientX - startX;
                if (Math.abs(delta) > 40) {
                    delta < 0 ? nextSlide() : prevSlide();
                }
                startX = null;
                startAuto();
            });

            // 页面切到后台时停表，回来继续
            document.addEventListener("visibilitychange", function () {
                document.hidden ? stopAuto() : startAuto();
            });

            render(0);
            startAuto();
        }
    }

    /* ---------- 6. 数据条数字滚动 ---------- */
    var counters = $$("[data-count]");

    function runCounter(el) {
        var target = parseInt(el.getAttribute("data-count"), 10) || 0;
        var duration = 1100;
        var startTime = null;

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            var p = Math.min((timestamp - startTime) / duration, 1);
            var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
            el.textContent = Math.round(target * eased);
            if (p < 1) window.requestAnimationFrame(step);
        }

        window.requestAnimationFrame(step);
    }

    if (counters.length) {
        if ("IntersectionObserver" in window) {
            var counterObserver = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting) {
                            runCounter(entry.target);
                            counterObserver.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.4 }
            );

            counters.forEach(function (el) {
                counterObserver.observe(el);
            });
        } else {
            counters.forEach(function (el) {
                el.textContent = el.getAttribute("data-count");
            });
        }
    }

    /* ---------- 7. 一周搭配标签切换 ---------- */
    var weekTabs = $$(".week-tab");

    if (weekTabs.length) {
        weekTabs.forEach(function (tab) {
            tab.addEventListener("click", function () {
                var key = tab.getAttribute("data-week");

                weekTabs.forEach(function (item) {
                    var active = item === tab;
                    item.classList.toggle("is-active", active);
                    item.setAttribute("aria-selected", String(active));
                });

                $$(".week-panel").forEach(function (panel) {
                    panel.classList.toggle("is-active", panel.getAttribute("data-week") === key);
                });
            });
        });
    }

    /* ---------- 8. FAQ 折叠面板 ---------- */
    $$(".faq-q").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var expanded = btn.getAttribute("aria-expanded") === "true";
            var panel = btn.nextElementSibling;

            // 收起其他项，保持同时只展开一个
            $$(".faq-q").forEach(function (other) {
                if (other !== btn) {
                    other.setAttribute("aria-expanded", "false");
                    if (other.nextElementSibling) {
                        other.nextElementSibling.style.maxHeight = "0px";
                    }
                }
            });

            btn.setAttribute("aria-expanded", String(!expanded));
            if (panel) {
                panel.style.maxHeight = expanded ? "0px" : panel.scrollHeight + "px";
            }
        });
    });

    /* ---------- 9. 订阅表单 ---------- */
    var form = $("#subscribeForm");
    var hint = $("#formHint");

    if (form && hint) {
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var input = $("#email");
            var value = input ? input.value.trim() : "";
            var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

            hint.classList.toggle("is-error", !ok);
            if (!ok) {
                hint.textContent = "请输入有效的邮箱地址，例如 name@example.com";
                if (input) input.focus();
                return;
            }

            hint.textContent = "已记录 " + value + "，下一封在月初发出。";
            form.reset();
        });
    }

    /* ---------- 10. 页脚年份 ---------- */
    var yearEl = $("#year");
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    /* 首屏进度条初始化 */
    updateProgress();
})();