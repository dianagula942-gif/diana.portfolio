"use strict";

function setupCertificates() {
  const tabs = [...document.querySelectorAll(".certificate-tabs [role='tab']")];
  const categories = tabs.map(tab => tab.id.replace("certificate-tab-", ""));
  const menu = byId("certificates-menu");
  const dialog = byId("certificate-dialog");
  const viewer = byId("certificate-viewer");
  const stage = byId("certificate-stage");
  const image = byId("preview-image");
  const message = byId("preview-error");
  const zoomGroup = byId("certificate-zoom");
  const zoomIn = byId("certificate-zoom-in");
  const zoomOut = byId("certificate-zoom-out");
  const fullscreen = byId("certificate-fullscreen");
  const openPdf = byId("certificate-open-pdf");
  const download = byId("certificate-download");
  const siteRoot = new URL(".", document.baseURI);
  const checks = new Map();
  const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
  const zoomLevels = [100, 125, 150, 200, 250, 300];
  let zoomIndex = 0;
  let opener;

  async function findAsset(path, format) {
    const href = webUrl(path, true);
    if (!href.startsWith(siteRoot.href)) return "";
    const pathname = new URL(href).pathname;
    const validExtension = format === "pdf" ? /\.pdf$/i : /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;
    if (!validExtension.test(pathname)) return "";
    if (siteRoot.protocol === "file:") return href;
    if (!checks.has(href)) {
      checks.set(href, fetch(href, { method: "HEAD", signal: AbortSignal.timeout(8000) })
        .then(response => response.ok && !response.headers.get("content-type")?.includes("text/html"))
        .catch(() => false));
    }
    return await checks.get(href) ? href : "";
  }

  function credentialUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }

  function setZoom(index) {
    zoomIndex = index;
    stage.style.setProperty("--certificate-zoom", zoomLevels[index] / 100);
    byId("certificate-zoom-value").textContent = zoomLevels[index] + "%";
    zoomOut.disabled = index === 0;
    zoomIn.disabled = index === zoomLevels.length - 1;
  }

  function showPreview(certificate, trigger) {
    opener = trigger;
    byId("preview-title").textContent = certificate.title;
    const issuer = byId("certificate-preview-issuer");
    issuer.textContent = certificate.issuer || "";
    issuer.hidden = !certificate.issuer;
    openPdf.hidden = !certificate.document;
    if (certificate.document) openPdf.href = certificate.document;
    download.href = certificate.document || certificate.image;
    download.hidden = false;
    stage.hidden = !certificate.image;
    zoomGroup.hidden = !certificate.image;
    fullscreen.hidden = !certificate.image || !document.fullscreenEnabled || !viewer.requestFullscreen;
    setZoom(0);
    stage.scrollTo(0, 0);
    message.hidden = Boolean(certificate.image);
    message.textContent = "Open the original PDF to view the certificate.";
    if (certificate.image) {
      image.alt = "Certificate for " + certificate.title;
      image.src = certificate.image;
    }
    dialog.showModal();
  }

  image.addEventListener("error", () => {
    stage.hidden = true;
    zoomGroup.hidden = true;
    fullscreen.hidden = true;
    message.textContent = "The certificate image is unavailable.";
    message.hidden = false;
    download.hidden = openPdf.hidden;
  });
  zoomIn.addEventListener("click", () => setZoom(zoomIndex + 1));
  zoomOut.addEventListener("click", () => setZoom(zoomIndex - 1));
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === viewer) await document.exitFullscreen();
      else await viewer.requestFullscreen();
    } catch {
      fullscreen.hidden = true;
      byId("close-preview").focus();
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreen.setAttribute("aria-pressed", String(document.fullscreenElement === viewer));
  });
  byId("close-preview").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (document.fullscreenElement === viewer) document.exitFullscreen().catch(() => {});
    image.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });

  function certificateCard(certificate, categoryLabel) {
    const { id, title, issuer, dateIssued, image, document, thumbnail, credential } = certificate;
    const { card, body } = workCard(certificate, "Certificate", thumbnail || image);
    card.classList.add("certificate-card");
    const heading = body.querySelector("h3");
    heading.id = "credential-" + id;
    body.prepend(element("p", "certificate-category", categoryLabel));
    if (issuer) body.append(element("p", "certificate-issuer", issuer));
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateIssued || "")) {
      const date = new Date(dateIssued);
      if (!Number.isNaN(date.getTime())) {
        const time = element("time", "meta", dateFormat.format(date));
        time.dateTime = dateIssued;
        body.append(time);
      }
    }

    const actions = element("div", "certificate-actions");
    const view = element("button", "button primary", "View Certificate");
    view.type = "button";
    view.setAttribute("aria-haspopup", "dialog");
    view.addEventListener("click", () => showPreview(certificate, view));
    const save = link("Download Certificate", document || image, "button secondary", "down");
    save.download = "";
    actions.append(view, save);
    const officialUrl = credentialUrl(credential);
    if (officialUrl) {
      const verify = link("Verify Credential", officialUrl, "button certificate-verify", "link");
      verify.target = "_blank";
      verify.rel = "noopener";
      actions.append(verify);
    }
    for (const control of actions.children) control.setAttribute("aria-describedby", heading.id);
    body.append(actions);

    const media = card.querySelector(".work-media");
    const photo = media.querySelector("img");
    if (photo) {
      photo.alt = "";
      media.classList.add("has-certificate-image");
      // The visible View Certificate control provides the equivalent keyboard action.
      media.addEventListener("click", () => {
        if (!photo.hidden) showPreview(certificate, view);
      });
    } else {
      media.replaceChildren(tile("file"), element("span", "", "PDF certificate"));
    }
    return card;
  }

  async function render(category, tab, panel) {
    const certificates = (window.certificateData || []).filter(entry => entry.category === category);
    const records = await Promise.all(certificates.map(async entry => {
      const [image, document, thumbnail] = await Promise.all([
        findAsset(entry.image, "image"), findAsset(entry.document, "pdf"), findAsset(entry.thumbnail, "image")
      ]);
      return image || document ? { ...entry, image, document, thumbnail } : null;
    }));
    const categoryLabel = category === "dict" ? "DICT Certificates" : "Coursera Certificates";
    const cards = records.filter(Boolean).map(record => certificateCard(record, categoryLabel));
    const count = tab.querySelector(".certificate-count");
    count.textContent = cards.length;
    count.hidden = false;
    const grid = panel.querySelector(".certificate-grid");
    if (cards.length) grid.append(...cards);
    else grid.append(emptyCard("Certificates will be added soon.", "", "award"));
    panel.querySelector(".certificate-status").hidden = true;
  }

  function select(category, updateUrl = false) {
    tabs.forEach((tab, index) => {
      const selected = category === categories[index];
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      byId(tab.getAttribute("aria-controls")).hidden = !selected;
    });
    const hash = "#certificates-" + category;
    for (const link of menu.querySelectorAll("a")) {
      if (link.hash === hash) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    if (updateUrl && location.hash !== hash) history.replaceState(null, "", hash);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(categories[index], true));
    tab.addEventListener("keydown", event => {
      const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(categories[next], true);
      tabs[next].focus();
    });
    render(categories[index], tab, byId(tab.getAttribute("aria-controls")));
  });
  function syncHash() {
    if (location.hash === "#certificates-coursera") select("coursera");
    else if (["#certificates", "#certificates-dict"].includes(location.hash)) select("dict");
  }
  window.addEventListener("hashchange", syncHash);
  syncHash();
}

setupCertificates();
