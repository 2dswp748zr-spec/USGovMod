/* ============================================================
   SETTINGS
   ============================================================ */

// Theme names must match the [data-theme="..."] blocks in css/style.css.
const THEMES = ["civic", "midnight", "sage", "parchment", "slate", "dusk"];

// Theme picked automatically when the mode or light/dark switch changes.
// The Theme menu can still override it.
const DEFAULT_THEMES = {
  normal: { light: "civic", dark: "midnight" },
  nerd:   { light: "slate", dark: "dusk" },
};

// Content files. The "source" switch picks between them (temporary, for drafting).
const SOURCES = {
  ai:    "AI_Content.json",
  human: "Human_Content.json",
};

// Each switch row in index.html has a left value and a right value, and sets
// <html data-NAME="value"> so CSS can react, e.g. [data-mode="nerd"] .x { ... }
const SWITCHES = {
  scheme: { left: "light",  right: "dark" },
  mode:   { left: "normal", right: "nerd" },
  source: { left: "ai",     right: "human" },
};

let content = null;

const state = (name) => document.documentElement.dataset[name];
const draftKey = () => `draft:${state("source")}`;

/* ============================================================
   CONTENT
   Every text field in the JSON is { "normal": "...", "nerd": "..." }.
   ============================================================ */

async function loadContent() {
  const file = SOURCES[state("source")];
  try {
    const draft = localStorage.getItem(draftKey());
    if (draft) {
      content = JSON.parse(draft);
    } else {
      const response = await fetch(file, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      content = await response.json();
    }
    render();
    setStatus(draft ? "unsaved edits" : "click any text to edit");
  } catch (err) {
    console.error(`Could not load ${file}:`, err);
    document.getElementById("sections").textContent =
      `Could not load ${file}. Open this page through the local server (see README).`;
  }
}

// Builds the sections, then fills every [data-path] element with the
// text for the current mode.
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

  const mode = state("mode");
  document.querySelectorAll("[data-path]").forEach((el) => {
    el.textContent = getPath(el.dataset.path)?.[mode] ?? "";
    el.contentEditable = "plaintext-only";
    el.spellcheck = true;
    el.dataset.placeholder = placeholderFor(el.dataset.path);
  });

  updateDocumentTitle();
}

function makeEditable(tag, path) {
  const el = document.createElement(tag);
  el.dataset.path = path;
  return el;
}

// Shown faintly in empty fields: "sections.1.subheader" -> "Empty sub header"
function placeholderFor(path) {
  const field = path.split(".").pop();
  const names = { title: "title", subtitle: "page sub header", header: "header",
                  subheader: "sub header", text: "text box" };
  return `Empty ${names[field] ?? field}`;
}

function updateDocumentTitle() {
  document.title = content.title?.[state("mode")] || "USGovMod";
}

/* ---------- Editing ---------- */

// "sections.1.header" -> content.sections[1].header
function getPath(path) {
  return path.split(".").reduce((obj, key) => obj?.[key], content);
}

function onEdit(event) {
  const el = event.target.closest("[data-path]");
  if (!el) return;
  // Browsers leave a stray line break when a field is emptied; clear it so
  // the placeholder shows again.
  if (el.innerText.trim() === "") el.textContent = "";

  getPath(el.dataset.path)[state("mode")] = el.innerText;
  if (el.dataset.path === "title") updateDocumentTitle();
  localStorage.setItem(draftKey(), JSON.stringify(content));
  setStatus("unsaved edits");
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(content, null, 2) + "\n"], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = SOURCES[state("source")];
  link.click();
  URL.revokeObjectURL(link.href);
}

