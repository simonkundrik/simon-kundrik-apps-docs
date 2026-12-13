(function () {
  var reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. Precision Scroll Progress Rail (GPU scaleX) ---------- */
  function initScrollRail() {
    var rail = document.createElement("div");
    rail.className = "scroll-rail";
    rail.setAttribute("aria-hidden", "true");
    var fill = document.createElement("div");
    fill.className = "scroll-rail-fill";
    rail.appendChild(fill);
    document.body.appendChild(rail);

    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      fill.style.transform = "scaleX(" + pct.toFixed(4) + ")";
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  /* ---------- 2. Hero Telemetry Number Pop-In ---------- */
  function initTelemetryPop() {
    var nums = document.querySelectorAll("[data-count-to]");
    if (!nums.length || reducedMotion) return;

    for (var i = 0; i < nums.length; i++) {
      (function (el, idx) {
        var target = parseInt(el.getAttribute("data-count-to"), 10);
        var pad = parseInt(el.getAttribute("data-count-pad") || "2", 10);
        var suffix = el.getAttribute("data-count-suffix") || "";
        var start = target === 0 ? 9 : 0;
        var duration = 420 + idx * 80;
        var t0 = performance.now() + idx * 60;

        function fmt(val) {
          var s = String(val);
          while (s.length < pad) s = "0" + s;
          return s + suffix;
        }

        function tick(now) {
          if (now < t0) {
            requestAnimationFrame(tick);
            return;
          }
          var p = Math.min(1, (now - t0) / duration);
          /* Ease-out cubic */
          var eased = 1 - Math.pow(1 - p, 3);
          var cur = Math.round(start + (target - start) * eased);
          el.textContent = fmt(cur);
          if (p < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = fmt(target);
          }
        }
        requestAnimationFrame(tick);
      })(nums[i], i);
    }
  }

  /* ---------- 3. Velocity-Damped 3D Tilt + Specular Glint ---------- */
  function init3DTilt() {
    if (reducedMotion || !finePointer) return;
    var targets = document.querySelectorAll("[data-tilt]");
    for (var i = 0; i < targets.length; i++) {
      (function (el) {
        var maxTilt = parseFloat(el.getAttribute("data-tilt-max") || "4.2");
        var glint = el.querySelector(".tilt-glint");
        if (!glint) {
          glint = document.createElement("span");
          glint.className = "tilt-glint";
          glint.setAttribute("aria-hidden", "true");
          el.appendChild(glint);
        }

        var rx = 0, ry = 0, tx = 0, ty = 0, raf = null;

        function animate() {
          rx += (tx - rx) * 0.16;
          ry += (ty - ry) * 0.16;
          if (Math.abs(tx - rx) < 0.02 && Math.abs(ty - ry) < 0.02) {
            rx = tx;
            ry = ty;
          }
          if (rx === 0 && ry === 0 && tx === 0 && ty === 0) {
            el.style.transform = "";
            raf = null;
            return;
          }
          el.style.transform =
            "perspective(920px) rotateX(" +
            rx.toFixed(2) +
            "deg) rotateY(" +
            ry.toFixed(2) +
            "deg) translateZ(0)";
          raf = requestAnimationFrame(animate);
        }

        el.addEventListener("mousemove", function (e) {
          var rect = el.getBoundingClientRect();
          var px = (e.clientX - rect.left) / rect.width;
          var py = (e.clientY - rect.top) / rect.height;
          tx = (0.5 - py) * (maxTilt * 2);
          ty = (px - 0.5) * (maxTilt * 2);
          var angle = 100 + px * 55;
          glint.style.setProperty("--glint-angle", angle.toFixed(1) + "deg");
          if (!raf) raf = requestAnimationFrame(animate);
        });

        el.addEventListener("mouseleave", function () {
          tx = 0;
          ty = 0;
          if (!raf) raf = requestAnimationFrame(animate);
        });
      })(targets[i]);
    }
  }

  /* ---------- 4. Neo-Brutalist Accessible Toast ---------- */
  var toastEl = null;
  var toastTimer = null;

  function ensureToast() {
    if (toastEl) return toastEl;
    toastEl = document.createElement("div");
    toastEl.className = "k-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    toastEl.innerHTML =
      '<span class="k-toast-check" aria-hidden="true">' +
      '  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">' +
      '    <path class="check-path" d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/>' +
      "  </svg>" +
      "</span>" +
      '<span class="k-toast-msg"></span>' +
      '<button type="button" class="k-toast-close" aria-label="Dismiss notification">&times;</button>';
    document.body.appendChild(toastEl);

    toastEl
      .querySelector(".k-toast-close")
      .addEventListener("click", hideToast);
    return toastEl;
  }

  function hideToast() {
    if (!toastEl) return;
    toastEl.classList.remove("is-visible");
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showToast(message) {
    var el = ensureToast();
    el.querySelector(".k-toast-msg").textContent = message;
    el.classList.remove("is-visible");
    void el.offsetWidth;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 2800);
  }

  /* ---------- 5. 1-Click Copy with Slot-Swap + Blurred Icon Swap ---------- */
  function initCopyButtons() {
    var btns = document.querySelectorAll("[data-copy-text]");
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var resetTimer = null;
        btn.addEventListener("click", function () {
          var text = btn.getAttribute("data-copy-text");

          function markCopied() {
            btn.classList.add("is-copied");
            showToast("Copied " + text + " to clipboard");
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(function () {
              btn.classList.remove("is-copied");
            }, 2200);
          }

          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(markCopied, function () {
              fallbackCopy(text);
              markCopied();
            });
          } else {
            fallbackCopy(text);
            markCopied();
          }
        });
      })(btns[i]);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- 5b. n8n JSON Download Toast + Blurred Icon Crossfade ---------- */
  function initDownloadButtons() {
    var links = document.querySelectorAll("a[download]");
    for (var i = 0; i < links.length; i++) {
      (function (link) {
        var timer = null;
        /* Upgrade text down-arrow to a clean dual-icon crossfade wrap if not yet present */
        if (!link.querySelector(".dl-icon-wrap")) {
          link.innerHTML = link.innerHTML.replace(/\s*&darr;|\s*\u2193/g, "");
          var wrap = document.createElement("span");
          wrap.className = "dl-icon-wrap";
          wrap.setAttribute("aria-hidden", "true");
          wrap.innerHTML =
            '<svg class="icon-dl" viewBox="0 0 16 16" fill="none">' +
            '  <path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
            "</svg>" +
            '<svg class="icon-check" viewBox="0 0 16 16" fill="none">' +
            '  <path class="check-path" d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/>' +
            "</svg>";
          link.appendChild(wrap);
        }

        link.addEventListener("click", function () {
          var href = link.getAttribute("href") || "workflow.json";
          var fname = href.split("/").pop().split("?")[0];
          link.classList.remove("is-downloaded");
          void link.offsetWidth;
          link.classList.add("is-downloaded");
          showToast("Downloading " + fname);
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            link.classList.remove("is-downloaded");
          }, 2400);
        });
      })(links[i]);
    }
  }

  /* ---------- 6. Tooltip Skip Delay (Warm Group Instant Switch) ---------- */
  function initTooltips() {
    var triggers = document.querySelectorAll("[data-tip]");
    if (!triggers.length) return;

    var warmUntil = 0;
    var WARM_WINDOW = 600;
    var COLD_DELAY = 260;

    for (var i = 0; i < triggers.length; i++) {
      (function (el) {
        var openTimer = null;
        var tipText = el.getAttribute("data-tip");
        if (!tipText) return;

        var tipId = "k-tip-" + i;
        var bubble = document.createElement("span");
        bubble.id = tipId;
        bubble.className = "k-tooltip";
        bubble.setAttribute("role", "tooltip");
        bubble.textContent = tipText;
        el.appendChild(bubble);
        el.setAttribute("aria-describedby", tipId);

        function openTip(immediate) {
          if (openTimer) clearTimeout(openTimer);
          var delay = immediate || Date.now() < warmUntil ? 0 : COLD_DELAY;
          if (delay === 0) {
            el.classList.add("is-tip-open");
            warmUntil = Date.now() + WARM_WINDOW;
          } else {
            openTimer = setTimeout(function () {
              el.classList.add("is-tip-open");
              warmUntil = Date.now() + WARM_WINDOW;
            }, delay);
          }
        }

        function closeTip() {
          if (openTimer) {
            clearTimeout(openTimer);
            openTimer = null;
          }
          if (el.classList.contains("is-tip-open")) {
            warmUntil = Date.now() + WARM_WINDOW;
          }
          el.classList.remove("is-tip-open");
        }

        el.addEventListener("mouseenter", function () {
          openTip(false);
        });
        el.addEventListener("mouseleave", closeTip);
        el.addEventListener("focus", function () {
          openTip(true);
        });
        el.addEventListener("blur", closeTip);
      })(triggers[i]);
    }
  }

  /* ---------- 7. Apify Sliding Tabs + Directional Slides + Live Search ---------- */
  function initActorFilter() {
    var bar = document.querySelector("[data-actor-filter]");
    var table = document.querySelector(".dir-table tbody");
    if (!bar || !table) return;

    var buttons = Array.prototype.slice.call(bar.querySelectorAll("[data-filter]"));
    var slider = bar.querySelector(".filter-slider");
    var rows = Array.prototype.slice.call(table.querySelectorAll("tr[data-category]"));
    var statusEl = document.querySelector("[data-filter-count]");
    var searchWrap = document.querySelector("[data-actor-search-wrap]");
    var searchInput = document.querySelector("[data-actor-search]");
    var clearBtn = document.querySelector("[data-actor-clear]");
    var emptyRow = document.querySelector("[data-actor-empty]");
    var resetBtn = document.querySelector("[data-actor-reset]");

    var currentCat = "all";
    var currentIdx = 0;
    var currentQuery = "";
    var wasEmpty = false;

    function positionSlider(btn, instant) {
      if (!slider || !btn) return;
      if (instant) {
        slider.style.transition = "none";
      }
      slider.style.width = btn.offsetWidth + "px";
      slider.style.height = btn.offsetHeight + "px";
      slider.style.transform =
        "translate(" + btn.offsetLeft + "px, " + btn.offsetTop + "px)";
      slider.style.opacity = "1";
      if (instant) {
        void slider.offsetWidth;
        slider.style.transition = "";
      }
    }

    function applyFilter(dirClass) {
      var q = currentQuery.trim().toLowerCase();
      var visibleIndex = 0;

      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        var catMatch =
          currentCat === "all" || row.getAttribute("data-category") === currentCat;
        var textMatch = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
        var match = catMatch && textMatch;

        row.classList.remove("row-enter", "row-enter-left", "row-enter-right");
        if (match) {
          row.hidden = false;
          if (!reducedMotion && dirClass) {
            row.style.setProperty("--row-delay", visibleIndex * 30 + "ms");
            void row.offsetWidth;
            row.classList.add(dirClass);
          }
          visibleIndex++;
        } else {
          row.hidden = true;
        }
      }

      if (emptyRow) {
        emptyRow.hidden = visibleIndex > 0;
      }

      if (searchWrap) {
        var isEmpty = visibleIndex === 0 && q.length > 0;
        searchWrap.classList.toggle("is-empty-error", isEmpty);
        if (isEmpty && !wasEmpty && !reducedMotion) {
          searchWrap.classList.remove("is-shaking");
          void searchWrap.offsetWidth;
          searchWrap.classList.add("is-shaking");
        }
        wasEmpty = isEmpty;
      }

      if (statusEl) {
        statusEl.textContent =
          "SHOWING " + visibleIndex + " OF " + rows.length + " LIVE ACTORS";
      }
    }

    for (var j = 0; j < buttons.length; j++) {
      (function (btn, idx) {
        btn.addEventListener("click", function () {
          var dirClass =
            idx > currentIdx
              ? "row-enter-right"
              : idx < currentIdx
              ? "row-enter-left"
              : "row-enter";
          currentCat = btn.getAttribute("data-filter");
          currentIdx = idx;
          for (var b = 0; b < buttons.length; b++) {
            var active = buttons[b] === btn;
            buttons[b].classList.toggle("is-active", active);
            buttons[b].setAttribute("aria-pressed", active ? "true" : "false");
          }
          positionSlider(btn, false);
          applyFilter(dirClass);
        });
      })(buttons[j], j);
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        currentQuery = searchInput.value;
        if (clearBtn) {
          clearBtn.classList.toggle("is-shown", currentQuery.length > 0);
        }
        applyFilter("row-enter");
      });
    }

    function clearWithDissolve() {
      if (!searchInput) return;
      if (clearBtn) clearBtn.classList.remove("is-shown");
      if (reducedMotion) {
        searchInput.value = "";
        currentQuery = "";
        applyFilter("row-enter");
        searchInput.focus();
        return;
      }
      searchInput.classList.add("is-dissolving");
      setTimeout(function () {
        searchInput.value = "";
        currentQuery = "";
        searchInput.classList.remove("is-dissolving");
        applyFilter("row-enter");
        searchInput.focus();
      }, 150);
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", clearWithDissolve);
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        currentCat = "all";
        currentIdx = 0;
        for (var b = 0; b < buttons.length; b++) {
          var active = b === 0;
          buttons[b].classList.toggle("is-active", active);
          buttons[b].setAttribute("aria-pressed", active ? "true" : "false");
        }
        positionSlider(buttons[0], false);
        clearWithDissolve();
      });
    }

    /* Initial slider placement + keep aligned on resize */
    positionSlider(buttons[0], true);
    window.addEventListener("resize", function () {
      positionSlider(buttons[currentIdx], true);
    });
  }

  /* ---------- 8. Smooth height:auto Expandable Disclosure Panels ---------- */
  function initDisclosures() {
    var toggles = document.querySelectorAll("[data-disclosure-toggle]");
    for (var i = 0; i < toggles.length; i++) {
      (function (btn) {
        var targetId = btn.getAttribute("aria-controls");
        var panel = targetId ? document.getElementById(targetId) : null;
        if (!panel) return;
        btn.addEventListener("click", function () {
          var expanded = btn.getAttribute("aria-expanded") === "true";
          var next = !expanded;
          btn.setAttribute("aria-expanded", next ? "true" : "false");
          panel.classList.toggle("is-open", next);
          panel.setAttribute("aria-hidden", next ? "false" : "true");
        });
      })(toggles[i]);
    }
  }

  /* ---------- 9. Neo-Brutalist Screenshot Lightbox ---------- */
  function initLightbox() {
    var frames = document.querySelectorAll("[data-lightbox-frame]");
    if (!frames.length) return;

    var modal = document.createElement("div");
    modal.className = "k-lightbox";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "k-lightbox-title");
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML =
      '<div class="k-lightbox-backdrop" data-lb-close></div>' +
      '<div class="k-lightbox-dialog">' +
      '  <div class="k-lightbox-bar">' +
      '    <span class="browser-dots" aria-hidden="true"><span></span><span></span><span></span></span>' +
      '    <span id="k-lightbox-title" class="k-lightbox-title"></span>' +
      '    <button type="button" class="k-lightbox-close" data-lb-close aria-label="Close preview">ESC / CLOSE &times;</button>' +
      "  </div>" +
      '  <div class="k-lightbox-stage">' +
      '    <img class="k-lightbox-img" src="" alt="" />' +
      "  </div>" +
      '  <p class="k-lightbox-caption"></p>' +
      "</div>";
    document.body.appendChild(modal);

    var titleEl = modal.querySelector(".k-lightbox-title");
    var imgEl = modal.querySelector(".k-lightbox-img");
    var capEl = modal.querySelector(".k-lightbox-caption");
    var closeBtn = modal.querySelector(".k-lightbox-close");
    var lastFocused = null;

    function openLightbox(trigger) {
      var img = trigger.querySelector("img");
      var barTitle = trigger.getAttribute("data-lightbox-title") || "UI Preview";
      if (!img) return;
      lastFocused = trigger;
      titleEl.textContent = barTitle;
      imgEl.src = img.getAttribute("src");
      imgEl.alt = img.getAttribute("alt") || barTitle;
      capEl.textContent = img.getAttribute("alt") || "";
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("is-open");
      document.body.classList.add("is-modal-open");
      closeBtn.focus();
    }

    function closeLightbox() {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-modal-open");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    var closers = modal.querySelectorAll("[data-lb-close]");
    for (var c = 0; c < closers.length; c++) {
      closers[c].addEventListener("click", closeLightbox);
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeLightbox();
      }
    });

    for (var i = 0; i < frames.length; i++) {
      (function (frame) {
        frame.addEventListener("click", function () {
          openLightbox(frame);
        });
      })(frames[i]);
    }
  }

  /* ---------- 10. Staged Scroll Reveal (Respects Reduced Motion) ---------- */
  function initScrollReveal() {
    var targets = document.querySelectorAll("[data-reveal]");
    if (!targets.length) return;

    if (reducedMotion || !("IntersectionObserver" in window)) {
      for (var i = 0; i < targets.length; i++) {
        targets[i].classList.add("is-revealed");
      }
      return;
    }

    document.documentElement.classList.add("has-reveal");
    var observer = new IntersectionObserver(
      function (entries) {
        for (var e = 0; e < entries.length; e++) {
          if (entries[e].isIntersecting) {
            entries[e].target.classList.add("is-revealed");
            observer.unobserve(entries[e].target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    for (var j = 0; j < targets.length; j++) {
      observer.observe(targets[j]);
    }
  }

  /* ---------- Boot ---------- */
  function boot() {
    initScrollRail();
    initTelemetryPop();
    init3DTilt();
    initCopyButtons();
    initDownloadButtons();
    initTooltips();
    initActorFilter();
    initDisclosures();
    initLightbox();
    initScrollReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
