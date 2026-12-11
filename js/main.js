/* ============================================================
   SETTINGS
   ============================================================ */

// Theme names must match the [data-theme="..."] blocks in css/style.css.
const THEMES = ["civic", "midnight", "sage", "parchment", "slate", "dusk", "sky", "lavender",
                "midnight-new", "dusk-new"];
// Marked "(new)" in the Theme menu while they're being tried out.
const NEW_THEMES = ["sky", "lavender", "midnight-new", "dusk-new"];

// Theme picked automatically when the mode or light/dark switch changes.
// The Theme menu can still override it.
const DEFAULT_THEMES = {
  normal: { light: "sky",      dark: "midnight-new" },
  nerd:   { light: "lavender", dark: "dusk-new" },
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

// Which side the first timeline panel sits on; they alternate from there.
const PANEL_START = "right";

// Connector line styles, repeated in order (mockup: dashed, solid, dashed, solid).
const CONNECTOR_STYLES = ["dashed", "solid"];

let content = null;

const state = (name) => document.documentElement.dataset[name];
// "v2": drafts saved before the mockup layout have a different shape; ignore them.
const draftKey = () => `draft:v2:${state("source")}`;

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
    document.getElementById("panels").textContent =
      `Could not load ${file}. Start the local server with: python3 serve.py`;
  }
}

// Builds the panels and table from the content, then fills every
// [data-path] element with the text for the current mode.
function render() {
  buildPanels();
  buildTable();

  const mode = state("mode");
  document.querySelectorAll("main [data-path]").forEach((el) => {
    const value = getPath(el.dataset.path)?.[mode] ?? "";
    const placeholder = placeholderFor(el.dataset.path);
    if (el.tagName === "TEXTAREA") {
      el.value = value;
      el.placeholder = placeholder;
      fitTextarea(el);
    } else {
      el.textContent = value;
      el.contentEditable = "plaintext-only";
      el.spellcheck = true;
      el.dataset.placeholder = placeholder;
    }
  });

  // Each face on the mode switch gets its own tooltip: tooltip.normal, tooltip.nerd.
  document.querySelectorAll("[data-switch='mode'] .switch-icon").forEach((icon) => {
    icon.dataset.tooltip = content.tooltip?.[icon.dataset.value] ?? "";
  });
  updateDocumentTitle();
  drawConnectors();
}

// One panel per section, alternating sides. A section can have "links",
// shown in the empty space beside its panel.
function buildPanels() {
  const timeline = document.getElementById("timeline");
  const container = document.getElementById("panels");
  const first = panelStartSide();
  const other = first === "right" ? "left" : "right";
  timeline.dataset.start = first;
  container.replaceChildren();

  content.sections.forEach((section, i) => {
    const panel = document.createElement("article");
    panel.className = `panel side-${i % 2 === 0 ? first : other}`;
    panel.append(makeEditable("h3", `sections.${i}.header`, "panel-label"));
    if ("subheader" in section) panel.append(makeEditable("h4", `sections.${i}.subheader`));
    panel.append(makeEditable("div", `sections.${i}.text`, "box"));

    if (section.links) {
      const aside = document.createElement("aside");
      aside.className = "panel-links";
      aside.append(makeEditable("h4", `sections.${i}.links.header`));
      const list = document.createElement("ul");
      section.links.items.forEach((item, j) => {
        const link = makeEditable("a", `sections.${i}.links.items.${j}.label`);
        link.href = item.url?.[state("mode")] || "#";
        link.target = "_blank";
        link.rel = "noopener";
        const li = document.createElement("li");
        li.append(link);
        list.append(li);
      });
      aside.append(list);
      panel.append(aside);
    }
    container.append(panel);
  });
}

function buildTable() {
  const table = document.getElementById("rep-table");
  const { columns, rows } = content.action;
  table.replaceChildren();

  const head = table.createTHead().insertRow();
  head.append(document.createElement("th")); // corner cell
  columns.forEach((_, c) => head.append(makeEditable("th", `action.columns.${c}`)));

  const body = table.createTBody();
  rows.forEach((_, r) => {
    const row = body.insertRow();
    const label = makeEditable("th", `action.rows.${r}`);
    label.scope = "row";
    row.append(label);
    // Filled in later (e.g. by a legislator lookup).
    columns.forEach(() => (row.insertCell().textContent = "—"));
  });
}

// Grow a textarea to fit its text, so the whole letter shows without scrolling.
function fitTextarea(el) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
}

function makeEditable(tag, path, className) {
  const el = document.createElement(tag);
  el.dataset.path = path;
  if (className) el.className = className;
  return el;
}