// DEV ONLY: serve.py accepts PUT /<file>.json. Remove with serve.py before launch.
async function saveToFile() {
  const file = SOURCES[state("source")];
  try {
    const response = await fetch(file, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    });
    if (!response.ok) throw new Error((await response.json()).error ?? `HTTP ${response.status}`);
    localStorage.removeItem(draftKey()); // the file now matches the page
    setStatus(`saved ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
  } catch (err) {
    console.error("Save failed:", err);
    setStatus(`save failed (${err.message}); try Download JSON`);
  }
}

// Shows the Save button only when the dev server says saving works.
async function setUpSaving() {
  try {
    const response = await fetch("_dev/save", { cache: "no-store" });
    if (!response.ok) return;
    document.getElementById("save-btn").hidden = false;
    document.getElementById("save-btn").addEventListener("click", saveToFile);
    document.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault();
        saveToFile();
      }
    });
  } catch {
    // No dev server (e.g. the public site): keep the button hidden.
  }
}

async function resetContent() {
  const file = SOURCES[state("source")];
  if (!confirm(`Discard your on-page edits and reload ${file}?`)) return;
  localStorage.removeItem(draftKey());
  await loadContent();
}

function setStatus(text) {
  document.getElementById("edit-status").textContent = `${SOURCES[state("source")]}: ${text}`;
}

/* ============================================================
   THEMES
   ============================================================ */

function applyTheme(name) {
  document.documentElement.dataset.theme = name;
  document.getElementById("theme-select").value = name;
  localStorage.setItem("theme", name);
}

function applyDefaultTheme() {
  applyTheme(DEFAULT_THEMES[state("mode")][state("scheme")]);
}

function setUpThemePicker() {
  const select = document.getElementById("theme-select");
  THEMES.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name[0].toUpperCase() + name.slice(1);
    select.append(option);
  });
  select.addEventListener("change", () => applyTheme(select.value));

  // ?theme=name in the URL wins, then the last theme used, then the default
  // for the current switches.
  const fromUrl = new URLSearchParams(location.search).get("theme");
  const saved = localStorage.getItem("theme");
  const theme = [fromUrl, saved].find((t) => THEMES.includes(t));
  theme ? applyTheme(theme) : applyDefaultTheme();
}

/* ============================================================
   SWITCH BOX
   ============================================================ */

// Updates the page and the switch's look. Does not trigger side effects.
function setSwitch(name, value) {
  const { right } = SWITCHES[name];
  const row = document.querySelector(`[data-switch="${name}"]`);
  document.documentElement.dataset[name] = value;
  localStorage.setItem(`switch:${name}`, value);
  row.querySelector(".switch").setAttribute("aria-checked", String(value === right));
  row.querySelectorAll(".switch-icon").forEach((icon) =>
    icon.classList.toggle("active", icon.dataset.value === value)
  );
}

// What else happens when the user flips a switch.
function onSwitchChanged(name) {
  if (name === "scheme") applyDefaultTheme();
  if (name === "mode") { applyDefaultTheme(); render(); }
  if (name === "source") loadContent();
}

function initialValue(name) {
  const { left, right } = SWITCHES[name];
  // ?mode=nerd (etc.) in the URL wins, then the saved choice.
  const fromUrl = new URLSearchParams(location.search).get(name);
  const saved = localStorage.getItem(`switch:${name}`);
  const choice = [fromUrl, saved].find((v) => v === left || v === right);
  if (choice) return choice;
  // First visit: follow the computer's light/dark setting.
  if (name === "scheme" && matchMedia("(prefers-color-scheme: dark)").matches) return right;
  return left;
}

function setUpSwitches() {
  Object.entries(SWITCHES).forEach(([name, { left, right }]) => {
    const row = document.querySelector(`[data-switch="${name}"]`);
    setSwitch(name, initialValue(name));

    const flipTo = (value) => {
      if (value === state(name)) return;
      setSwitch(name, value);
      onSwitchChanged(name);
    };
    // The toggle flips sides; clicking an icon picks that side.
    row.querySelector(".switch").addEventListener("click", () =>
      flipTo(state(name) === right ? left : right)
    );
    row.querySelectorAll(".switch-icon").forEach((icon) =>
      icon.addEventListener("click", () => flipTo(icon.dataset.value))
    );
  });
}

/* ============================================================
   START
   ============================================================ */

setUpSwitches();
setUpThemePicker();
document.querySelector("main").addEventListener("input", onEdit);
document.getElementById("download-btn").addEventListener("click", downloadJson);
document.getElementById("reset-btn").addEventListener("click", resetContent);
setUpSaving();
loadContent();
