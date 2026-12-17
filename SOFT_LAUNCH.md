# Launch checklist

Two stages:

- **Soft launch (tonight):** a page you can show friends and family this
  weekend and over Christmas break. Feedback happens in person or over text.
- **Official launch (later):** polished, proofread, and safe for anyone.

Items marked **(Claude)** are code changes Claude can make.

## Soft launch

### 1. Medium text (Human_Content.json)

- [x] Title, quote, heading, all 5 panels, links box, letter header and letter
- [x] Facts checked (Dec 17)
- [x] Legislator table: hidden for now (`hidden` on `.action-table` in
      `index.html`), so its empty fields don't matter yet

### 2. What visitors see

- [x] Your file only. The 🤖/✍️ switch is gone; `AI_Content.json` stays in the
      repo for reference but nothing loads it
- [x] Formatting tags applied (✨ formatted): `<i>` shows as italics
- [x] Feedback: in person or over text, so nothing on the page

### 3. Dev tools: hidden on the public page

They show only when the page comes from `serve.py` on this computer. GitHub
Pages doesn't run `serve.py`, so visitors never see them.

- [x] Toolbar, bottom right: Theme menu, status text, Save, Download JSON, Reset
- [x] 🏷️/✨ switch; visitors always get formatted text
- [x] Click-to-edit, the faint "Empty …" hints and saved drafts
- [x] The "Start the local server" error message
- [x] Kept for visitors: the ☀️/🌙 switch, and the letter can be filled in
      (nothing they type is saved)

### 4. Publish on GitHub

The repo is public at github.com/2dswp748zr-spec/USGovMod.

- [x] Sign this Mac in to GitHub: run `git push origin main` in Terminal; use your
      username and a personal access token (GitHub → Settings → Developer
      settings → Tokens) as the password. Keychain remembers it after that
- [x] Commit and push everything **(Claude)**
- [ ] Turn on Pages: repo → Settings → Pages → Source: "Deploy from a branch",
      Branch: `main`, folder `/ (root)` → Save
- [ ] Wait a minute or two, then open https://2dswp748zr-spec.github.io/USGovMod/

### 5. Before you send the link

- [ ] Open the live link on your phone, in light and dark mode
- [ ] Check that no toolbar, 🏷️/✨ switch or "Empty …" hint shows
- [ ] Click both links: the Dartmouth quote and Ballotpedia
- [ ] Read the page start to finish once on the live site
- [ ] Optional: a link preview for texts and iMessage (page description and
      title tags) **(Claude)**

## Official launch

### Proofreading (medium text)

- [x] Panel 4: "defines the corporation through **their** charter" → "**its** charter"
- [x] Panel 4: "a corporation can do all of the things **they** could do" → "**it** could do"
- [x] Panel 5: "Hawaii through **their** legislature" → "**its** legislature"
- [x] Letter: "in their **state**" → "in their **states**" (two states)
- [x] Panel 1: "precedent opinions" → "precedent"
- [ ] A full read-through for anything else

### Content

- [ ] Normal and in-depth levels (`?mode=normal`, `?mode=in-depth`): finish or drop.
      In-depth is aimed at law school readers
- [ ] Legislator table: build the lookup, or remove it for good
- [ ] Re-check the facts that change: Montana's court case, Hawaii's clarifications
      for nonprofits, how many states have similar bills

### Code

- [ ] Safe formatting: allow only `<i>`, `<b>` and similar, instead of inserting
      the text as HTML (see README, "Before the official launch")
- [ ] Remove the dev tools for good (see README, "Before the official launch")
- [ ] Optional: a "Copy letter" or "Open in email" button
