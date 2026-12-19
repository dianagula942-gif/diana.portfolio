"use strict";

function setupAiReports() {
  const tabs = [...document.querySelectorAll(".report-tabs [role='tab']")];
  const categories = tabs.map(tab => tab.id.replace("tab-", ""));
  const reportLinks = [...byId("reports-menu").querySelectorAll("a")];
  const dialog = byId("report-dialog");
  const previewContainer = byId("report-preview");
  const previewError = byId("report-preview-error");
  const siteRoot = new URL(".", document.baseURI);
  const files = new Map();
  const rendered = new Set();
  const previewFormats = {
    mp4: "video",
    webm: "video",
    pdf: "frame",
    html: "frame",
    htm: "frame",
    jpg: "image",
    jpeg: "image",
    png: "image",
    webp: "image",
    gif: "image",
    avif: "image",
    svg: "image"
  };
  let opener;
  let activePlayer;

  function reportAsset(path) {
    const href = webUrl(path, true);
    if (!href.startsWith(siteRoot.href)) return null;
    const extension = new URL(href).pathname.split(".").pop().toLowerCase();
    return { href, format: previewFormats[extension], extension };
  }

  function available(asset) {
    if (!asset) return Promise.resolve(null);
    if (siteRoot.protocol === "file:") return Promise.resolve(asset);
    if (!files.has(asset.href)) {
      const request = fetch(asset.href, {
        method: "HEAD",
        redirect: "error",
        signal: AbortSignal.timeout(8000)
      }).then(response => {
        const servedAsHtml = response.headers.get("content-type")?.includes("text/html");
        const expectsHtml = asset.extension === "html" || asset.extension === "htm";
        return response.ok && (!servedAsHtml || expectsHtml) ? asset : null;
      }).catch(() => null);
      files.set(asset.href, request);
    }
    return files.get(asset.href);
  }

  function openPreview(report, asset, button) {
    opener = button;
    text("report-preview-title", report.title);
    previewError.hidden = true;
    let media;
    if (asset.format === "image") {
      media = element("img");
      media.alt = report.title;
    } else {
      media = element("iframe");
      media.title = report.title;
      if (asset.extension !== "pdf") media.setAttribute("sandbox", "allow-scripts");
    }
    media.addEventListener("error", () => {
      previewError.hidden = false;
    }, { once: true });
    media.src = asset.href;
    previewContainer.replaceChildren(media);
    dialog.showModal();
  }

  byId("close-report-preview").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    previewContainer.replaceChildren();
    opener?.focus({ preventScroll: true });
  });

  function addVideoPlayer(report, preview, media, body, headingId) {
    const play = element("button", "report-play");
    play.type = "button";
    play.setAttribute("aria-describedby", headingId);
    const label = element("span", "button primary");
    label.append(icon("play"), "Play video");
    play.append(label);
    const status = element("p", "meta");
    status.setAttribute("role", "status");
    media.append(play);
    body.append(status);
    let resumeAt = 0;

    play.addEventListener("click", () => {
      activePlayer?.close();
      const video = element("video", "report-video");
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("aria-label", report.title);
      function close() {
        resumeAt = video.currentTime || resumeAt;
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.remove();
        play.hidden = false;
        activePlayer = null;
      }
      if (resumeAt) {
        video.addEventListener("loadedmetadata", () => {
          if (resumeAt < video.duration) video.currentTime = resumeAt;
        }, { once: true });
      }
      video.addEventListener("error", () => {
        if (activePlayer?.video !== video) return;
        const hadFocus = document.activeElement === video;
        close();
        status.textContent = "The video could not be loaded. Select Play video to try again.";
        if (hadFocus) play.focus();
      }, { once: true });
      status.textContent = "";
      play.hidden = true;
      video.src = preview.href;
      media.append(video);
      activePlayer = { video, close };
      video.focus({ preventScroll: true });
      // If the browser requires another gesture, its native Play control remains available.
      video.play().catch(() => {});
    });
  }

  function reportCard(report, file, preview) {
    const chapter = report.category === "by-chapter";
    const kind = chapter ? "Report" : "Presentation";
    const thumbnail = reportAsset(report.thumbnail);
    const { card, body } = workCard({ ...report, imageAlt: report.thumbnailAlt || "" }, kind, thumbnail?.href);
    card.classList.add("report-card");
    card.id = "report-" + report.id;
    const heading = body.querySelector("h3");
    heading.id = card.id + "-title";
    const media = card.querySelector(".work-media");
    const fallback = media.querySelector("span");
    fallback.classList.add("report-media-fallback");
    fallback.replaceChildren(tile("file"), document.createTextNode(kind + " thumbnail unavailable"));
    const image = media.querySelector("img");
    if (image) image.alt = report.thumbnailAlt || "";
    const meta = element("p", "report-meta meta");
    const numberLabel = report.numberLabel || (chapter ? "Chapter" : "Slide");
    const number = report.number == null ? "" : numberLabel + " " + report.number;
    const type = report.type || (file || preview).extension.toUpperCase();
    if (number) meta.append(element("span", "report-number", number));
    const format = element("span", "report-format");
    format.append(icon("file"), type);
    meta.append(format);
    body.prepend(meta);
    if (report.topic && report.topic !== report.title) body.append(element("p", "meta", report.topic));
    if (report.description) body.append(element("p", "", report.description));

    const actions = element("div", "actions");
    if (preview?.format === "video") {
      addVideoPlayer(report, preview, media, body, heading.id);
    } else if (preview) {
      const view = element("button", "button primary", "View " + kind);
      view.type = "button";
      view.setAttribute("aria-haspopup", "dialog");
      view.setAttribute("aria-describedby", heading.id);
      view.addEventListener("click", () => openPreview(report, preview, view));
      actions.append(view);
    }
    if (file) {
      const download = link("Download " + kind, file.href, "button secondary", "down");
      download.download = "";
      download.setAttribute("aria-describedby", heading.id);
      actions.append(download);
    }
    if (actions.childElementCount) body.append(actions);
    return card;
  }

  async function renderCategory(category, panel) {
    if (rendered.has(category)) return;
    rendered.add(category);
    const grid = panel.querySelector(".card-grid");
    const status = panel.querySelector(".report-status");
    const entries = (window.aiReports || []).filter(report => report.category === category);
    entries.sort((a, b) => {
      const order = report => report.number == null ? Infinity : Number(report.number);
      return order(a) - order(b) || a.title.localeCompare(b.title);
    });
    const cards = await Promise.all(entries.map(async report => {
      const previewAsset = reportAsset(report.preview);
      const [file, suppliedPreview] = await Promise.all([
        available(reportAsset(report.file)),
        previewAsset?.format ? available(previewAsset) : null
      ]);
      const preview = suppliedPreview || (file?.format ? file : null);
      return file || preview ? reportCard(report, file, preview) : null;
    }));
    const availableCards = cards.filter(Boolean);
    if (availableCards.length) grid.append(...availableCards);
    else grid.append(emptyCard(
      category === "by-chapter" ? "No chapter reports available" : "No slide presentations available",
      "Files will appear here when they’re available to view or download.",
      "file"
    ));
    status.textContent = availableCards.length && availableCards.length < entries.length ?
      "Some files are temporarily unavailable." : "";
    status.hidden = !status.textContent;
  }

  function select(category, updateUrl = false) {
    tabs.forEach((tab, index) => {
      const active = categories[index] === category;
      const panel = byId(tab.getAttribute("aria-controls"));
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
      if (active) renderCategory(category, panel);
    });
    if (activePlayer?.video.closest(".report-panel").hidden) activePlayer.close();
    const hash = "#reports-" + category;
    for (const link of reportLinks) {
      if (link.hash === hash) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    if (updateUrl && location.hash !== hash) history.replaceState(null, "", hash);
  }

  const categoryFromHash = () => categories.find(category => location.hash === "#reports-" + category);

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(categories[index], true));
    tab.addEventListener("keydown", event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(categories[next], true);
      tabs[next].focus();
    });
  });
  window.addEventListener("hashchange", () => {
    const category = categoryFromHash();
    if (category) select(category);
  });
  select(categoryFromHash() || categories[0]);
}

setupAiReports();
