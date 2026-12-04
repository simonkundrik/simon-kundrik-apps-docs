(function () {
  var STORAGE_KEY = "kundrik_theme";
  var root = document.documentElement;

  function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      btn.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
      var label = btn.querySelector(".theme-label");
      var icon = btn.querySelector(".theme-icon");
      if (label) label.textContent = next === "dark" ? "LIGHT" : "DARK";
      if (icon) {
        icon.innerHTML =
          next === "dark"
            ? '<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/>'
            : '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" fill="currentColor"/>';
      }
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var current = root.getAttribute("data-theme") || "light";
    applyTheme(current);
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch (e) {}
        applyTheme(next);
      });
    }
  });
})();
