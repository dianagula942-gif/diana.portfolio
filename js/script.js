"use strict";

const data = window.portfolioData;
const byId = id => document.getElementById(id);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function icon(name) {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  const use = document.createElementNS(namespace, "use");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function text(id, value) {
  if (value) byId(id).textContent = value;
}

function webUrl(value, allowLocalFiles = false) {
  if (!value?.trim()) return "";
  try {
    const url = new URL(value, document.baseURI);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    if (allowLocalFiles && url.protocol === "file:" && location.protocol === "file:") return url.href;
  } catch {
    return "";
  }
  return "";
}

function link(label, href, className, iconName, iconOnly = false) {
  const anchor = element("a", className);
  anchor.href = href;
  if (iconOnly) anchor.setAttribute("aria-label", label);
  if (!iconOnly) anchor.append(label);
  if (iconName) anchor.append(icon(iconName));
  return anchor;
}

function tile(iconName) {
  const node = element("span", "icon-tile");
  node.append(icon(iconName));
  return node;
}

function emptyCard(title, description, iconName) {
  const card = element("div", "empty-card");
  const copy = element("div");
  copy.append(element("h3", "", title));
  if (description) copy.append(element("p", "", description));
  card.append(tile(iconName), copy);
  return card;
}

function renderPerson() {
  const person = data.person;
  if (person.name) {
    const title = person.name + " | Student Portfolio";
    document.title = title;
    document.querySelector('meta[property="og:title"]').content = title;
    for (const brand of document.querySelectorAll("[data-brand]")) brand.textContent = person.name;
    text("hero-title", person.name);
    text("copyright-name", person.name);
  }
  const monogram = person.monogram || person.name.trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join("");
  if (monogram) {
    for (const mark of document.querySelectorAll("[data-monogram]")) mark.textContent = monogram.toUpperCase();
  }
  text("hero-role", person.role);
  text("hero-intro", person.intro);
  text("copyright-year", String(new Date().getFullYear()));
  const description = person.metaDescription || person.intro;
  if (description) {
    document.querySelector('meta[name="description"]').content = description;
    document.querySelector('meta[property="og:description"]').content = description;
  }
  const photoUrl = webUrl(person.photo, true);
  if (photoUrl) {
    const photo = byId("profile-photo");
    photo.alt = person.photoAlt || (person.name ? "Portrait of " + person.name : "Portfolio owner portrait");
    photo.addEventListener("load", () => {
      photo.hidden = false;
      byId("portrait-placeholder").hidden = true;
    }, { once: true });
    photo.addEventListener("error", () => {
      byId("portrait-placeholder").lastElementChild.textContent = "Profile photo unavailable";
    }, { once: true });
    photo.src = photoUrl;
  }
}

function workCard(item, type, imageUrl) {
  const card = element("article", "work-card");
  const media = element("div", "work-media");
  const fallback = element("span", "", type + " image unavailable");
  media.append(fallback);
  if (imageUrl) {
    const image = element("img");
    image.alt = item.imageAlt || item.title;
    image.loading = "lazy";
    image.decoding = "async";
    fallback.hidden = true;
    image.addEventListener("error", () => {
      image.hidden = true;
      fallback.hidden = false;
    }, { once: true });
    image.src = imageUrl;
    media.append(image);
  }
  const body = element("div", "work-body");
  body.append(element("h3", "", item.title));
  card.append(media, body);
  return { card, body };
}

function renderLinks() {
  const labels = ["github", "linkedin", "facebook", "link"];
  const socials = data.socials.map(item => ({
    label: item.label,
    href: webUrl(item.url),
    icon: labels.includes(item.icon) ? item.icon : "link"
  })).filter(item => item.label && item.href);
  const username = data.github.username.trim();
  if (validGitHubUsername(username) && !socials.some(item => item.icon === "github")) {
    socials.push({ label: "GitHub", href: "https://github.com/" + username, icon: "github" });
  }
  for (const id of ["hero-socials", "footer-socials"]) {
    const container = byId(id);
    for (const item of socials) container.append(link(item.label, item.href, "social-link", item.icon, true));
    container.hidden = !container.childElementCount;
  }
  const contact = byId("contact-links");
  const email = data.person.email.trim();
  if (/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) {
    contact.append(link(email, "mailto:" + encodeURIComponent(email).replace("%40", "@"), "social-link", "mail"));
  }
  for (const item of socials) contact.append(link(item.label, item.href, "social-link", item.icon));
  if (!contact.childElementCount) contact.append(element("p", "meta", "Contact links to be added."));
}

async function setupResume() {
  text("resume-summary", data.resume.summary);
  const url = webUrl(data.resume.file);
  if (!url) return;
  text("resume-status", "Checking résumé availability…");
  try {
    const response = await fetch(url, {
      headers: { Range: "bytes=0-4" },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok || !response.body) throw new Error("Résumé unavailable");
    const reader = response.body.getReader();
    let signature = "";
    try {
      while (signature.length < 5) {
        const { value, done } = await reader.read();
        if (done) break;
        signature += String.fromCharCode(...value.subarray(0, 5 - signature.length));
      }
    } finally {
      await reader.cancel();
    }
    if (signature !== "%PDF-") throw new Error("Invalid PDF");
  } catch {
    text("resume-status", "The configured résumé PDF is unavailable.");
    return;
  }
  for (const id of ["hero-resume", "resume-download", "resume-preview"]) byId(id).href = url;
  byId("resume-preview").hidden = !data.resume.preview;
  for (const id of ["hero-resume", "resume-links"]) byId(id).hidden = false;
  byId("resume-status").hidden = true;
}

function validGitHubUsername(username) {
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username);
}

function setupContact() {
  text("contact-intro", data.contact.intro);
  const form = byId("contact-form");
  const button = form.querySelector("button[type='submit']");
  const status = byId("form-status");
  const endpoint = data.contact.endpoint.trim() ? webUrl(data.contact.endpoint) : "";
  const configured = endpoint.startsWith("https://");
  if (configured) {
    button.disabled = false;
    text("form-note", "All fields are required.");
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!configured || button.disabled) return;
    for (const field of form.querySelectorAll("input, textarea")) field.value = field.value.trim();
    if (!form.reportValidity()) return;
    const payload = Object.fromEntries(new FormData(form));
    button.disabled = true;
    status.hidden = false;
    status.textContent = "Sending message…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) throw new Error("Message not accepted");
      const type = response.headers.get("content-type") || "";
      if (type.includes("json")) {
        const result = await response.json();
        if (result?.ok === false || result?.success === false || result?.error || result?.errors?.length) {
          throw new Error("Message not accepted");
        }
      }
      form.reset();
      status.textContent = "The contact service accepted your message.";
    } catch {
      status.textContent = "Could not confirm submission. Your message is still in the form.";
    } finally {
      button.disabled = false;
    }
  });
}

