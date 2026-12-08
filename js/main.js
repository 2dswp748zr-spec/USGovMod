// Theme names must match the [data-theme="..."] blocks in css/style.css.
const THEMES = ["civic", "midnight", "sage", "parchment", "slate", "dusk"];
const THEME_KEY = "theme";
const DRAFT_KEY = "contentDraft"; // unsaved on-page edits, kept in this browser

let content = null;

/* ---------- Loading and rendering ---------- */

async function fetchFileContent() {
  const response = await fetch("content.json", { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function loadContent() {
  try {
    const draft = localStorage.getItem(DRAFT_KEY);
    content = draft ? JSON.parse(draft) : await fetchFileContent();
    render();
    setStatus(draft ? "Showing your unsaved edits" : "Click any text to edit");
  } catch (err) {
    console.error("Could not load content.json:", err);
    document.getElementById("sections").textContent =
      "Could not load content.json. Open this page through a local server (see README).";
  }
}

// Builds the sections from content.sections, then fills every [data-path] element.
function render() {
  const container = document.getElementById("sections");
  container.replaceChildren();

  content.sections.forEach((section, i) => {
    const el = document.createElement("section");
    el.className = "section";
    el.append(makeEditable("h2", `sections.${i}.header`));
    if ("subheader" in section) el.append(makeEditable("h3", `sections.${i}.subheader`));

    const box = makeEditable("div", `sections.${i}.text`);
    box.classList.add("box");
    el.append(box);

    container.append(el);
  });

  document.querySelectorAll("[data-path]").forEach((el) => {
    el.textContent = getPath(el.dataset.path) ?? "";
    el.contentEditable = "plaintext-only";
    el.spellcheck = true;
  });

  document.title = content.title;
}

function makeEditable(tag, path) {
  const el = document.createElement(tag);
  el.dataset.path = path;
  return el;
}

/* ---------- Editing ---------- */

// "sections.1.header" -> content.sections[1].header
function getPath(path) {
  return path.split(".").reduce((obj, key) => obj?.[key], content);
}

function setPath(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((obj, key) => obj[key], content)[last] = value;
}

function onEdit(event) {
  const el = event.target.closest("[data-path]");
  if (!el) return;
  setPath(el.dataset.path, el.innerText);
  if (el.dataset.path === "title") document.title = el.innerText;
  localStorage.setItem(DRAFT_KEY, JSON.stringify(content));
  setStatus("Edited (saved in this browser, not in content.json yet)");
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(content, null, 2) + "\n"], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "content.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

async function resetContent() {
  if (!confirm("Discard your on-page edits and reload content.json?")) return;
  localStorage.removeItem(DRAFT_KEY);
  await loadContent();
}

function setStatus(text) {
  document.getElementById("edit-status").textContent = text;
}

/* ---------- Themes ---------- */

function applyTheme(name) {
  document.documentElement.dataset.theme = name;
  localStorage.setItem(THEME_KEY, name);
}

function setUpThemePicker() {
  const select = document.getElementById("theme-select");
  // ?theme=name in the URL wins, then the saved choice, then the first theme.
  const fromUrl = new URLSearchParams(location.search).get("theme");
  const saved = localStorage.getItem(THEME_KEY);
  const current = [fromUrl, saved].find((t) => THEMES.includes(t)) || THEMES[0];

  THEMES.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name[0].toUpperCase() + name.slice(1);
    select.append(option);
  });

  select.value = current;
  applyTheme(current);
  select.addEventListener("change", () => applyTheme(select.value));
}

/* ---------- Switch box ---------- */

// Each switch row has a left value, a right value and sets
// <html data-NAME="value">, so CSS can react to it, e.g.
//   [data-mode="nerd"] .something { ... }
const SWITCHES = {
  mode: { left: "normal", right: "nerd" },
};

function setSwitch(name, value) {
  const { left, right } = SWITCHES[name];
  const row = document.querySelector(`[data-switch="${name}"]`);
  document.documentElement.dataset[name] = value;
  localStorage.setItem(`switch:${name}`, value);
  row.querySelector(".switch").setAttribute("aria-checked", String(value === right));
  row.querySelectorAll(".switch-icon").forEach((icon) =>
    icon.classList.toggle("active", icon.dataset.value === value)
  );
}

function setUpSwitches() {
  Object.entries(SWITCHES).forEach(([name, { left, right }]) => {
    const row = document.querySelector(`[data-switch="${name}"]`);
    // ?mode=nerd in the URL wins, then the saved choice, then the left side.
    const fromUrl = new URLSearchParams(location.search).get(name);
    const saved = localStorage.getItem(`switch:${name}`);
    setSwitch(name, [fromUrl, saved].find((v) => v === left || v === right) || left);

    // The toggle flips sides; clicking an icon picks that side.
    row.querySelector(".switch").addEventListener("click", () => {
      const current = document.documentElement.dataset[name];
      setSwitch(name, current === right ? left : right);
    });
    row.querySelectorAll(".switch-icon").forEach((icon) =>
      icon.addEventListener("click", () => setSwitch(name, icon.dataset.value))
    );
  });
}

/* ---------- Start ---------- */

setUpThemePicker();
setUpSwitches();
document.querySelector("main").addEventListener("input", onEdit);
document.getElementById("download-btn").addEventListener("click", downloadJson);
document.getElementById("reset-btn").addEventListener("click", resetContent);
loadContent();
