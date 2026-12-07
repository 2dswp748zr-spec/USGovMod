# USGovMod

A single-page site that explains a political issue and ends with an email
draft readers can send to their elected representatives.

All page text lives in `content.json`; `js/main.js` loads it and fills any
element marked `data-content="key"`.

## Run it locally

Browsers block `fetch()` on pages opened straight from disk (`file://`), so
serve the folder instead:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Editing text on the page

While the wording is being workshopped, every piece of text is editable: click
it and type. Edits are kept as a draft in your browser (localStorage), so a
refresh won't lose them, but they are **not** written to `content.json`
automatically. When you're happy, click **Download JSON** and replace
`content.json` with the downloaded file. **Reset** throws the draft away and
reloads `content.json`.

Sections come from the `sections` list in `content.json`. Each one has a
`header`, an optional `subheader` and a `text` box. Add a section by adding an
entry to that list.

## Themes

Pick a theme from the dropdown in the bottom-right toolbar (it's remembered), or
add `?theme=midnight` to the URL. Themes are defined in `css/style.css`; each
sets six colors: page background, column background, box background, heading,
subheading and text.
