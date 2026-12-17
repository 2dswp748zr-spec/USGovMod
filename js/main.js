/* ============================================================
   SETTINGS
   ============================================================ */

// Theme names must match the [data-theme="..."] blocks in css/style.css.
const THEMES = ["civic", "midnight", "sage", "parchment", "slate", "dusk", "sky", "lavender",
                "midnight-new", "dusk-new"];
// Marked "(new)" in the Theme menu while they're being tried out.
const NEW_THEMES = ["sky", "lavender", "midnight-new", "dusk-new"];

// Reading levels. Every text field in the content files has one version per
// level. Visitors see the first; the others can be opened with ?mode=normal
// or ?mode=in-depth in the URL (there's no on-page switch).
const LEVELS = ["medium", "normal", "in-depth"];

// Theme picked automatically for each level when the light/dark switch changes.
// The Theme menu can still override it.
const DEFAULT_THEMES = {
  medium:     { light: "sky",      dark: "midnight-new" },
  normal:     { light: "sky",      dark: "midnight-new" },
  "in-depth": { light: "lavender", dark: "dusk-new" },
};

// The page's text: every word in it is typed by hand.
const CONTENT_FILE = "Human_Content.json";

// Each switch row in index.html has a left value and a right value, and sets
// <html data-NAME="value"> so CSS can react, e.g. [data-scheme="dark"] .x { ... }
const SWITCHES = {
  scheme: { left: "light",  right: "dark" },
  format: { left: "raw",    right: "formatted" },
};

// Which side the first timeline panel sits on; they alternate from there.
const PANEL_START = "right";

// Connector line styles, repeated in order (mockup: dashed, solid, dashed, solid).
const CONNECTOR_STYLES = ["dashed", "solid"];

let content = null;

const state = (name) => document.documentElement.dataset[name];
// True only when the page is served by serve.py on this computer (see START).
// Everywhere else, e.g. GitHub Pages, the dev tools stay hidden and off.
const isDev = () => state("dev") === "true";
// "v2": drafts saved before the mockup layout have a different shape; ignore them.
// ("human" is kept from when there were two files, so existing drafts still load.)
const draftKey = () => "draft:v2:human";

/* ============================================================
   CONTENT
   Every text field in the JSON is
   { "normal": "...", "medium": "...", "in-depth": "..." }.
   ============================================================ */

// Older files and saved drafts used { normal, nerd }. Rename "nerd" to
// "in-depth" so nothing written before the change is lost.
function upgradeContent(node) {
  if (Array.isArray(node)) node.forEach(upgradeContent);
  else if (node && typeof node === "object") {
    if (typeof node.nerd === "string" && !("in-depth" in node)) {
      node["in-depth"] = node.nerd;
      delete node.nerd;
    }
    Object.values(node).forEach(upgradeContent);
  }
  return node;
}

