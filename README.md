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

## Themes

Pick a theme from the dropdown in the top-right corner (it's remembered), or
add `?theme=midnight` to the URL. Themes are defined in `css/style.css`; each
sets six colors: page background, column background, box background, heading,
subheading and text.