function setupNavigation() {
  const menu = byId("nav-links");
  const toggle = document.querySelector(".menu-toggle");
  const nav = menu.closest("nav");
  const compact = matchMedia("(max-width: 920px)");
  const header = document.querySelector(".site-header");
  const controls = [...menu.querySelectorAll(":scope > li > :is(a, button)")];
  const sections = controls.map(control => byId(control.dataset.section || control.hash.slice(1)));
  const dropdowns = controls.filter(control => control.matches(".nav-toggle")).map(button => {
    const list = byId(button.getAttribute("aria-controls"));
    return { button, list, links: [...list.querySelectorAll("a")], item: button.closest("li") };
  });
  let openDropdown;
  function setDropdown(next) {
    if (openDropdown) {
      openDropdown.button.setAttribute("aria-expanded", "false");
      openDropdown.list.hidden = true;
    }
    openDropdown = next;
    if (next) {
      next.button.setAttribute("aria-expanded", "true");
      next.list.hidden = false;
    }
  }
  function setMenu(open) {
    if (!open) setDropdown();
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
  }
  function updateLayout() {
    if (compact.matches && menu.contains(document.activeElement)) {
      toggle.hidden = false;
      toggle.focus();
    }
    const focusedToggle = document.activeElement === toggle;
    setMenu(false);
    toggle.hidden = !compact.matches;
    if (focusedToggle && !compact.matches) controls[0].focus();
  }
  nav.classList.add("menu-enabled");
  updateLayout();
  compact.addEventListener("change", updateLayout);
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") === "false"));
  for (const dropdown of dropdowns) {
    const { button, list, links, item } = dropdown;
    button.addEventListener("click", () => setDropdown(list.hidden ? dropdown : undefined));
    item.addEventListener("keydown", event => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      if (event.target === button && ["Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (openDropdown !== dropdown) setDropdown(dropdown);
      const index = links.indexOf(event.target);
      const last = links.length - 1;
      const next = {
        ArrowDown: index === last ? 0 : index + 1,
        ArrowUp: index <= 0 ? last : index - 1,
        Home: 0,
        End: last
      }[event.key];
      links[next].focus();
    });
    item.addEventListener("focusout", event => {
      if (!compact.matches && openDropdown === dropdown &&
          event.relatedTarget && !item.contains(event.relatedTarget)) setDropdown();
    });
    for (const link of links) {
      link.addEventListener("click", () => {
        setMenu(false);
        byId(button.dataset.section).focus({ preventScroll: true });
      });
    }
  }
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (openDropdown) {
      const { button } = openDropdown;
      setDropdown();
      button.focus();
    } else if (menu.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!nav.contains(event.target)) setMenu(false);
    if (openDropdown && !openDropdown.item.contains(event.target)) setDropdown();
  });
  for (const [index, control] of controls.entries()) {
    if (control.matches(".nav-toggle")) continue;
    control.addEventListener("click", () => {
      if (!compact.matches) return;
      setMenu(false);
      sections[index].tabIndex = -1;
      sections[index].focus({ preventScroll: true });
    });
  }
  let pending = false;
  function updateActive() {
    pending = false;
    let active = 0;
    const cutoff = header.offsetHeight + 28;
    for (const [index, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= cutoff) active = index;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = sections.length - 1;
    for (const [index, control] of controls.entries()) {
      if (index === active) control.setAttribute("aria-current", "location");
      else control.removeAttribute("aria-current");
    }
  }
  function scheduleUpdate() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updateActive);
    }
  }
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--header-height", header.offsetHeight + "px");
    scheduleUpdate();
  }).observe(header);
  updateActive();
}

function setupReveals() {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -12% 0px" });
  for (const section of document.querySelectorAll(".section")) observer.observe(section);
}

renderPerson();
renderLinks();
setupContact();
setupNavigation();
setupReveals();
setupResume();