async function loadContent() {
  const file = CONTENT_FILE;
  try {
    const draft = isDev() ? localStorage.getItem(draftKey()) : null;
    if (draft) {
      content = upgradeContent(JSON.parse(draft));
    } else {
      const response = await fetch(file, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      content = upgradeContent(await response.json());
    }
    render();
    setEditStatus();
  } catch (err) {
    console.error(`Could not load ${file}:`, err);
    document.getElementById("panels").textContent = isDev()
      ? `Could not load ${file}. Start the local server with: python3 serve.py`
      : "Sorry, the page text didn't load. Try refreshing.";
  }
}

// Builds the panels and table from the content, then fills every
// [data-path] element with the text for the current mode.
function render() {
  buildPanels();
  buildTable();

  const mode = state("mode");
  const formatted = state("format") === "formatted";
  document.querySelectorAll("main [data-path]").forEach((el) => {
    const value = getPath(el.dataset.path)?.[mode] ?? "";
    const placeholder = placeholderFor(el.dataset.path);
    if (el.tagName === "TEXTAREA") {
      el.value = value;
      el.placeholder = placeholder;
      fitTextarea(el);
    } else if (formatted) {
      // Inserts the text as HTML so tags like <i> apply. Fine while all the
      // text is typed by hand; settle on a safer way before the official
      // launch (see README). Read-only, so an edit can't strip the tags out.
      // This is the only view visitors get.
      el.innerHTML = value;
      el.contentEditable = "false";
      el.dataset.placeholder = placeholder;
    } else {
      el.textContent = value;
      el.contentEditable = "plaintext-only";
      el.spellcheck = true;
      el.dataset.placeholder = placeholder;
    }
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
    title: "title",
    timelineHeading: "timeline heading", header: "header", subheader: "sub header",
    text: "text box", label: "link", letterHeader: "letter header",
    letter: "letter", tableHeader: "table header", columns: "column", rows: "row",
  };
  if (path === "quote.text") return "Empty quote";
  return `Empty ${names[field] ?? field}`;
}

// Levels other than the visitors' one get a tag in the tab name, so open
// tabs can be told apart while drafting.
function updateDocumentTitle() {
  const mode = state("mode");
  const title = content.title?.[mode] || "USGovMod";
  document.title = mode === LEVELS[0] ? title : `${title} (${mode})`;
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

// Like getPath, but creates the field if the content file doesn't have it
// yet (e.g. a file or saved draft from before "quote" was added).
function fieldFor(path) {
  return path.split(".").reduce((obj, key) => (obj[key] ??= {}), content);
}

function onEdit(event) {
  const el = event.target.closest("[data-path]");
  if (!el) return;
  let value;
  if (el.tagName === "TEXTAREA") {
    value = el.value;
    fitTextarea(el);
    if (!isDev()) return; // visitors can fill in the letter; nothing is saved
  } else {
    // Browsers leave a stray line break when a field is emptied; clear it so
    // the placeholder shows again.
    if (el.innerText.trim() === "") el.textContent = "";
    value = el.innerText;
  }

  fieldFor(el.dataset.path)[state("mode")] = value;
  if (el.dataset.path === "title") updateDocumentTitle();
  localStorage.setItem(draftKey(), JSON.stringify(content));
  setStatus("unsaved edits");
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(content, null, 2) + "\n"], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = CONTENT_FILE;
  link.click();
  URL.revokeObjectURL(link.href);
}

// DEV ONLY: serve.py accepts PUT /<file>.json. Remove with serve.py before launch.
async function saveToFile() {
  try {
    const response = await fetch(CONTENT_FILE, {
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

// Shows the Save button (dev only: called once serve.py has answered).
function setUpSaving() {
  document.getElementById("save-btn").hidden = false;
  document.getElementById("save-btn").addEventListener("click", saveToFile);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "s") {
      event.preventDefault();
      saveToFile();
    }
  });
}

async function resetContent() {
  if (!confirm(`Discard your on-page edits and reload ${CONTENT_FILE}?`)) return;
  localStorage.removeItem(draftKey());
  await loadContent();
}

// The toolbar's default message for the current file and switches.
function setEditStatus() {
  if (state("format") === "formatted") return setStatus("formatted preview, switch to 🏷️ to edit");
  setStatus(localStorage.getItem(draftKey()) ? "unsaved edits" : "click any text to edit");
}

function setStatus(text) {
  document.getElementById("edit-status").textContent =
    `${CONTENT_FILE}, ${state("mode")}: ${text}`;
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
  if (name === "format") { render(); setEditStatus(); }
}

function initialValue(name) {
  const { left, right } = SWITCHES[name];
  // Text shows formatted (✨) unless the URL asks for ?format=raw, and only
  // on this computer: visitors can't switch to raw.
  if (name === "format") {
    const fromUrl = new URLSearchParams(location.search).get("format");
    return isDev() && fromUrl === "raw" ? "raw" : "formatted";
  }
  // ?scheme=dark (etc.) in the URL wins, then the saved choice.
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

// ?mode=normal or ?mode=in-depth in the URL; otherwise the visitors' level.
function setUpLevel() {
  const fromUrl = new URLSearchParams(location.search).get("mode");
  document.documentElement.dataset.mode = LEVELS.includes(fromUrl) ? fromUrl : LEVELS[0];
}

// serve.py answers /_dev/save; GitHub Pages (or any plain host) doesn't.
// That answer turns the dev tools on: <html data-dev="true">.
async function detectDevServer() {
  try {
    const response = await fetch("_dev/save", { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

async function start() {
  document.documentElement.dataset.dev = String(await detectDevServer());
  setUpLevel();
  setUpSwitches();
  setUpThemePicker();
  document.querySelector("main").addEventListener("input", onEdit);
  // Redraw the connector lines whenever anything changes size.
  new ResizeObserver(() => drawConnectors()).observe(document.getElementById("timeline"));

  if (isDev()) {
    document.getElementById("download-btn").addEventListener("click", downloadJson);
    document.getElementById("reset-btn").addEventListener("click", resetContent);
    setUpSaving();
    // Two tabs share one draft. When another tab edits or saves it, reload
    // here so this tab never saves stale text over the newer edits.
    window.addEventListener("storage", (event) => {
      if (event.key === draftKey()) loadContent();
    });
  }
  loadContent();
}

start();
