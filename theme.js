(function () {
  var STORAGE_KEY = "kundrik_theme";
  var root = document.documentElement;

  function syncThemeMeta(next) {
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      if (!metas[i].hasAttribute("media")) {
        metas[i].setAttribute("content", next === "dark" ? "#0E0F12" : "#FFFFFF");
      }
    }
  }

  function applyTheme(theme, animateIcon) {
    var next = theme === "dark" ? "dark" : "light";

    /* Instant Theme Switch: freeze all page transitions for 1 frame so every card,
       border, and hard shadow snaps in unison with zero sluggish lag. */
    if (animateIcon) {
      root.classList.add("theme-switching");
    }

    root.setAttribute("data-theme", next);
    syncThemeMeta(next);

    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      var msg = next === "dark" ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-label", msg);
      btn.setAttribute("title", msg);
      var iconWrap = btn.querySelector(".theme-icon-swap");
      if (iconWrap) {
        iconWrap.setAttribute("data-mode", next);
      }
    }

    if (animateIcon) {
      /* Force style flush then re-enable transitions on the next animation frame */
      void root.offsetHeight;
      requestAnimationFrame(function () {
        root.classList.remove("theme-switching");
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var current = root.getAttribute("data-theme") || "light";
    applyTheme(current, false);
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch (e) {}
        applyTheme(next, true);
      });
    }
  });
})();
