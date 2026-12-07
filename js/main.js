// Theme names must match the [data-theme="..."] blocks in css/style.css.
const THEMES = ["civic", "midnight", "sage", "parchment", "slate", "dusk"];
const THEME_KEY = "theme";

// Fill every element that has data-content="key" with content.json[key].
async function loadContent() {
  try {
    const response = await fetch("content.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const content = await response.json();

    document.querySelectorAll("[data-content]").forEach((el) => {
      const key = el.dataset.content;
      if (key in content) el.textContent = content[key];
    });
  } catch (err) {
    console.error("Could not load content.json:", err);
    document.querySelector("[data-content='body']").textContent =
      "Could not load content.json. Open this page through a local server (see README).";
  }
}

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

setUpThemePicker();
loadContent();
