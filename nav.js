(function () {
  var host = document.querySelector("[data-site-header]");
  if (!host) return;

  var root = host.getAttribute("data-root") || "";
  var pathname = window.location.pathname;
  var isDark = document.documentElement.getAttribute("data-theme") === "dark";

  var VENDOR_MARKETPLACE_URL = "https://marketplace.atlassian.com/vendors/326916410/kundrik-apps";

  function href(path) {
    return root + path;
  }

  function isCurrent(path) {
    return pathname.endsWith("/" + path);
  }

  function withUtm(url, campaign) {
    return url + "?utm_source=kundrikapps&utm_medium=website&utm_campaign=" + campaign;
  }

  /* Flip marketplaceLive to true once an individual listing is approved on Atlassian Marketplace */
  var apps = [
    {
      name: "CQL Search & Bulk Tools",
      sub: "Confluence",
      dir: "cql-search-bulk-tools",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/2610704402/cql-search-bulk-tools-for-confluence",
      marketplaceLive: false
    },
    {
      name: "Agile Print Cards",
      sub: "Jira",
      dir: "jira-print-cards",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/1756331613/agile-print-cards-for-jira",
      marketplaceLive: false
    },
    {
      name: "Worklog Exporter",
      sub: "Jira",
      dir: "jira-worklog-exporter",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/2089370189/worklog-report-timesheet-exporter-for-jira",
      marketplaceLive: false
    },
    {
      name: "Release Notes Generator",
      sub: "Jira",
      dir: "jira-release-notes-generator",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/1827811288/release-notes-changelog-generator-for-jira",
      marketplaceLive: false
    }
  ];

  var appsByDir = {};
  for (var aIdx = 0; aIdx < apps.length; aIdx++) {
    appsByDir[apps[aIdx].dir] = apps[aIdx];
  }

  var inAppPage = apps.some(function (a) {
    return isCurrent(a.dir + "/support.html") || isCurrent(a.dir + "/privacy.html");
  });
  var inLegalPage = isCurrent("legal/security.html") || isCurrent("legal/eula.html");

  var chevron =
    '<svg class="nav-caret" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">' +
    '<path d="M2.2 4.2L6 8l3.8-3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
    "</svg>";

  var themeIconSvg = isDark
    ? '<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/>'
    : '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" fill="currentColor"/>';

  var appRows = apps
    .map(function (a) {
      var sup = a.dir + "/support.html";
      var priv = a.dir + "/privacy.html";
      var mpChip = a.marketplaceLive
        ? '<a class="nav-dd-mp" href="' + withUtm(a.marketplaceUrl, "nav_dropdown") + '" target="_blank" rel="noopener">Marketplace &nearr;</a>'
        : "";
      return (
        '<div class="nav-dd-app">' +
        '<div class="nav-dd-app-title">' + a.name + ' <span class="nav-dd-badge">' + a.sub + "</span></div>" +
        '<div class="nav-dd-app-links">' +
        mpChip +
        '<a href="' + href(sup) + '"' + (isCurrent(sup) ? ' aria-current="page"' : "") + ">Docs &amp; Support</a>" +
        '<a href="' + href(priv) + '"' + (isCurrent(priv) ? ' aria-current="page"' : "") + ">Privacy</a>" +
        "</div>" +
        "</div>"
      );
    })
    .join("");

  var legalPrivacyLinks = apps
    .map(function (a) {
      var priv = a.dir + "/privacy.html";
      return (
        '<a href="' + href(priv) + '"' + (isCurrent(priv) ? ' aria-current="page"' : "") + ">" +
        a.name + " Privacy</a>"
      );
    })
    .join("");

  var supportLinks = apps
    .map(function (a) {
      var sup = a.dir + "/support.html";
      return (
        '<a href="' + href(sup) + '"' + (isCurrent(sup) ? ' aria-current="page"' : "") + ">" +
        a.name + " Docs</a>"
      );
    })
    .join("");

  host.innerHTML =
    '<div class="header-inner">' +
    '  <a class="brand-lockup" href="' + href("index.html") + '">' +
    '    <span class="brand-mark" aria-hidden="true">' +
    '      <svg width="26" height="26" viewBox="0 0 32 32" fill="none">' +
    '        <rect width="32" height="32" fill="#7B2EFF"></rect>' +
    '        <path d="M9 8h3.6v7.1L19.4 8h4.4l-7.1 7.4L24 24h-4.5l-5.5-6.6-1.4 1.5V24H9V8z" fill="#FFFFFF"></path>' +
    '        <rect x="22" y="21" width="4" height="4" fill="#FFC300"></rect>' +
    "      </svg>" +
    "    </span>" +
    "    <span>KUNDRIK APPS</span>" +
    '    <span class="brand-tag">UK STUDIO</span>' +
    "  </a>" +
    '  <button type="button" class="nav-mobile-toggle" aria-expanded="false" aria-controls="primary-nav">MENU</button>' +
    '  <nav id="primary-nav" class="site-nav" aria-label="Primary">' +
    '    <div class="nav-dropdown">' +
    '      <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true"' +
             (inAppPage ? ' data-active="true"' : "") + ">Forge Apps " + chevron + "</button>" +
    '      <div class="nav-menu nav-menu-wide">' +
    '        <a class="nav-menu-overview" href="' + href("index.html#forge-apps") + '">All Forge Apps &rarr;</a>' +
    '        <div class="nav-menu-sep"></div>' +
             appRows +
    '        <div class="nav-menu-sep"></div>' +
    '        <a href="' + withUtm(VENDOR_MARKETPLACE_URL, "nav_vendor") + '" target="_blank" rel="noopener">Atlassian Marketplace Profile &nearr;</a>' +
    "      </div>" +
    "    </div>" +
    '    <a href="' + href("index.html#apify-actors") + '">Apify Actors</a>' +
    '    <div class="nav-dropdown">' +
    '      <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true"' +
             (inLegalPage ? ' data-active="true"' : "") + ">Legal " + chevron + "</button>" +
    '      <div class="nav-menu">' +
    '        <a href="' + href("legal/security.html") + '"' + (isCurrent("legal/security.html") ? ' aria-current="page"' : "") + ">Security &amp; Trust</a>" +
    '        <a href="' + href("legal/eula.html") + '"' + (isCurrent("legal/eula.html") ? ' aria-current="page"' : "") + ">EULA</a>" +
    '        <div class="nav-menu-sep"></div>' +
    '        <div class="nav-menu-label">Privacy Policies</div>' +
             legalPrivacyLinks +
    "      </div>" +
    "    </div>" +
    '    <div class="nav-dropdown nav-dropdown-right">' +
    '      <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true">Support ' + chevron + "</button>" +
    '      <div class="nav-menu">' +
    '        <div class="nav-menu-label">App Documentation</div>' +
             supportLinks +
    '        <div class="nav-menu-sep"></div>' +
    '        <a href="mailto:support@kundrikapps.co.uk">Email Support</a>' +
    "      </div>" +
    "    </div>" +
    '    <button type="button" class="theme-toggle" data-theme-toggle aria-pressed="' + (isDark ? "true" : "false") + '" aria-label="Switch to ' + (isDark ? "light" : "dark") + ' mode">' +
    '      <svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true">' + themeIconSvg + "</svg>" +
    '      <span class="theme-label">' + (isDark ? "LIGHT" : "DARK") + "</span>" +
    "    </button>" +
    "  </nav>" +
    "</div>";

  var dropdowns = host.querySelectorAll(".nav-dropdown");
  var mobileBtn = host.querySelector(".nav-mobile-toggle");
  var navEl = host.querySelector(".site-nav");

  function closeAll(except) {
    for (var i = 0; i < dropdowns.length; i++) {
      if (dropdowns[i] !== except) {
        dropdowns[i].classList.remove("is-open");
        dropdowns[i].querySelector(".nav-trigger").setAttribute("aria-expanded", "false");
      }
    }
  }

  for (var i = 0; i < dropdowns.length; i++) {
    (function (dd) {
      var btn = dd.querySelector(".nav-trigger");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = !dd.classList.contains("is-open");
        closeAll(dd);
        dd.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    })(dropdowns[i]);
  }

  var navLinks = navEl.querySelectorAll("a");
  for (var j = 0; j < navLinks.length; j++) {
    navLinks[j].addEventListener("click", function () {
      closeAll(null);
      navEl.classList.remove("is-mobile-open");
      mobileBtn.setAttribute("aria-expanded", "false");
      mobileBtn.textContent = "MENU";
    });
  }

  document.addEventListener("click", function (e) {
    if (!host.contains(e.target)) closeAll(null);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeAll(null);
      navEl.classList.remove("is-mobile-open");
      mobileBtn.setAttribute("aria-expanded", "false");
      mobileBtn.textContent = "MENU";
    }
  });

  mobileBtn.addEventListener("click", function () {
    var open = !navEl.classList.contains("is-mobile-open");
    navEl.classList.toggle("is-mobile-open", open);
    mobileBtn.setAttribute("aria-expanded", open ? "true" : "false");
    mobileBtn.textContent = open ? "CLOSE" : "MENU";
    if (!open) closeAll(null);
  });

  /* Hydrate Marketplace CTA slots + mobile enhancements */
  function enhancePageContent() {
    var cardSlots = document.querySelectorAll("[data-marketplace-app]");
    for (var s = 0; s < cardSlots.length; s++) {
      var slot = cardSlots[s];
      var key = slot.getAttribute("data-marketplace-app");
      var app = appsByDir[key];
      if (!app) continue;
      if (app.marketplaceLive && app.marketplaceUrl) {
        slot.classList.add("is-live");
        slot.innerHTML =
          '<a class="btn btn-primary marketplace-live-cta" href="' +
          withUtm(app.marketplaceUrl, "app_card") +
          '" target="_blank" rel="noopener">Get on Atlassian Marketplace &nearr;</a>';
      }
    }

    var railSlots = document.querySelectorAll("[data-marketplace-rail]");
    for (var rs = 0; rs < railSlots.length; rs++) {
      var rSlot = railSlots[rs];
      var rKey = rSlot.getAttribute("data-marketplace-rail");
      var rApp = appsByDir[rKey];
      if (!rApp) continue;
      if (rApp.marketplaceLive && rApp.marketplaceUrl) {
        rSlot.innerHTML =
          '<span>Marketplace</span><strong><a href="' +
          withUtm(rApp.marketplaceUrl, "docs_rail") +
          '" target="_blank" rel="noopener">Get on Atlassian Marketplace &nearr;</a></strong>';
      }
    }

    var rail = document.querySelector(".doc-rail");
    if (rail && !rail.querySelector(".doc-rail-toggle")) {
      var firstLabel = rail.querySelector(".rail-label");
      var labelText = firstLabel ? firstLabel.textContent.trim() : "Quick Facts";
      var body = document.createElement("div");
      body.className = "doc-rail-body";
      while (rail.firstChild) {
        body.appendChild(rail.firstChild);
      }

      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "doc-rail-toggle";
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML =
        '<span>' + labelText + ' &amp; On This Page</span>' + chevron;

      rail.appendChild(toggle);
      rail.appendChild(body);
      rail.classList.add("is-collapsible");

      toggle.addEventListener("click", function () {
        var expanded = !rail.classList.contains("is-expanded");
        rail.classList.toggle("is-expanded", expanded);
        toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
      });

      var tocLinks = body.querySelectorAll(".rail-toc a");
      for (var t = 0; t < tocLinks.length; t++) {
        tocLinks[t].addEventListener("click", function () {
          rail.classList.remove("is-expanded");
          toggle.setAttribute("aria-expanded", "false");
        });
      }
    }

    /* Populate data-label on multi-column spec tables for mobile card rendering */
    var tables = document.querySelectorAll("table.spec-table");
    for (var k = 0; k < tables.length; k++) {
      var thead = tables[k].querySelector("thead");
      if (!thead) continue;
      var headers = [];
      var ths = thead.querySelectorAll("th");
      for (var h = 0; h < ths.length; h++) {
        headers.push(ths[h].textContent.trim());
      }
      if (headers.length < 3) continue;
      tables[k].classList.add("is-matrix");
      var rows = tables[k].querySelectorAll("tbody tr");
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].querySelectorAll("td");
        for (var c = 1; c < cells.length; c++) {
          if (headers[c]) cells[c].setAttribute("data-label", headers[c]);
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhancePageContent);
  } else {
    enhancePageContent();
  }
})();
