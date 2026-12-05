/* Jean Joseph Interactive Coworking Studio
   Loads studio-data.json (with inline seed fallback), renders desktop hotspots
   and mobile dock, handles interactive desk Q&A, roving keyboard nav, and deep links. */

(function () {
  "use strict";

  const hotspotsEl = document.getElementById("loft-hotspots");
  const mobileDockEl = document.getElementById("mobile-dock");
  const consoleEl = document.getElementById("desk-console");
  const chaptersEl = document.getElementById("chapter-list");
  const yearEl = document.getElementById("year");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  let studioData = null;
  let activeStationId = "hiro";
  let activeQaIndex = 0;

  function loadSeedFallback() {
    const seedNode = document.getElementById("studio-seed");
    if (!seedNode) return null;
    try {
      return JSON.parse(seedNode.textContent || "");
    } catch (_err) {
      return null;
    }
  }

  async function loadStudioData() {
    try {
      const res = await fetch("studio-data.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (_err) {
      return loadSeedFallback();
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderHotspots(stations) {
    if (!hotspotsEl) return;
    hotspotsEl.innerHTML = stations
      .map(function (st) {
        const isLounge = st.id === "jean";
        const avatarHtml = st.avatar
          ? '<img src="' + escapeHtml(st.avatar) + '" alt="' + escapeHtml(st.name) + ' portrait" width="84" height="84">'
          : '<span class="station-initials" aria-hidden="true">' + escapeHtml(st.initials || "JJ") + "</span>";
        const shortLabel = isLounge ? "Lounge" : st.workstation.replace(/^The\s+/i, "");

        return (
          '<button type="button" class="station-pin' + (isLounge ? " is-lounge" : "") + '"' +
          ' data-station="' + escapeHtml(st.id) + '"' +
          ' aria-pressed="' + (st.id === activeStationId ? "true" : "false") + '"' +
          ' aria-label="Visit ' + escapeHtml(st.name) + ": " + escapeHtml(st.workstation) + '"' +
          ' style="--x:' + st.pos.x + "%;--y:" + st.pos.y + "%;--pin-accent:" + escapeHtml(st.accent) + ';">' +
          '  <span class="station-avatar-wrap">' + avatarHtml + "</span>" +
          '  <span class="station-plate">' +
          '    <span class="station-plate-name">' + escapeHtml(st.name) + "</span>" +
          '    <span class="station-plate-sub">' + escapeHtml(shortLabel) + "</span>" +
          "  </span>" +
          "</button>"
        );
      })
      .join("");
  }

  function renderMobileDock(stations) {
    if (!mobileDockEl) return;
    mobileDockEl.innerHTML = stations
      .map(function (st) {
        const thumbHtml = st.avatar
          ? '<img class="dock-thumb" src="' + escapeHtml(st.avatar) + '" alt="" width="36" height="36">'
          : '<span class="dock-thumb-initials" aria-hidden="true">' + escapeHtml(st.initials || "JJ") + "</span>";

        return (
          '<button type="button" class="dock-btn"' +
          ' data-station="' + escapeHtml(st.id) + '"' +
          ' aria-pressed="' + (st.id === activeStationId ? "true" : "false") + '"' +
          ' style="--pin-accent:' + escapeHtml(st.accent) + ';">' +
          thumbHtml +
          "<span>" + escapeHtml(st.name) + "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function renderChapters(chapters) {
    if (!chaptersEl || !Array.isArray(chapters)) return;
    chaptersEl.innerHTML = chapters
      .map(function (ch) {
        const titleHtml = ch.href
          ? '<a href="' + escapeHtml(ch.href) + '">' + escapeHtml(ch.title) + "</a>"
          : escapeHtml(ch.title);
        return (
          '<li class="chapter-item">' +
          '  <span class="chapter-date">' + escapeHtml(ch.date) + "</span>" +
          "  <h4>" + titleHtml + "</h4>" +
          "  <p>" + escapeHtml(ch.summary) + "</p>" +
          "</li>"
        );
      })
      .join("");
  }

  function renderConsole(station) {
    if (!consoleEl || !station) return;
    consoleEl.style.setProperty("--agent-accent", station.accent);

    const qaList = Array.isArray(station.qa) ? station.qa : [];
    const safeIdx = Math.min(Math.max(activeQaIndex, 0), Math.max(qaList.length - 1, 0));
    const currentQa = qaList[safeIdx] || { prompt: "", answer: "" };

    const portraitHtml = station.avatar
      ? '<img class="desk-portrait" src="' + escapeHtml(station.avatar) + '" alt="' + escapeHtml(station.name) + ' portrait" width="84" height="84">'
      : '<div class="desk-portrait-initials" aria-hidden="true">' + escapeHtml(station.initials || "JJ") + "</div>";

    const disclaimerHtml = station.disclaimer
      ? '<p class="desk-disclaimer">' + escapeHtml(station.disclaimer) + "</p>"
      : "";

    const promptsHtml = qaList
      .map(function (item, idx) {
        return (
          '<button type="button" class="qa-btn" data-qa-index="' + idx + '"' +
          ' aria-pressed="' + (idx === safeIdx ? "true" : "false") + '">' +
          escapeHtml(item.prompt) +
          "</button>"
        );
      })
      .join("");

    const builds = Array.isArray(station.builds) ? station.builds : [];
    const buildsHtml = builds.length
      ? '<div class="desk-links-row">' +
        '  <span class="desk-links-label">Related on this page:</span>' +
        builds
          .map(function (b) {
            return '<a class="desk-build-link" href="' + escapeHtml(b.href) + '">' + escapeHtml(b.label) + "</a>";
          })
          .join("") +
        "</div>"
      : "";

    consoleEl.innerHTML =
      '<div class="desk-profile">' +
      '  <div class="desk-portrait-row">' +
      portraitHtml +
      '    <div class="desk-identity">' +
      "      <h2>" + escapeHtml(station.name) + "</h2>" +
      '      <p class="desk-role">' + escapeHtml(station.role) + "</p>" +
      "    </div>" +
      "  </div>" +
      '  <span class="desk-status-pill"><span class="desk-status-dot" aria-hidden="true"></span>' + escapeHtml(station.status) + "</span>" +
      '  <div class="desk-station-meta">' +
      '    <span class="desk-station-title">' + escapeHtml(station.workstation) + "</span>" +
      '    <p class="desk-station-vibe">' + escapeHtml(station.vibe) + "</p>" +
      "  </div>" +
      disclaimerHtml +
      "</div>" +
      '<div class="desk-chat">' +
      '  <p class="desk-intro">' + escapeHtml(station.intro) + "</p>" +
      '  <div class="qa-prompts" role="group" aria-label="Questions for ' + escapeHtml(station.name) + '">' +
      promptsHtml +
      "  </div>" +
      '  <div class="qa-answer-box" aria-live="polite">' +
      '    <p class="qa-answer-q">' + escapeHtml(currentQa.prompt) + "</p>" +
      '    <p class="qa-answer-a">' + escapeHtml(currentQa.answer) + "</p>" +
      "  </div>" +
      buildsHtml +
      "</div>";
  }

  function updatePressedStates() {
    document.querySelectorAll("[data-station]").forEach(function (btn) {
      if (btn.classList.contains("crew-chip")) return;
      btn.setAttribute("aria-pressed", btn.getAttribute("data-station") === activeStationId ? "true" : "false");
    });
  }

  function selectStation(stationId, options) {
    if (!studioData || !Array.isArray(studioData.stations)) return;
    const found = studioData.stations.find(function (s) { return s.id === stationId; });
    if (!found) return;

    activeStationId = found.id;
    activeQaIndex = 0;
    updatePressedStates();
    renderConsole(found);

    if (options && options.updateHash) {
      const targetHash = "#desk-" + found.id;
      if (window.location.hash !== targetHash && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", targetHash);
      }
    }

    if (options && options.scrollToStudio) {
      const studioEl = document.getElementById("studio");
      if (studioEl) studioEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function bindEvents() {
    function handleStationClick(e) {
      const btn = e.target.closest("[data-station]");
      if (!btn) return;
      const stationId = btn.getAttribute("data-station");
      const fromBuildChip = btn.classList.contains("crew-chip");
      selectStation(stationId, { updateHash: true, scrollToStudio: fromBuildChip });
    }

    if (hotspotsEl) {
      hotspotsEl.addEventListener("click", handleStationClick);
      hotspotsEl.addEventListener("keydown", function (e) {
        if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
        const buttons = Array.from(hotspotsEl.querySelectorAll(".station-pin"));
        const idx = buttons.indexOf(document.activeElement);
        if (idx === -1 || !buttons.length) return;
        e.preventDefault();
        const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        const nextBtn = buttons[(idx + delta + buttons.length) % buttons.length];
        nextBtn.focus();
        selectStation(nextBtn.getAttribute("data-station"), { updateHash: true });
      });
    }

    if (mobileDockEl) {
      mobileDockEl.addEventListener("click", handleStationClick);
    }

    document.querySelectorAll(".crew-chip[data-station]").forEach(function (chip) {
      chip.addEventListener("click", handleStationClick);
    });

    if (consoleEl) {
      consoleEl.addEventListener("click", function (e) {
        const qaBtn = e.target.closest("[data-qa-index]");
        if (!qaBtn || !studioData) return;
        const idx = Number(qaBtn.getAttribute("data-qa-index"));
        if (Number.isNaN(idx)) return;
        activeQaIndex = idx;
        const found = studioData.stations.find(function (s) { return s.id === activeStationId; });
        if (found) renderConsole(found);
      });
    }

    window.addEventListener("hashchange", function () {
      const match = /^#desk-([a-z0-9-]+)$/i.exec(window.location.hash || "");
      if (match) {
        selectStation(match[1].toLowerCase(), { updateHash: false });
      }
    });
  }

  async function init() {
    studioData = await loadStudioData();
    if (!studioData || !Array.isArray(studioData.stations)) return;

    const hashMatch = /^#desk-([a-z0-9-]+)$/i.exec(window.location.hash || "");
    if (hashMatch) {
      const candidate = hashMatch[1].toLowerCase();
      if (studioData.stations.some(function (s) { return s.id === candidate; })) {
        activeStationId = candidate;
      }
    }

    renderHotspots(studioData.stations);
    renderMobileDock(studioData.stations);
    renderChapters(studioData.chapters);

    const initial = studioData.stations.find(function (s) { return s.id === activeStationId; }) || studioData.stations[0];
    renderConsole(initial);
    bindEvents();
  }

  init();
})();
