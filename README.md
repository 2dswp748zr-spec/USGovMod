# USGovMod

A single-page site that explains a political issue and ends with an email
draft readers can send to their elected representatives.

All page text lives in JSON files; `js/main.js` loads one and fills any
element marked `data-path="..."`.

## Run it locally

Browsers block `fetch()` on pages opened straight from disk (`file://`), so
serve the folder instead:

```bash
python3 serve.py
```

Then open <http://localhost:8000>. `serve.py` is `python3 -m http.server`
plus a no-cache header, so a normal refresh always shows your latest changes.

## Content files

| File | What it is |
| --- | --- |
| `AI_Content.json` | Draft text written with AI help |
| `Human_Content.json` | Text written entirely by hand; starts empty |

Both have the same structure. Every text field holds two versions, one per
mode:

```json
"title": { "normal": "...", "nerd": "..." }
```

Top-level keys, in page order:

| Key | What it fills |
| --- | --- |
| `title`, `subtitle` | Page title (also the browser tab) and the line under it |
| `tooltip` | Hover text on the switch faces: `normal` on 🙂, `nerd` on 🤓 |
| `intro` | Opening paragraph |
| `timelineHeading` | "How we got here", beside the first panel |
| `sections` | Zigzag panels: `header`, `text`, optional `links` (`header` + `items` of `label`/`url`; `url` also has a normal and a nerd value) |
| `action` | Bottom area: `letterHeader`, `letter` (the email draft), `tableHeader`, table `columns` and `rows` |

Add a panel by adding an entry to `sections` in both files; the panels
alternate sides and the connector lines are drawn automatically.
`PANEL_START` in `js/main.js` sets which side the first panel is on
(`?start=left` in the URL to compare), and `CONNECTOR_STYLES` sets the
line pattern (dashed, solid, repeating).

## Editing text on the page

While the wording is being workshopped, every piece of text is editable: click
it and type. Edits go to the text for the mode you're in (normal or nerd) and
are kept as a draft in your browser (localStorage), one draft per file, so a
refresh won't lose them. They are **not** written to the JSON file
automatically. To keep them:

- **Save** (or Ctrl+S) writes them straight into the JSON file. Only shown
  when `serve.py` is running.
- **Download JSON** saves a copy to your Downloads folder instead.

**Reset** throws the current file's draft away and reloads the file.

## Switch box

The box in the top-right of the column holds the page switches. Each choice
is remembered and can be forced from the URL (e.g. `?mode=nerd&scheme=dark`).

| Switch | Left | Right | Effect |
| --- | --- | --- | --- |
| `scheme` | ☀️ light | 🌙 dark | Picks the default theme |
| `mode` | 🙂 normal | 🤓 nerd | Shows that mode's text; picks the default theme |
| `source` | 🤖 AI | ✍️ human | Which content file to show. **Temporary**, remove before launch |

Each switch sets `<html data-NAME="value">`, so CSS can react to it, e.g.
`[data-mode="normal"] .nerd-only { display: none; }`.

To add a switch: copy a `.switch-row` in `index.html`, add its two values to
`SWITCHES` in `js/main.js`, and say what it does in `onSwitchChanged`.

## Themes

Flipping the light/dark or normal/nerd switch applies a default theme:

| | Light | Dark |
| --- | --- | --- |
| Normal | Sky | Midnight (new) |
| Nerd | Lavender | Dusk (new) |

Midnight (new) and Dusk (new) are one-hue dark versions of Sky and Lavender;
the original Midnight and Dusk are still in the menu for comparison.

The Theme menu in the bottom-right toolbar can still pick any theme
(`?theme=sage` works too). Defaults are set in `DEFAULT_THEMES` in
`js/main.js`; themes are defined in `css/style.css`, each with six colors:
page background, column background, box background, heading, subheading and
text.

## Before launch: remove the dev tools

These exist only for drafting and should not ship:

- [ ] Save button: `#save-btn` in `index.html`, `saveToFile` / `setUpSaving` in `js/main.js`
- [ ] AI/human `source` switch row in `index.html` and `SWITCHES.source` in `js/main.js`
- [ ] On-page editing, toolbar status, Download JSON and Reset
- [ ] `serve.py` can stay for local previews, but the public host won't run it
