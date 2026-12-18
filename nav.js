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
      icon: "assets/confluence_cql_logo_144.png",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/2610704402/cql-search-bulk-tools-for-confluence",
      marketplaceLive: false
    },
    {
      name: "Agile Print Cards",
      sub: "Jira",
      dir: "jira-print-cards",
      icon: "assets/jira_print_cards_logo_144.png",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/1756331613/agile-print-cards-for-jira",
      marketplaceLive: false
    },
    {
      name: "Worklog Exporter",
      sub: "Jira",
      dir: "jira-worklog-exporter",
      icon: "assets/jira_worklog_exporter_logo_144.png",
      marketplaceUrl: "https://marketplace.atlassian.com/apps/2089370189/worklog-report-timesheet-exporter-for-jira",
      marketplaceLive: false
    },
    {
      name: "Release Notes Generator",
      sub: "Jira",
      dir: "jira-release-notes-generator",
      icon: "assets/jira_release_notes_logo_144.png",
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
  var inLegalPage =
    isCurrent("legal/security.html") ||
    isCurrent("legal/eula.html") ||
    isCurrent("legal/site-privacy.html");
  var inTemplatesPage = isCurrent("templates/index.html") || pathname.endsWith("/templates/");

  /* Unified stroke-width="2" crisp icon set */
  var chevron =
    '<svg class="nav-caret" width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">' +
    '<path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
    "</svg>";

  var sunSvg =
    '<svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M12 2.5v2.5M12 19v2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M2.5 12H5M19 12h2.5M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
    "</svg>";

  var moonSvg =
    '<svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M20.2 14.2A8.2 8.2 0 0 1 9.8 3.8a8.2 8.2 0 1 0 10.4 10.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/>' +
    "</svg>";

  var appRows = apps
    .map(function (a) {
      var sup = a.dir + "/support.html";
      var priv = a.dir + "/privacy.html";
      var mpChip = a.marketplaceLive
        ? '<a class="nav-dd-mp" href="' + withUtm(a.marketplaceUrl, "nav_dropdown") + '" target="_blank" rel="noopener">Store</a>'
        : "";
      return (
        '<div class="nav-dd-row">' +
        '  <a class="nav-dd-main" href="' + href(sup) + '"' + (isCurrent(sup) ? ' aria-current="page"' : "") + ">" +
        '    <img class="nav-dd-icon" src="' + href(a.icon) + '" alt="" width="18" height="18" loading="lazy" />' +
        '    <span class="nav-dd-name">' + a.name + "</span>" +
        "  </a>" +
        '  <span class="nav-dd-quick">' +
             mpChip +
        '    <a href="' + href(sup) + '"' + (isCurrent(sup) ? ' aria-current="page"' : "") + ">Docs</a>" +
        '    <a href="' + href(priv) + '"' + (isCurrent(priv) ? ' aria-current="page"' : "") + ">Privacy</a>" +
        "  </span>" +
        "</div>"
      );
    })
    .join("");

  var legalPrivacyLinks = apps
    .map(function (a) {
      var priv = a.dir + "/privacy.html";
      return (
        '<a href="' + href(priv) + '"' + (isCurrent(priv) ? ' aria-current="page"' : "") + ">" +
        a.name + "</a>"
      );
    })
    .join("");

  var supportLinks = apps
    .map(function (a) {
      var sup = a.dir + "/support.html";
      return (
        '<a href="' + href(sup) + '"' + (isCurrent(sup) ? ' aria-current="page"' : "") + ">" +
        a.name + "</a>"
      );
    })
    .join("");

  host.innerHTML =
    '<div class="header-inner">' +
    '  <a class="brand-lockup" href="' + href("index.html") + '">' +
    '    <span class="brand-mark" aria-hidden="true">' +
    '      <svg width="24" height="24" viewBox="0 0 32 32" fill="none">' +
    '        <rect width="32" height="32" fill="#7B2EFF"></rect>' +
    '        <path d="M9 8h3.6v7.1L19.4 8h4.4l-7.1 7.4L24 24h-4.5l-5.5-6.6-1.4 1.5V24H9V8z" fill="#FFFFFF"></path>' +
    '        <rect x="22" y="21" width="4" height="4" fill="#FFC300"></rect>' +
    "      </svg>" +
    "    </span>" +
    '    <span class="brand-wordmark">KUNDRIK APPS</span>' +
    '    <span class="brand-sub" aria-hidden="true">/ UK</span>' +
    "  </a>" +
    '  <div class="nav-shell" id="primary-nav">' +
    '    <div class="nav-shell-inner">' +
    '      <nav class="site-nav" aria-label="Primary">' +
    '        <span class="nav-hover-pill" aria-hidden="true"></span>' +
    '        <div class="nav-dropdown" data-nav-item>' +
    '          <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true" aria-controls="menu-forge"' +
                 (inAppPage ? ' data-active="true"' : "") + ">Forge Apps " + chevron + "</button>" +
    '          <div id="menu-forge" class="nav-menu nav-menu-apps">' +
    '            <a class="nav-menu-overview" href="' + href("index.html#forge-apps") + '">All Forge Apps <span class="arrow-shift">&rarr;</span></a>' +
    '            <div class="nav-menu-sep"></div>' +
                 appRows +
    '            <div class="nav-menu-sep"></div>' +
    '            <div class="nav-menu-foot-row">' +
    '              <a href="' + href("guides/connect-eol-2027.html") + '">Connect EOL Guide</a>' +
    '              <a href="' + withUtm(VENDOR_MARKETPLACE_URL, "nav_vendor") + '" target="_blank" rel="noopener">Marketplace <span class="arrow-ne">&nearr;</span></a>' +
    "            </div>" +
    "          </div>" +
    "        </div>" +
    '        <a class="nav-link-item" data-nav-item href="' + href("index.html#apify-actors") + '">Apify Actors</a>' +
    '        <a class="nav-link-item" data-nav-item href="' + href("index.html#free-tools") + '"' + (pathname.includes("/free-tools/") ? ' aria-current="location"' : "") + ">Free Tools</a>" +
    '        <a class="nav-link-item" data-nav-item href="' + href("templates/index.html") + '"' + (inTemplatesPage ? ' aria-current="page"' : "") + ">Templates</a>" +
    '        <div class="nav-dropdown" data-nav-item>' +
    '          <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true" aria-controls="menu-legal"' +
                 (inLegalPage ? ' data-active="true"' : "") + ">Legal " + chevron + "</button>" +
    '          <div id="menu-legal" class="nav-menu nav-menu-compact">' +
    '            <a href="' + href("legal/security.html") + '"' + (isCurrent("legal/security.html") ? ' aria-current="page"' : "") + ">Security &amp; Trust</a>" +
    '            <a href="' + href("legal/eula.html") + '"' + (isCurrent("legal/eula.html") ? ' aria-current="page"' : "") + ">EULA &amp; Billing</a>" +
    '            <a href="' + href("legal/site-privacy.html") + '"' + (isCurrent("legal/site-privacy.html") ? ' aria-current="page"' : "") + ">Site Privacy &amp; Cookies</a>" +
    '            <div class="nav-menu-sep"></div>' +
    '            <div class="nav-menu-label">App Privacy</div>' +
                 legalPrivacyLinks +
    "          </div>" +
    "        </div>" +
    '        <div class="nav-dropdown nav-dropdown-right" data-nav-item>' +
    '          <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true" aria-controls="menu-support">Support ' + chevron + "</button>" +
    '          <div id="menu-support" class="nav-menu nav-menu-compact">' +
    '            <div class="nav-menu-label">App Docs</div>' +
                 supportLinks +
    '            <div class="nav-menu-sep"></div>' +
    '            <div class="nav-menu-label">Guides</div>' +
    '            <a href="' + href("guides/confluence-cql-cheat-sheet.html") + '"' + (isCurrent("guides/confluence-cql-cheat-sheet.html") ? ' aria-current="page"' : "") + ">Confluence CQL Cheat Sheet</a>" +
    '            <div class="nav-menu-sep"></div>' +
    '            <a href="mailto:support@kundrikapps.co.uk">Email Support <span class="arrow-shift">&rarr;</span></a>' +
    "          </div>" +
    "        </div>" +
    "      </nav>" +
    "    </div>" +
    "  </div>" +
    '  <div class="header-actions">' +
    '    <button type="button" class="theme-toggle" data-theme-toggle aria-pressed="' + (isDark ? "true" : "false") + '" aria-label="Switch to ' + (isDark ? "light" : "dark") + ' mode" title="Switch to ' + (isDark ? "light" : "dark") + ' mode">' +
    '      <span class="theme-icon-swap" data-mode="' + (isDark ? "dark" : "light") + '">' + sunSvg + moonSvg + "</span>" +
    "    </button>" +
    '    <button type="button" class="nav-mobile-toggle" aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation menu">' +
    '      <span class="hamburger-lines" aria-hidden="true"><span></span><span></span></span>' +
    "    </button>" +
    "  </div>" +
    "</div>";

  var dropdowns = host.querySelectorAll(".nav-dropdown");
  var mobileBtn = host.querySelector(".nav-mobile-toggle");
  var navShell = host.querySelector(".nav-shell");
  var navEl = host.querySelector(".site-nav");
  var hoverPill = host.querySelector(".nav-hover-pill");
  var topItems = host.querySelectorAll("[data-nav-item]");

  /* ---------- Sticky Scroll Elevation State ---------- */
  function syncScrollState() {
    host.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", syncScrollState, { passive: true });
  syncScrollState();

  /* ---------- Smooth Sliding Hover Pill on Desktop Nav ---------- */
  var desktopMedia = window.matchMedia && window.matchMedia("(min-width: 1041px)");

  function moveHoverPill(el) {
    if (!hoverPill || !el || (desktopMedia && !desktopMedia.matches)) return;
    var trigger = el.classList.contains("nav-dropdown")
      ? el.querySelector(".nav-trigger")
      : el;
    if (!trigger) return;
    var navRect = navEl.getBoundingClientRect();
    var rect = trigger.getBoundingClientRect();
    hoverPill.style.width = rect.width + "px";
    hoverPill.style.height = rect.height + "px";
    hoverPill.style.transform =
      "translate(" +
      (rect.left - navRect.left).toFixed(1) +
      "px, " +
      (rect.top - navRect.top).toFixed(1) +
      "px)";
    hoverPill.style.opacity = "1";
  }

  function hideHoverPill() {
    if (!hoverPill) return;
    hoverPill.style.opacity = "0";
  }

  for (var tIdx = 0; tIdx < topItems.length; tIdx++) {
    (function (item) {
      item.addEventListener("mouseenter", function () {
        moveHoverPill(item);
      });
      item.addEventListener("focusin", function () {
        moveHoverPill(item);
      });
    })(topItems[tIdx]);
  }

  navEl.addEventListener("mouseleave", function () {
    var openDd = host.querySelector(".nav-dropdown.is-open");
    if (openDd) {
      moveHoverPill(openDd);
    } else {
      hideHoverPill();
    }
  });

  function closeAll(except) {
    for (var i = 0; i < dropdowns.length; i++) {
      if (dropdowns[i] !== except) {
        dropdowns[i].classList.remove("is-open");
        dropdowns[i].querySelector(".nav-trigger").setAttribute("aria-expanded", "false");
      }
    }
    if (!except) hideHoverPill();
  }

  function closeMobile() {
    navShell.classList.remove("is-mobile-open");
    mobileBtn.setAttribute("aria-expanded", "false");
  }

  for (var i = 0; i < dropdowns.length; i++) {
    (function (dd) {
      var btn = dd.querySelector(".nav-trigger");
      var menu = dd.querySelector(".nav-menu");

      function getMenuItems() {
        return menu ? Array.prototype.slice.call(menu.querySelectorAll("a[href]")) : [];
      }

      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = !dd.classList.contains("is-open");
        closeAll(dd);
        dd.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        if (willOpen) moveHoverPill(dd);
      });

      /* Keyboard navigation inside dropdowns */
      btn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          closeAll(dd);
          dd.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
          moveHoverPill(dd);
          var items = getMenuItems();
          if (items.length) {
            items[e.key === "ArrowDown" ? 0 : items.length - 1].focus();
          }
        }
      });

      if (menu) {
        menu.addEventListener("keydown", function (e) {
          var items = getMenuItems();
          if (!items.length) return;
          var idx = items.indexOf(document.activeElement);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            items[(idx + 1) % items.length].focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            items[(idx - 1 + items.length) % items.length].focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            items[0].focus();
          } else if (e.key === "End") {
            e.preventDefault();
            items[items.length - 1].focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            closeAll(null);
            btn.focus();
          }
        });
      }

      dd.addEventListener("focusout", function (e) {
        if (dd.classList.contains("is-open") && !dd.contains(e.relatedTarget)) {
          dd.classList.remove("is-open");
          btn.setAttribute("aria-expanded", "false");
        }
      });
    })(dropdowns[i]);
  }

  var navLinks = navEl.querySelectorAll("a");
  for (var j = 0; j < navLinks.length; j++) {
    navLinks[j].addEventListener("click", function () {
      closeAll(null);
      closeMobile();
    });
  }

  document.addEventListener("click", function (e) {
    if (!host.contains(e.target)) closeAll(null);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeAll(null);
      closeMobile();
    }
  });

  mobileBtn.addEventListener("click", function () {
    var open = !navShell.classList.contains("is-mobile-open");
    navShell.classList.toggle("is-mobile-open", open);
    mobileBtn.setAttribute("aria-expanded", open ? "true" : "false");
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
          '" target="_blank" rel="noopener">Get on Atlassian Marketplace <span class="arrow-ne">&nearr;</span></a>';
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
        "<span>" + labelText + " &amp; On This Page</span>" + chevron;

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
