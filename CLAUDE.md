# Pooled

README.md says what each file is. Open only the section you need; it is long.

## Shortcuts (README, "Shortcuts")
- Find a place: `node tools/map.mjs app.js` lists a file's parts and functions with line numbers; `node tools/map.mjs "sign out"` searches all files. Then read only those lines.
- See a page: `node tools/shot.mjs '#convert'` takes five pictures (three languages, computer and phone, light and dark) in one `sheet.png` and reports errors. Add `live` for the live site, `staging` for the test site.
- Publish: `node tools/publish.mjs` checks everything. `node tools/publish.mjs staging` puts it on the test site and waits until it is there (3 minutes; give it a 400 s timeout); do that first, every time, and give the owner the link. After the owner's yes, `node tools/publish.mjs go` pushes to `main` and waits until the live site has it.

## Check your work
- While working, run only the pages for what you changed: `node tools/test.mjs convert extract`
- Before publishing, run the quick pages once: `node tools/test.mjs` (about 9,800 checks in a minute; allow 2). It prints one line per page and only the checks that failed.
- To run R too: `"convert?r&cdn=1"`, `"export?r&cdn=1"`. `themes?cdn` takes over two minutes. The full check against `meta` is `"all?part=1/3&cdn=1"`, then `2/3` and `3/3`: over 4 minutes each, so run it only when a calculation changes.
- A statistic counts as right only when it matches R or a published result.

## Do not edit by hand (generated)
- `assets/i18n/*.js`: edit `tools/i18n/*.txt`, then run `tools/build_i18n.py`
- `tr/index.html`, `ar/index.html`: edit `index.html`, then run `tools/build_i18n.py`
- `sitemap.xml` and the guide pages (`forest-plot-maker/`, `tr/`, `ar/` and the like): edit `tools/guides/text.py`, then run `tools/guides/build.py`
- `learn/`, `tr/learn/`, `ar/learn/`, `assets/guides/learn.css`: edit the note (`assets/learn-articles.html`, `tools/i18n`), then run `node tools/guides/build-learn.mjs`
- `assets/ggforest.js`: edit `tools/ggforest/ggforest.R`, then run `tools/ggforest/build.py`
- `assets/r/*`: run `tools/rfiles/build.mjs` (it also moves to newer R packages, so run the full check after it)
- `tests/convert/*.json`, `tests/graph/*`, `tests/pdf/*`

## Easy to miss
- Every visible text needs English, Turkish and Arabic, and has to work right to left, in dark mode and at phone width.
- Outside code and addresses, and scripts written inside `index.html`, must match the rule at its top (README, "What the page may load"), or the live site refuses them.
- `app.js`, `site.css` and the `i18n` files are 100 to 300 KB. Use the map or a search and read the lines around a match, not the whole file.
- `main` is the live site: a push to it publishes at once. Work on a branch, and put every change on `staging` first (README, "The test site").
- This repository is public. No review data, papers, names or secrets.
