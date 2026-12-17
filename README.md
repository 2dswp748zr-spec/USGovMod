# USGovMod

A single-page site that explains a political issue and ends with an email
draft readers can send to their elected representatives.

All page text lives in `Human_Content.json`; `js/main.js` loads it and fills
any element marked `data-path="..."`.

## Run it locally

Browsers block `fetch()` on pages opened straight from disk (`file://`), so
serve the folder instead:

```bash
python3 serve.py
```

Then open <http://localhost:8000>. `serve.py` is `python3 -m http.server`
plus a no-cache header, so a normal refresh always shows your latest changes.

### Dev tools show only with `serve.py`

On load, the page asks for `/_dev/save`. Only `serve.py` answers it, and the
answer sets `<html data-dev="true">`, which turns on the drafting tools:
the toolbar (Theme menu, Save, Download JSON, Reset), the 🏷️/✨ switch,
click-to-edit, saved drafts and the "Empty …" hints.

Anywhere else, such as GitHub Pages, nothing answers, so visitors get a
read-only page with formatting applied. They can still use the ☀️/🌙 switch
and type in the letter (nothing they type is saved).

## Content file

All page text is in `Human_Content.json`, typed entirely by hand.

`AI_Content.json` is an earlier draft written with AI help (Claude), including a
medium level. It's kept only for reference: nothing on the page loads it, and
`serve.py` won't save to it. Open the file itself to read it.

Every text field holds three versions, one per reading level:

```json
"title": { "normal": "...", "medium": "...", "in-depth": "..." }
```

| Level | Who sees it | URL |
| --- | --- | --- |
| `medium` | Everyone: the page's default | <http://localhost:8000> |
| `normal` | Only by URL (kept for reference) | `?mode=normal` |
| `in-depth` | Only by URL (kept for later) | `?mode=in-depth` |

There is no on-page switch between levels. `LEVELS` in `js/main.js` lists them;
the first is the one visitors get. Files and drafts that still say `nerd` are
read as `in-depth`.

Top-level keys, in page order:

| Key | What it fills |
| --- | --- |
| `title` | Page title (also the browser tab) |
| `quote` | Opening quote under the title: `text` (attribution included on its last line) |
| `timelineHeading` | "How we got here", beside the first panel |
| `sections` | Zigzag panels: `header`, `text`, optional `links` (`header` + `items` of `label`/`url`; `url` also has a value per level) |
| `action` | Bottom area: `letterHeader`, `letter` (the email draft), `tableHeader`, table `columns` and `rows` |

Add a panel by adding an entry to `sections`; the panels
alternate sides and the connector lines are drawn automatically.
`PANEL_START` in `js/main.js` sets which side the first panel is on
(`?start=left` in the URL to compare), and `CONNECTOR_STYLES` sets the
line pattern (dashed, solid, repeating).

## Editing text on the page

While the wording is being workshopped (and only when `serve.py` is running),
every piece of text is editable in 🏷️ raw view: click it and type. Edits go to the text for the level you're viewing (shown in the toolbar) and
are kept as a draft in your browser (localStorage), so a
refresh won't lose them. Two open tabs share that draft and
reload when the other one changes it. They are **not** written to the JSON file
automatically. To keep them:

- **Save** (or Ctrl+S) writes them straight into the JSON file. Only shown
  when `serve.py` is running.
- **Download JSON** saves a copy to your Downloads folder instead.

**Reset** throws the draft away and reloads the file.

## Switch box

The box in the top-right of the column holds the page switches. Each choice
is remembered and can be forced from the URL (e.g. `?scheme=dark&format=formatted`).

| Switch | Left | Right | Effect |
| --- | --- | --- | --- |
| `scheme` | ☀️ light | 🌙 dark | Picks the default theme |
| `format` | 🏷️ raw | ✨ formatted | Formatted (the default) applies tags like `<i>`, read-only. Raw shows text exactly as typed (tags visible) and can be edited. Not remembered between visits; `?format=raw` opens in raw. Dev only |

Each switch sets `<html data-NAME="value">`, so CSS can react to it, e.g.
`[data-scheme="dark"] .x { ... }`. The reading level sets `data-mode` the same way.

To add a switch: copy a `.switch-row` in `index.html`, add its two values to
`SWITCHES` in `js/main.js`, and say what it does in `onSwitchChanged`.

## Themes

Flipping the light/dark switch applies the default theme for the level:

| | Light | Dark |
| --- | --- | --- |
| Medium, Normal | Sky | Midnight (new) |
| In-depth | Lavender | Dusk (new) |

Midnight (new) and Dusk (new) are one-hue dark versions of Sky and Lavender;
the original Midnight and Dusk are still in the menu for comparison.

The Theme menu in the bottom-right toolbar can still pick any theme
(`?theme=sage` works too). Defaults are set in `DEFAULT_THEMES` in
`js/main.js`; themes are defined in `css/style.css`, each with six colors:
page background, column background, box background, heading, subheading and
text.

## Before the official launch: remove the dev tools

These are hidden from visitors already (see "Dev tools show only with
`serve.py`"), but should be removed before the official launch:

- [ ] Save button: `#save-btn` in `index.html`, `saveToFile` / `setUpSaving` in `js/main.js`
- [ ] Raw/formatted `format` switch: its row in `index.html`, `SWITCHES.format` and the
      `innerHTML` preview branch in `render()` in `js/main.js`. Before launch, decide how
      formatting tags in the content get rendered safely (e.g. allow only `<i>`, `<em>`,
      `<b>`, `<strong>`), since inserting raw HTML is unsafe for untrusted text
- [ ] On-page editing, toolbar status, Download JSON and Reset
- [ ] `serve.py` can stay for local previews, but the public host won't run it