// Shown faintly in empty fields: "sections.1.header" -> "Empty header"
function placeholderFor(path) {
  const field = path.split(".").filter((k) => isNaN(k)).pop();
  const names = {
    title: "title", subtitle: "page sub header", intro: "intro",
    timelineHeading: "timeline heading", header: "header", subheader: "sub header",
    text: "text box", label: "link", letterHeader: "letter header",
    letter: "letter", tableHeader: "table header", columns: "column", rows: "row",
  };
  return `Empty ${names[field] ?? field}`;
}

function updateDocumentTitle() {
  document.title = content.title?.[state("mode")] || "USGovMod";
}

// ?start=left or ?start=right in the URL, otherwise PANEL_START.
function panelStartSide() {
  const fromUrl = new URLSearchParams(location.search).get("start");
  return ["left", "right"].includes(fromUrl) ? fromUrl : PANEL_START;
}

/* ---------- Connector lines between panels ---------- */

// From the middle of the inner side of each panel's box, across the gap,
// then down into the next panel's label. On narrow screens (panels stacked), a straight
// line down the middle.
function drawConnectors() {
  const svg = document.getElementById("connectors");
  const timeline = document.getElementById("timeline");
  const origin = timeline.getBoundingClientRect();
  const panels = [...document.querySelectorAll("#panels .panel")];
  const NS = "http://www.w3.org/2000/svg";
  const r = 14; // corner radius of the bend
  svg.replaceChildren();

  const rect = (el) => {
    const b = el.getBoundingClientRect();
    return { left: b.left - origin.left, right: b.right - origin.left,
             top: b.top - origin.top, bottom: b.bottom - origin.top,
             width: b.width, height: b.height };
  };
  const dot = (x, y) => {
    const c = document.createElementNS(NS, "circle");
    Object.entries({ cx: x, cy: y, r: 3.5 }).forEach(([k, v]) => c.setAttribute(k, v));
    svg.append(c);
  };

  for (let i = 0; i < panels.length - 1; i++) {
    const from = rect(panels[i].querySelector(".box"));
    const toPanel = rect(panels[i + 1]);
    const endX = toPanel.left + toPanel.width / 2;
    const endY = toPanel.top - 6;
    let d;

    const stacked = Math.abs((from.left + from.width / 2) - endX) < 40;
    if (stacked) {
      // Start below the whole panel, so the line skips any links box under it.
      const x = from.left + from.width / 2;
      const startY = rect(panels[i]).bottom + 6;
      d = `M ${x} ${startY} V ${endY}`;
      dot(x, startY);
    } else {
      const goingRight = endX > from.right;
      const startX = goingRight ? from.right : from.left;
      // Middle of the box, moved down past anything sitting in the gap
      // beside it (the timeline heading, a links box) so the line doesn't cross it.
      let startY = from.top + from.height / 2;
      const inGap = [...panels[i].querySelectorAll(".panel-links")];
      if (i === 0) inGap.push(timeline.querySelector(".timeline-heading"));
      inGap.map(rect).forEach((o) => {
        if (startY > o.top - 12 && startY < o.bottom + 12) startY = o.bottom + 16;
      });
      startY = Math.min(startY, from.bottom - 16);
      const dir = goingRight ? 1 : -1;
      d = `M ${startX} ${startY} H ${endX - dir * r} Q ${endX} ${startY} ${endX} ${startY + r} V ${endY}`;
      dot(startX, startY);
    }
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    if (CONNECTOR_STYLES[i % CONNECTOR_STYLES.length] === "dashed") path.classList.add("dashed");
    svg.append(path);
    dot(endX, endY);
  }
}

/* ---------- Editing ---------- */

// "sections.1.header" -> content.sections[1].header
function getPath(path) {
  return path.split(".").reduce((obj, key) => obj?.[key], content);
}

function onEdit(event) {
  const el = event.target.closest("[data-path]");
  if (!el) return;
  let value;
  if (el.tagName === "TEXTAREA") {
    value = el.value;
    fitTextarea(el);
  } else {
    // Browsers leave a stray line break when a field is emptied; clear it so
    // the placeholder shows again.
    if (el.innerText.trim() === "") el.textContent = "";
    value = el.innerText;
  }

  getPath(el.dataset.path)[state("mode")] = value;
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
    // "midnight-new" -> "Midnight (new)"
    const base = name.replace(/-new$/, "");
    option.textContent = base[0].toUpperCase() + base.slice(1) +
      (NEW_THEMES.includes(name) ? " (new)" : "");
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
// Redraw the connector lines whenever anything changes size.
new ResizeObserver(() => drawConnectors()).observe(document.getElementById("timeline"));
document.getElementById("download-btn").addEventListener("click", downloadJson);
document.getElementById("reset-btn").addEventListener("click", resetContent);
setUpSaving();
loadContent();
