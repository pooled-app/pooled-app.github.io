# Pooled

Meta-analysis in the browser. Pooled runs R's `meta` package (8.5.0, R 4.6 via webR 0.6.1) and returns the pooled estimate, heterogeneity statistics, forest, funnel and leave-one-out plots, and the R script that reproduces every number. It also does subgroup analysis, meta-regression, trim-and-fill, cumulative meta-analysis, trial sequential analysis with futility boundaries (`RTSA` 0.2.2) and network meta-analysis (`netmeta` 3.7.0).

## What is where

| Path | What it is |
|---|---|
| `index.html` | The whole site: Home, Analyze, Convert, Graph Reader, Statistics, Learn, About, My analyses, Feedback and Privacy (hash routes). |
| `assets/account.js` | Accounts: sign-in, sign-up, password reset, saving to the account, My analyses. Off unless `assets/config.js` names a Supabase project. |
| `assets/vendor/` | Supabase's own sign-in library, unchanged (`dist/umd/supabase.js` of the npm package) and its licence. Kept here because it holds people's sessions. New version: replace the file, and its name in `account.js`. |
| `assets/config.js` | Whether this is the live site or a test copy, and for each its Supabase project address, publishable key and whether Google and Microsoft sign-in are shown. Also the address and number of the counting service. |
| `assets/plan.js` | What is free and what each paid plan opens, and the window that says so. |
| `assets/test-plan.js`, `supabase/test-site-only.sql` | The switch that changes your own plan, on the test site only. Never run the SQL on the live database. |
| `assets/runs.js` | The free analyses of Analyze: how many are left and what uses one. |
| `assets/menu.js` | Signed out, puts Analyze, Graph Reader, Compare and Statistics together in the menu, in a frame that says "Sign in", and shows the same words in the home page's list. Runs before the page is drawn, so the menu does not jump. |
| `assets/auto-start.js` | Decides whether R may start by itself once a page has loaded: only on a computer with 4 or more cores and 4 GB of memory and a line of about 16 Mbit/s (it times the first megabyte), or where R is already kept; phones wait the first time. The order is in `startAlone` in `app.js`: the page, its pictures and film, R, then the plots of closed tabs on Analyze (`drawRest`). |
| `assets/count.js` | Counts pages opened, whether R started, and downloads by file type, on the live site only. See *Counting visits*. |
| `.github/workflows/test-site.yml` | Sends a copy of every branch but `main` to the test site. |
| `_headers` | Tells Cloudflare Pages to keep the test copies out of search engines. GitHub Pages ignores it. |
| `supabase/schema.sql` | The database: tables, access rules (row-level security), per-plan limits, account deletion. Run once in Supabase (not uploaded). |
| `supabase/projects.sql` | The same for saved projects: their table, the private bucket for figure pictures, access rules and limits. Run after `schema.sql`. |
| `supabase/plans.sql` | The paid plans: who has which, until when, how much each may save, and the free analyses used this month. Only on `pooled-staging` until sales start. Run after the other two, and again after either is run again. |
| `supabase/feedback.sql`, `supabase/functions/feedback/` | The Feedback page: how many messages an account can send in a day, and the function on Supabase that mails them. See *Feedback*. |
| `assets/app.js` | The interface: data table, checks, results, plot settings, exports. |
| `assets/ggforest.js` | The ggplot2 forest plot, as R code (made from `tools/ggforest/ggforest.R`; see below). |
| `assets/figure.js`, `assets/figure-page.js` | Several outcomes in one figure: what is in it and the R that draws it, and its section on the page. |
| `assets/scenarios.js` | The twelve data types (eight pairwise, diagnostic accuracy, three network), example data, plot themes and the R code builders. |
| `assets/dta.js`, `tools/ggforest/dta.R` | Diagnostic accuracy: its results, checks and plot settings, and the R functions for the model and its four plots. `tests/dta.html` checks them; add `?r&cdn=1` for the part in R. |
| `assets/stats.js` | The Statistics page's tests: how a table of people is read, what stops a test, and the R of each test, plot and script. No page code. |
| `assets/stats-models.js`, `assets/stats-models-text.js`, `assets/stats-models-form.js` | The tests with several columns at once, for the three files above and below: regressions, repeated measures, survival, ROC and partial correlation. Their R and plots, their words, and their choices. |
| `assets/stats-agree.js`, `assets/stats-agree-text.js`, `assets/stats-agree-form.js` | The same three for kappa, ICC, Bland-Altman, questionnaires (alpha and omega) and sample size. The files above hand over to them. |
| `assets/stats-text.js`, `assets/stats-examples.js` | What each result says in words and tables, and the published examples. |
| `assets/stats-sheet.js` | The Statistics page's sheet: the table people type in, paste into and undo. Also the table itself (`fromRows`, `put`, `columnsOf`), without page code. |
| `assets/stats-column.js` | The window of one column on that sheet: its name, kind, the meaning and order of its answers, and missing codes. |
| `assets/stats-take.js` | Taking the Statistics page's results elsewhere: a study for the Analyze page, one Word file, one ZIP with the script and its tables. |
| `assets/stats-calc.js`, `assets/stats-make.js` | Columns worked out from others, groups of values and row filters on that sheet: the arithmetic (no page code), and the windows where they are made. |
| `assets/stats-choose.js` | One line on each test, and which tests fit the columns someone picks (*Not sure? Pick columns*). |
| `assets/stats-mark.js` | What a choice added to a result, or changed in it: compares the result on the page with the one before, marks the difference, and says what the choice does. |
| `assets/stats-guide.js` | The small picture above the choices of every test, of the table that test reads. |
| `assets/stats-tours.js` | The tours of the Statistics page: one of the data sheet, on 12 made-up patients, and one of four steps for each test. |
| `assets/stats-page.js` | The Statistics page (`#stats`, `#stats/t2`): its two sides, the list of tests, the choices, the results as cards that update by themselves after the first press, and their downloads. |
| `assets/more.js` | The *More analyses* tab: subgroups, meta-regression, trim-and-fill, cumulative meta-analysis, trial sequential analysis, and the Baujat, Galbraith and L’Abbé plots. |
| `assets/article.js` | The *Interpretation for your article* texts: one short paragraph for each analysis, saying only what the numbers support. |
| `assets/tour.js` | What runs a guided tour: the card, the highlight, the steps, waiting for R. |
| `assets/tours.js` | The guided tours themselves: one per data type (home page) and one per tool on Analyze, Convert, Graph Reader, Extraction Comparison and My Data, with their example data and its source. |
| `assets/practice.js` | The copy of a Convert tool or of Graph Reader that a tour shows, with a store of its own, so a tour never touches your table, figures or papers. |
| `assets/viewer.js` | The full-size plot viewer (zoom and pan). |
| `assets/learn.js` | The Learn page contents: numbered notes, *Next* links, and the side index (a *Contents* pill on narrow screens) that follows your reading. |
| `assets/learn-pictures.js`, `assets/learn-stats.js` | The numbered pictures of the Learn notes; the second file holds those about your own data (the Statistics page). A new note goes into `index.html` three times (side list, contents, article), and into `TRY` and `SOURCES` in `learn.js`; its words are in `tools/i18n/45-learn-more.txt`. `tests/results.html` checks that nothing is missing. |
| `assets/engine.js` | Starts webR, loads meta from `assets/r/`, runs R; fetches other packages (ggplot2, lme4, netmeta, RTSA) the first time they are needed. `restartEngine` ends R, also in the middle of a calculation, and starts it afresh (the R button at the top). |
| `assets/pooled.R` | R helpers that return results as JSON and draw plots to SVG and PDF. |
| `assets/preview.js` | Instant approximate results in JavaScript while R loads; R's exact numbers replace them. |
| `assets/i18n.js` | Languages: picks English, Turkish or Arabic, translates the page and switches Arabic to right to left. |
| `assets/i18n/tr.js`, `assets/i18n/ar.js`, `assets/i18n/home-*.js` | The Turkish and Arabic dictionaries. The small `home-` ones hold the home page only, so it shows before the rest has loaded. Generated: edit `tools/i18n/*.txt` instead. |
| `tools/i18n/*.txt`, `tools/build_i18n.py` | Every string in English, Turkish and Arabic, three lines each, and the script that builds the dictionaries from them (not uploaded). |
| `tr/index.html`, `ar/index.html` | The home page in Turkish and Arabic for search engines: `index.html` with its home page, title and description already translated. The same app runs in them. `tools/build_i18n.py` writes them, so run it after a change to `index.html`; do not edit them by hand. |
| `assets/promo/` | The film on the home page, without sound, in each language: `en-wide.mp4` (computers), `en-tall.mp4` (phones) and a `.jpg` of the same name for each, shown before it plays; `tr-` and `ar-` likewise. A new language needs its four files. |
| `assets/raster.js` | SVG to PNG and TIFF at 150, 300 or 600 dpi. |
| `assets/site.css` | All styles, light and dark. |
| `sw.js` | Service worker: keeps R and its packages after the first visit (about 10 s first visit, about 4 s after, on a fast connection). |
| `404.html` | Styled page for addresses that do not exist. |
| `tools/guides/text.py`, `tools/guides/build.py` | The guide pages that search engines can find (survival curve to HR, median to mean, forest plot, network, graph digitizer, trial sequential analysis), in three languages, and `sitemap.xml`. The first holds the words, the second writes `<slug>/`, `tr/<slug>/` and `ar/<slug>/`: do not edit those by hand. Style and pictures: `assets/guides/`. |
| `googlebc5369b23763c6f4.html` | Proves to Google Search Console that the site is ours. Do not delete or change it, or Google drops the proof. |
| `robots.txt` | Lets search engines in, except to `tests/`, and names the sitemap. |
| `og.png`, `icon.svg`, `apple-touch-icon.png` | Link-preview image (1200 × 630), tab icon and home-screen icon. |
| `serve.py` | A small local web server that asks the browser to recheck files, for testing. |
| `tests.html` | 70 checks: Pooled's numbers against hand-written meta and netmeta calls, and each exported script rerun. Add `?net` to run only the 10 network checks (with `?cdn` on localhost), or open `?part=1/3`, `2/3` and `3/3` together to finish sooner. |
| `assets/convert.js` | The Convert page's conversions as plain functions. Impossible input returns `{ error: code }`, never a number. |
| `assets/convert-page.js` | The Convert page: one card per conversion, its method menus, messages and results. The McGrath and Cai methods run in R (`estmeansd`), only when picked. *Trial designs* holds the cluster trial (design effect, Cochrane Handbook 23.1.4 and 23.1.5) and the cross-over trial (SE of a paired analysis, 23.2.7). |
| `assets/abbr.js` | The full names of the abbreviations on the Convert page, shown on pointing, on a tap or with the Tab key. A new abbreviation goes in its list and in `tools/i18n/24-abbr.txt`. |
| `assets/many-rows.js` | *Many at once* on the Convert calculators: the table with one study per row, and the reader that matches a pasted table's columns to it. `MAX` is the number of rows it holds. |
| `assets/extract.js` | The extraction table's data (study × outcome × time point × arm) and the reader that turns a pasted spreadsheet into it. |
| `assets/extract-page.js` | The *My Data* page (`#data`): one table of studies, their details and their results (the old *Extraction table* and *Study details* tabs of Convert). Saved in the browser as `pooled.extract.` and the account's id. |
| `assets/owner.js` | Whose work is whose when several accounts use one browser, what happens to data from before that, and the color of each account's circle. |
| `assets/paper.js` | Reads a result as a paper prints it, such as `4 (2–6)` or `HR 0.72 (95% CI 0.55–0.94)`. Plain rules: it returns the numbers, a question when the words do not settle what they are, or why it cannot use them. |
| `assets/checks.js` | The ten checks on extracted numbers (SDs that look like SEs, group sizes that disagree, repeated results and so on) and the reasons for keeping a flagged number. |
| `assets/export.js` | Turns the extraction table into analyses, and those into the CSV, the Excel file (written here, no library), the R script and rows for Analyze. |
| `assets/paper-box.js` | Shows that reading, its questions and its reasons, in the extraction table's source form and in the PDF Reader's results (off the site for now). |
| `assets/printed.js` | A result kept as the paper prints it (median, SE, CI, percentage): what is stored, how it reads in words, converting it and going back. |
| `assets/graph.js` | The graph reader's sums: from places in a picture to means and SDs. No page code. Written from scratch; no WebPlotDigitizer code. |
| `assets/patients.js` | Rebuilds each group's patients from its survival curve and numbers at risk (Guyot 2012), and fits the Cox model. Written from the paper. |
| `assets/trace.js` | Follows one line of a survival curve through a picture by its colour. Written from scratch. |
| `assets/at-risk.js` | The numbers at risk printed under survival curves: reads the words in the picture, finds the table by the times on the axis, and says which row belongs to which curve. Tesseract.js 7.0.0 (Apache-2.0) comes from jsDelivr when it is first needed; the picture stays in the browser. |
| `assets/own-curve.js` | Someone's own Kaplan-Meier curve: reads typed or pasted values, works out the curve, measures its distance from a study's, and draws both. No page code. |
| `assets/own-page.js` | That curve on the page: beside a survival figure in the graph reader, or without a figure. |
| `assets/time-unit.js` | Units of time (hours to years) in the graph reader: reads "24 h", "6 ay" or "3 أيام", writes them in the page's language, and turns one unit into another. |
| `assets/graph-page.js` | The Graph Reader page (`#graph`; the old `#convert/graph` goes there): axis, points, magnifier, and sending the numbers to the extraction table. |
| `assets/graph-store.js` | Keeps the figures in the browser's own database (`pooled-figures`). |
| `assets/project.js`, `assets/project-page.js` | Saved projects: what is saved and how two copies are compared, and the line above the extraction table with the list under it. |
| `assets/pdf-text.js` | Finds the numbers on a page of a PDF, with their table and the words around them. No page code. |
| `assets/pdf-page.js` | The open paper of the PDF Reader (off the site for now): it reads every page for the list, marks a result where it is printed, and a click on a number puts it in the chosen cell. PDF.js 6.5.438 (Apache-2.0) comes from jsDelivr when a paper is first opened; papers are kept in the browser's own database (`pooled-papers`). |
| `assets/pdf-glyph.js` | Works out a sign (±, −, ≤) that a PDF draws but does not name, from the shape of the letter. |
| `assets/pdf-table.js` | Finds the tables of a paper and works out their rows and columns. No page code. |
| `assets/pdf-results.js` | What those tables say: the groups, how many people each has, and each row's result for each group. |
| `assets/pdf-prose.js` | Finds the results a paper writes in its sentences, and says which of them stand in none of its tables. |
| `assets/pdf-about.js` | A paper's study name, design and registration number. |
| `assets/reader-page.js` | The list beside an open paper of the PDF Reader (off the site for now), with an *Add* button for each result. |
| `assets/table.js` | Splits copied cells or a CSV file into rows; used by Analyze and by the extraction table. |
| `tests/analyze.html` | Uses the Analyze page as a person would: pasting, nothing to pool, when Hartung-Knapp is used, which funnel plot test runs, exported scripts, and two published meta-analyses (BCG vaccine, aspirin). `?quick` runs the part without R. |
| `tests/article.html` | The interpretation texts, with made-up numbers for every case, in three languages. Needs no R. |
| `tests/results.html` | Checks that the first run comes only from the button and later changes update the result by themselves, that an old result is faded and marked when the data get an error, that one-group data show no p value, and that the side list on Learn stops above the footer. Needs no R. |
| `tests/account.html` | Checks what the sign-in window says when a mail was sent, may not come, or cannot be sent. It answers in place of the account service; the Supabase library is the site's own copy. |
| `tests/sign-in.html` | Which pages are open to everyone, what asks to sign in, that a person then lands on what they asked for (a link, an example, a tour, studies from Convert, back from Google), what is left after signing out, and the header at every width. |
| `tests/plans.html` | What a visitor, a Student and a Researcher can and cannot do with the paid plans on, that nothing changes with them off, and that a plan that ended loses no work. |
| `tests/tour.html` | Checks that your own table and its link to a saved analysis come back after a guided tour, also when a reload cuts the tour off, that every tour's words are translated, and that every tour runs to its end. Needs no R. |
| `tests/convert.html` | Checks every conversion against R's answers and that bad input is refused. Add `?r&cdn=1` to check the methods that run in R too. |
| `tests/convert-page.html` | Types R's cases into the page and checks the results, the messages, what is saved, and that every text has Turkish and Arabic. |
| `tests/pages.html` | The top menu at every width in the three languages, the Graph Reader and Extraction Comparison pages, and the old Convert addresses that go to them. |
| `tests/many-rows.html` | Pastes R's cases into that table and checks every row, how pasted columns are matched, and that both ways of converting agree. |
| `tests/extract.html` | Checks how pasted sheets are read and uses the extraction table as a person would. Its sheets are made up; the Example it loads is a published one. |
| `tests/articles.html` | Checks looking a sheet's numbers up in an article: other forms of points and signs, wrong numbers, pages that cannot be read, Word files, and that part of the page. `?cdn` adds a PDF. |
| `tests/irr.html` | Checks kappa, weighted kappa, AC1, alpha, ICC and their intervals against R and published examples, which number fits which column, and the likely reasons. |
| `tests/sheets.html` | Checks comparing the sheets of two to five people: reading Excel and CSV files, finding the headings and the studies, which columns and rows belong together, the agreed Excel file, and the page with real files. |
| `tests/compare.html` | Checks comparing two people's tables: the table file, which names and numbers match, the agreed table with its sources, and the page. |
| `tests/report.html` | Checks the extraction report: the day kept for each number, what the report says of it, and the Word file, read back as XML, in three languages. |
| `tests/paper.html` | Checks the reader on about 240 made-up examples and some 2,900 generated ways of writing a result. |
| `tests/checks.html` | Checks each of the ten checks with made-up tables: ones it must flag, and near misses it must not. |
| `tests/export.html` | Checks the exported files on made-up tables. Add `?r` to run the exported script in R and compare it with `meta` called by hand. |
| `tests/stats.html` | The Statistics page: reading tables, typing on the sheet, a column's window, what stops a test, the two sides, and the plan. Add `?r&cdn=1` to run every test, plot and script in R (four minutes, or two in four at once: `&part=1/4` to `4/4`) against numbers checked with jamovi's package and published results. |
| `tests/ggforest.html` | Checks the ggplot2 style and the several-outcome figure. Add `?r` to compare every number it draws with what `meta` reports (about two minutes; the figure needs the network for `patchwork`), and `?r&show` to see the plots. |
| `tests/plots.html` | Draws the forest plot in every layout and data type, in Turkish and Arabic too, and checks that nothing overlaps, runs off the page or loses its axis numbers. Run it with `?cdn` as well: that loads R from the public server, as the live site does, and the local copy can hide faults there (it hid cut-short fonts once). `?show` keeps the plots on the page. |
| `tests/patients.html` | Checks the rebuilt patients and the Cox model against trials whose patients are known. |
| `tests/graph.html` | Checks the graph reader's sums and uses its page as a person would, on figures R drew from known numbers. Add `?cdn=1` to read the numbers at risk of the example with Tesseract.js too. |
| `tests/owner.html` | Checks that each account sees only its own data: three people sign in and out of one browser, with this page answering for the account service. |
| `tests/own.html` | Checks your own curve against published `survfit` output for the leukaemia trial of Freireich 1963, every way of typing the values, and its page. Add `?r&cdn=1` to compare with `survfit` in R. |
| `tests/graph/*`, `assets/graph-example.png`, `assets/km-example.png` | Those figures and what they show. Generated by `tools/graph/figures.R`: do not edit by hand. |
| `tests/pdf.html` | Checks the number finder and uses the paper reader as a person would. Keep its tab in front, or the drawing check is skipped. |
| `tests/projects.html` | Saves and opens projects on two pretend computers that share a stand-in for Supabase (`tests/fake-supabase.js`). |
| `tests/count.html` | What is counted, what is never sent, and when counting stays silent, with a pretend counting service. |
| `tests/feedback.html` | The Feedback page signed in and out, and the function that mails a message, run here with a pretend mail service: nothing is sent. |
| `tests/projects-sql.html` | Runs the SQL files in a throwaway Postgres inside the page (PGlite, from jsDelivr) and checks who can do what. Neither page touches the real database. |
| `tests/reader.html` | Checks what the PDF Reader finds by itself (tables, their results, sentences) on made-up pages, and adds results from the list as a person would. |
| `tests/pdf/*`, `assets/paper-example.pdf` | Made-up papers and where each number is. Generated by `tools/pdf/papers.R` (`locked.pdf` is an empty PDF that asks for a password): do not edit by hand. |
| `tests/convert/*.json` | The right answers for the Convert page's conversions. Generated: do not edit by hand. |
| `tools/convert/reference.R`, `tools/convert/check.R` | The R script that writes those answers (from `meta`, `estmeansd`, `survival`, `IPDfromKM` and raw data with known summaries), and one that works them out a second way. Run both from the repository's folder after changing either. |
| `tools/map.mjs` | Where things are in the big files. See *Shortcuts*. |
| `tools/test.mjs` | Runs the test pages in a hidden browser and prints only what failed. |
| `tools/shot.mjs` | Pictures of pages, here or on the live site, and what is wrong on them. |
| `tools/publish.mjs` | The checks before a publish, the publish itself, and the wait until the live site has it. |
| `tools/shared.mjs` | What those commands share. |
| `pooled-site.zip` | The site files, ready to upload to a static host (not in git). |
| `assets/r/*` | The R packages: `start-*` holds what every analysis needs, and each other package is a file fetched on first use. Generated by `tools/rfiles/build.mjs`: do not edit by hand. |
| `tools/rfiles/build.mjs`, `tools/rfiles/lazy.R` | Make those files from the webR project's packages. `lazy.R` lets meta, metafor and netmeta load the packages they import on first use instead of at the start; it changes no function. Running it also moves to newer package versions, so run every test page after it, `all` included. |
| `tests/rfiles.html` | Checks that every name loaded on first use is still the function the original package imports, and that every package can be fetched. `?old` checks the way back when `assets/r/` cannot be read. Needs R and the network (`?cdn`). |
| `webr/`, `repo/` | A local copy of webR and the R packages, for fast offline testing on localhost only. Do not upload. |

## Using the Analyze page

- **Examples:** every example is a published study or meta-analysis, never anyone's own upload, and its source is named beside it (`source` in `SCENARIOS`, the foot of each picture in `assets/learn-pictures.js` and `learn-stats.js`). `tests/analyze.html` checks that Pooled gets the result printed in the paper. Some Learn pictures (models, τ², event rates, medians, baseline, finding results in a paper, the groups of a cluster trial, agreement in Extraction Comparison, a curve that a correlation misses, a table ready for a test) are drawings of an idea or made up, and say so; the example PDF on Convert is a made-up paper and says so.
- **Order of the columns:** N (the total) comes last in its group everywhere: *mean, SD, N* and *events, total*, in the table, the forest plots, the Convert results you copy and the extraction download. A pasted or uploaded table with column names can have any order: `headerMap()` in `app.js` and `namedGroups()` in `table.js` match the names, and read N and Total as the same thing. Without names the order counts, and a note appears if N seems to come first.
- **Starting out:** every table starts empty, with no extra columns. *Example* above the table (highlighted while the table is empty), or *Try an example* on the home page, fills it with that data type's example, which also waits for *Run analysis*; Undo puts back what was there, labels and columns included. *Clear table* goes back to the clean start. The data types on the home page only switch the type. A browser that already has data saved keeps it; an empty table opens clean.
- **Running:** the first run of an analysis comes only from *Run analysis* (guided tours run their own example). After it, a change to the numbers, studies or settings updates every result by itself after 0.6 s, as long as it is still the same analysis (30% or more of the studies of the last pressed run, `same()` in `runs.js`) and has no errors. Other studies wait for the button. These updates never use a free analysis.
- **Interpretation:** the Summary reads the result in plain words (consistency between studies, what a new study might show, a warning with few studies, what to check next) and gives a paragraph to copy into a paper, with the difference per 1,000 people where the control groups' event rates are known (Cochrane Handbook 15.4.4).

- **Layout:** *Stacked* (data above, results below; the default) or *Side by side*. In side by side, drag the divider between the two, or focus it and use the arrow keys (Shift for bigger steps, Home and End for the limits); double-click resets it. Pooled remembers the choice.
- **Language:** the globe in the header switches between English, Türkçe and العربية (right to left). Pooled remembers the choice; `/tr/` and `/ar/` open in that language, and `?lang=tr` or `?lang=ar` in the address picks one too. The first visit follows the browser's language.
- **Plot language:** in the Labels card. It sets the words R draws in the plots (Study, Weight, Random effects model…) and the comments in the R script, independently of the site language, and defaults to English for journal submission. Arabic plots load a free Arabic font (Noto Sans Arabic, OFL) into R when R starts; PDF exports with Turkish or Arabic text are drawn with R's Cairo device so the letters are embedded.
- **Colour mode:** the button in the header cycles through *match device*, *light* and *dark*, and is remembered.
- **Save and open:** *Download analysis* (Ctrl+S) writes one `.pooled.json` file with the data type, studies, model, labels, plot settings and the R script. *Import analysis* (Ctrl+O), or dropping the file on the page, restores it; Undo in the message puts back what was there. Pooled checks every field, and never applies the two *Extra forest() arguments* boxes from a file, because they are R code.
- **Seeing a whole plot:** every plot is scaled to the width of its panel. *Full size* in the plot's corner (or a click on the plot) opens it in a viewer fitted to the window, with zoom (the buttons, Ctrl + scroll, + and −, 0 to fit, 1 for actual size) and drag to move around. Pooled also checks that no text falls outside the page meta sizes for a forest plot (larger text can push the axis title off the bottom) and enlarges the page to fit, so the downloaded files are whole too.
- **Plot settings:** the forest, funnel and leave-one-out plots each have their own Customise panel. Every setting is written into the R script, so the exported script redraws the same plot.
- **Subgroups and meta-regression:** *Subgroup column* and *Covariate column* under the data table add an optional column. With a subgroup column, every result shows each subgroup and the test for subgroup differences (`subgroup =` in the meta call). With a covariate column, *More analyses* runs `metareg()` and draws a bubble plot. On the example data, the extra columns fill in values taken from the studies themselves (the year in each study's name, or study size).
- **More than one term:** *Add a second covariate* and *Include the subgroups* in the meta-regression put them in one model (`moderators()`); the subgroups are tested together (`p_sub`), and the bubble plot then shows the first covariate without a line. *Share one τ² across subgroups* is `tau_common`.
- **Influence:** under the Baujat plot, from `influence()` of metafor on the model the page reports. **Peters’ test** can take the place of Harbord’s under the funnel plot (`bias`). Both are settings that do not need a new run.
- **Rare events:** two groups with events can be pooled with a logistic model (GLMM, odds ratio only), with the treatment-arm correction (TACC) or without a correction in Mantel-Haenszel, and can include studies with no events at all. Meta 8.5 cannot draw leave-one-out, cumulative or L'Abbé plots of a GLMM by itself: `namedGlmm()` and `labbeCode()` in `scenarios.js` work round that. The results are checked against metafor in `tests/analyze.html`.
- **What this means for 1,000 people:** the Summary turns a risk or odds ratio, or a risk difference, into events per 1,000 and the number needed to treat, at the median risk of the control groups or at risks typed there (`acr` in the model; no new run is needed).
- **Ready-made results** can be typed with a 95% CI or with a standard error (*What the papers give*, `input` in the model). With an SE, a ratio is typed as its logarithm; the estimates already typed with a CI are worked out when you switch.
- **More analyses:** five cards at the top of the tab (subgroups, meta-regression, trim-and-fill, cumulative, trial sequential analysis); only the one picked is shown and run in R, and the browser remembers the pick. Trim-and-fill and the cumulative meta-analysis run as soon as they are picked. Trial sequential analysis runs on request (two-group data with RR, OR, RD or MD); it needs the smallest effect worth detecting, which has a conventional default for ratios (0.8) and risk differences (-0.05) and must be entered for mean differences. It appears in the R script once it has run.
- **Network meta-analysis:** the *Network, events* and *Network, means* data types take one row per arm. Pooled runs `pairwise()` then `netmeta()`, and shows the P-score ranking, heterogeneity and inconsistency, the network graph, a forest plot against the reference, the league table (network estimates below the diagonal, direct estimates above) and node-splitting.
  - **From published ratios:** *Network, ratios* (`netgen`) takes one row per comparison: treatment, what it was compared with, estimate and 95% CI. The page checks that a study with three or more groups has a row for every pair and that those rows add up; R then allows for rounding with `tol.multiarm`. The example is checked against its paper in `tests/analyze.html`. Saved analyses need the type `netgen` in the database, like `dta` below.
  - **Funnel plot:** each study around the average of its own pair of treatments, in the order set above the plot (`order` in the model, no new run needed), with Egger's test from 10 studies (`pooled_net_bias()`). The names stand under the plot, so they cover no point. **Ranking:** the P-scores as bars, under the league table.
- **Diagnostic accuracy:** the *Diagnostic accuracy* data type takes TP, FP, FN and TN, one row per study. `dta_fit()` pools sensitivity and specificity together (the bivariate model, exact binomial, `lme4::glmer` with the `bobyqa` optimiser: the default one gave intervals that were far too narrow on published data). The Summary, the forest plot and the ROC plot each have an interpretation to copy (`dtaMeaning`, `dtaForestText` and `dtaRocArticle` in `assets/dta.js`). Its four plots share one Customise panel, which moves to the plot on screen (`DTA_GROUPS`). They have the themes of the ordinary plots through `dtaTheme()`, which adds a start of its own (slate and dark red) and blue squares in the Cochrane style; the forest plot also follows the Layout setting. The size of a plot is read from all that is drawn, so a part outside the axes is cut off by `dta_cut()`, never hidden by a clipping viewport.
  - **When the full model fails**, which lme4 does not always say, a simpler model pools the two separately, and the Summary says why. Then there is no curve and there are no regions. The prediction region is drawn from 10 studies on.
  - **Subgroups:** with a subgroup column `dta_compare()` tests whether sensitivity and specificity differ between the groups (likelihood ratio tests, one spread for all groups). A study with a row in two groups counts as one study; without that the test is wrong. Checked against the Cochrane DTA Handbook's CT and MRI example.
  - **Funnel plot:** `dta_deeks()` is Deeks' test, from 10 studies on, with 0.5 added only to studies with an empty cell, as in meta. Checked against a published review of 31 studies.
  - **Nomogram:** `dta_fagan()` draws a Fagan nomogram from the pooled likelihood ratios. It starts at the probability typed beside the plot, else at the first one under Model, else at the median of the studies (`dtaBefore()` in `scenarios.js`).
  - **Saved analyses** need the type `dta` in the database (`analyses_type_check` in `supabase/schema.sql`). Run that change on a database before the site that uses it goes live.
  - **Convert** sends the table of its *Sensitivity and specificity* calculator here with *Add to Analyze*.
- **Network plots:** the network graph, the forest plot and the consistency plot share the Customise panel and the themes of the ordinary plots (`netCustom()` in `app.js`; the panel moves to the plot on screen). Settings only networks have start with `net_`. netmeta draws the plots in its own look and in the RevMan 5 and JAMA layouts; `tools/ggforest/network.R` (then run `tools/ggforest/build.py`) draws *Colourful*, with a colour for each treatment, and *Modern*, which the themes with a page colour also use. The results are the same in all of them. *Dashed lines for indirect comparisons* is only in Colourful.
- **Tours:** *Take the tour* beside each data type on the home page opens the Analyze page on that data type's example and walks through it. It plays by itself (Pause, Back, Next, arrow keys, Escape to close), waits for R where results are needed, and puts back the user's own data for that type when it ends. *Show me how* beside a tool, beside the results for the open tab, and under the tabs on Convert starts a shorter tour of that tool; the home page lists them all, and Learn notes link to theirs. On Convert a tour shows a practice copy of the tool. These wait for Next and never start by themselves. To add one, write it in `assets/tours.js` and its words in `tools/i18n/19-tours.txt`.

## The ggplot2 style and several outcomes in one figure

- **Theme › Modern, navy and red** (or **Layout › ggplot2** with your own colours) draws the forest plot with ggplot2 instead of `meta`'s `forest()`. All numbers still come from the `meta` result, and the exported R script holds the function that draws it.
- **Axis:** worked out from the results. A very wide interval does not set the scale; it ends in an arrow and its numbers are given in full. *Axis from / to* and *Tick marks* override this.
- **Several outcomes in one figure**, under the forest plot: add a plot, run the next outcome, add that too, then draw them one under another or in two columns, with or without one shared x-axis. Panels are copies, so add an analysis again after changing it. Each panel shows the same data as its plot alone: the columns, the decimals, the lines under it, and what you leave out under *Data shown*.
- **To change the drawing itself**, edit `tools/ggforest/ggforest.R` (plain R, works on its own with `meta` and `ggplot2`), then run `py -3 tools/ggforest/build.py`. The same goes for `tools/ggforest/names.R`, which keeps the names of studies apart on the other plots.

## Converting many studies at once

- **Convert › any calculator › Many at once:** one row per study, the results beside it. Copy cells from Excel and paste them into the first cell, or upload a CSV. *Copy results* keeps the rows in place, so they line up with the sheet they came from; *Download CSV* adds the methods and the notes.
- **Which column is which:** column names decide, in any order. Without names the order counts. A cell can hold a whole result, such as *4 (2–6)* or *5.2 ± 1.1*, and an IQR or CI can have a column of its own. Columns that fit nowhere are left out and named under the table.
- **Same rules:** every row goes through the checks and formulas of the calculator (`workRow()` in `convert-page.js`). The choices above the table count for every row; survival results pick the most direct method row by row.
- **A limit for some visitors:** pass `maxRows` to `initConvert()`. Everyone gets 500 now.

## Hazard ratios from what a paper reports

- **Convert › Survival results:** tick what the paper gives (HR, CI, p value, events, people analysed, expected events, log-rank O − E or V). Only those boxes appear.
- **Methods:** methods 1 to 9 of Tierney 2007, and an HR with only a p value. Every method that fits is in one table; the most direct one is used unless you choose another.
- **Group sizes:** four of the event methods assume groups of the same size. When the sizes typed differ by more than 3 to 2, those move down the list and get a warning.
- **How it is checked:** against `meta` where it has the method, against the formulas worked out a second way, and against a Cox model on a real trial (`survival::colon`), where every event method comes within 2%. Method 11 gives the same HR and SE as the MRC CTU spreadsheet.
- **Curves:** methods 10 to 12, and patients rebuilt from the curves, are in the graph reader (see below).

## Reading a paper (PDF Reader), off the site for now

- **Off the site since December 2026,** because text copied or read from papers comes with too many errors. `#pdf` and the older links now open *My Data*. The `pdf-*.js` files, `reader-page.js` and their tests stay, so the page can come back: revert the commit “Take the PDF Reader off the site”. Papers people had opened are still in their own browser (`pooled-papers`). The rest of this section says how it works when it is on.
- **The PDF Reader page (`#pdf`):** open a paper and Pooled lists every result it finds in the tables and in the sentences. *Not in a table* marks a result that only a sentence gives. *Add* puts it in *My Data* with its page and its words.
- **One click or a question:** *Add* works at once only when the groups, the numbers and n are all printed. Otherwise a short form shows what is open and how a number was worked out (a median, a CI, a percentage).
- **As printed, or converted:** a median, SE, CI or percentage goes in as the paper prints it, in `raw` of its cell (`printed.js`), with no mean and SD. *Convert* turns one result or all of them into a mean and SD (or events) with the calculator's formulas, and keeps the printed numbers, so there is a way back. The switch *Convert into mean and SD automatically* does it on adding; it is off at first and kept in this browser (`pooled.convert-auto`).
- **What is not converted stays out of the analysis,** and Pooled says so beside a button that converts it. The downloads have the printed numbers under `as_printed`, the report lists them, and Extraction Comparison treats a printed and a converted result as one difference to settle.
- **It reads by rules, not with AI,** and it never guesses. A number that compares the groups (a mean difference, an odds ratio, a p value) belongs to neither group and cannot be added. The limits of a CI are never results. When a rule changes, add a made-up case to `tests/reader.html`.
- **A cell that goes on in the next line** is put back together by its open bracket (`grow` in `pdf-table.js`). A result with a part still missing is refused (`cut`), and its row is never added with one click. Every question about a number in brackets ends with *Something else*.
- **IQR, SD or SE?** The row and the notes under the table decide; when they are silent, what the paper's text says of its numbers (`saidOfNumbers`), if that leaves one reading. The form shows that sentence.
- **How often it is right** (December 2026, against the publisher's own XML of open-access papers): 96% of table cells in the 14 trials it was built on, 81% in 52 papers it had not seen.
- **By hand:** choose a cell in *My Data*, then click the number in the paper. It goes in with its page, table and row as the source, and the next empty cell is chosen. *Show in the paper* in a source goes back to the number.
- **Whole results:** select words such as *4 (IQR 2–6)* and Pooled reads them with the same reader as pasted text.
- **Where the marks are:** in `marks` of the extraction table, not in the sources, so older versions of the page can still open the table. A mark counts only while the cell holds the number that was clicked.
- **Limits:** scanned pages have no text to click. The PDF never leaves the browser.

## Reading numbers off a graph

- **Graph Reader:** open or paste a picture, say what the error bars show, mark two numbers on the axis, then click the points. Figures stay in the browser; *Save to a file* makes a copy another reviewer can open, clicks included.
- **Tab** goes from one text box to the next (`tab` in `graph-page.js`), also after a click on the figure. The buttons and choices come after the last box, so the keyboard still reaches everything.
- **Labels and values:** each group has a letter and each of its readings a number, counted along the graph (`readings` in `graph.js`): A1, A2, B1. *Names and values*, beside the figure, shows the value of every point as soon as it is clicked, and is where the groups are named.
- **Magnifier:** 5, 10, 15 or 20 times the figure as it is on the screen, with a centre in any colour. Kept in this browser (`pooled.magnifier`). It makes way for the pointer slowly and stays on its side of the figure (`aside` in `graph.js`); it changes sides only where a small figure has no room.
- **What it reads:** points or lines, bars and box plots, with an upright or level axis, plain or log. *The picture is tilted* corrects a crooked scan.
- **SD:** from bars that show an SD, SE or 95% CI, or from a median with its IQR (Luo 2018 and Wan 2014) or a box plot. If the paper does not say what the bars show, there is no SD.
- **How exact:** in the tests, clicks on whole pixels give means within 1% of the true values. Error bars are short, so an SD read from them is less exact.
- **Survival curves:** mark both axes, then click each line once. `trace.js` follows it by its colour, past censoring ticks, dashes, other lines, and paler confidence limits or bands; or click each drop by hand. With the numbers at risk the patients are rebuilt (below), and Tierney's methods 11 and 12 (Williamson 2002) are shown beside them; with only the length of follow-up, from method 10 (Parmar 1998), marked *low confidence*. All that fit are shown side by side. One that is more than 1.5 times away from the first is marked, with a warning.
- **Rebuilt patients:** `patients.js` turns each curve and its numbers at risk back into a list of patients (Guyot 2012) and fits a Cox model, with ties by Efron's method like `coxph`. Their own curves are drawn dashed over the figure, and the list can be downloaded. Total events and the paper's own HR are optional: the first sharpens the end of the curve, the second is only compared.
- **How that is checked:** `tests/patients.html` has seven real or made-up trials whose patients are known. The rebuilt ln(HR) has to be within 0.1 SE of the patients' own Cox model, and close to what the R package `IPDfromKM` rebuilds from the same readings.
- **Survival at any time:** type any time and each curve is read there (`lookup` in `graph.js`), also where the axis has no mark, and marked on the figure. With the numbers at risk, the interval (Greenwood, on the log scale, as `survfit`) and the number still followed come from the rebuilt patients.
- **Points that do not fit:** survival can only fall, so one point read too low holds the rest of the curve down. `strays` finds the fewest points to leave out for the line to fall all the way. They count until the person leaves them out (`off: true` on the point), and the page says how that changes the HR.
- **Numbers at risk from the picture:** once both curves are read, `at-risk.js` looks at the picture three times and fills the boxes if they are empty. A row counts only if its numbers stand under the times and never rise; a number the looks disagree on is named. Which row belongs to which curve is decided by the curve, then the name, then the colour, and otherwise by their order, so the page says which row went where and *Swap the two rows* turns them round.
- **Numbers at risk typed as survival:** in *Your own curve*, whole numbers that never rise, and are over 100 or not 100 at time 0, are taken for numbers at risk (`atRisk` in `own-curve.js`). They are not turned into survival, because people who leave without the event lower them too. The page says so and moves them to the hazard ratio in one press.
- **Colours:** press a curve's letter in *Names of the curves* (`color` on the group).
- **Your own curve:** survival at certain times, in rows (times, then a row for each group, up to eight; a table from Excel, across or down, can be pasted into the first box), or each patient: for each group, one box for the times with the event and one for the times without it. A table with a line per patient (group, time, event), pasted into any box or opened as a CSV file, is sorted into the boxes. It is drawn over the study's on the same axes, with both at the same times, where they are furthest apart, and the HR of your patients. A time far beyond all others, or survival that rises, is asked about and never removed. The values stay in this browser, apart for each account (`pooled.own-curve`): they are not in the figure's file or a saved project, because they can be a list of patients.
- **Hidden stretches:** where a line lies behind another it is read from the one on top, if the two meet at both ends. A point clicked there takes over.
- **Drawing a line:** *Draw it myself* reads a line from the start the way *Draw a part again* mends one (below).
- **Correcting a line:** *Correct this line* shows its points, to move, add or remove. *Draw a part again* replaces the part the pointer is dragged over: `redraw` in `graph.js` follows the ink close beside that way, so another line of the same colour does not count, and takes the way itself where nothing is printed. The tests draw over a wrong part with an unsteady hand and compare with the true curve. The magnifier shows the lines and points too.
- **Its limits:** two lines of the same colour cannot be told apart where they touch, and a line hidden behind another is guessed there; the page says where to look. If the paper reports a hazard ratio with its CI, use that.
- **To change the test figures**, edit `tools/graph/figures.R` and run it with `Rscript` from the repo root. If an example changes, update `EXAMPLE` or `CURVES` in `assets/graph-page.js`.

## Saved projects

- **Save to account**, above the extraction table, saves the whole table with its figures. Under the table on *My Data*, *Saved projects* lists them: open, rename, delete with Undo. *My analyses* lists analyses only. Saving happens only when you press the button.
- **What is in one:** the table (`p` in `extract.js`), each figure's clicks and picture, and where each number was in its paper. Rebuilt patients are worked out again from the curves, with the same result. PDFs are never uploaded; on another computer, *Show in the paper* asks for the file, and knows it by its fingerprint.
- **Which figures:** the ones the table's numbers came from, and any made in this browser that no other project has.
- **A page of a paper** sent to the graph reader is a picture of the whole page, so only the part around the clicks is uploaded (`around` in `project.js`).
- **Two computers:** the database gives every change of contents a new `version`, and a save names the version it started from. If that is not the newest, nothing is written and the page asks: keep both, open the saved one, or replace it. A figure changed here and never saved is kept beside the one that is opened.
- **Limits, for every plan:** 50 projects, 4 MB for each table, 25 MB for all saved analyses and projects of a person together, 100 figures in a project, 5 MB a picture, 50 MB and 500 pictures for each person. They are in `supabase/projects.sql`; the page's own copies are in `LIMITS` and the messages in `project-page.js`.
- **Pictures** are named by their SHA-256, so an unchanged one is sent once. Deleting a project removes the ones no other project uses, once Undo is no longer offered; any left over go the next time the list is opened, once they are a day old. Deleting an account removes them all first, through the Storage API, and stops if any is left: `delete_my_account()` cannot remove them.

## My Data

- **Where it is:** in the account menu at the top and in the footer, only for someone signed in. Signed out, its address shows the sign-in page and nothing else.
- **Each account has its own** (`owner.js`): the table (`pooled.extract.<id>`), the Analyze page with its plots and combined figure (`pooled.v1.<id>`), the calculators on Convert (`pooled.convert.<id>`), the comparison (`pooled.compare.<id>`), the figures (`by` on the record) and the values of your own curves (`pooled.own-curve.<id>`). They stay in the browser after signing out, hidden, and come back with the account; deleting the account removes them. `switchOwner` in `app.js` starts the table, Analyze, the calculators and the comparison again for the new person, so not even Undo leads to someone else's. This hides data on the page; it does not encrypt the browser's storage.
- **Work from before the tools needed an account** is still in some browsers. The sign-in page says that it is kept, without showing it. A table of Analyze lies under `pooled.v1`, and a line above the table asks whoever signs in whether it is theirs (`offerWork`). Convert does the same for numbers under `pooled.convert`, which people still type signed out (`offerNumbers`). A figure has no owner until an account changes it. A comparison and a kept Statistics table go with whoever signs in, unless they have one (`bring` in `owner.js`).
- **Still shared by everyone who uses the browser:** the calculators on Convert, which work without an account.
- **The list:** a line for everything, one for each Excel file, and one for each outcome (`lineHTML` in `extract-page.js`). An outcome's name opens its table under its line; one is open at a time, and at first none is. *All studies* and a file open no table: they hide or show the lines under them, and the browser remembers which are hidden (`folded`). A sheet of study details adds to what is known about each study (`info` on the study); it has no table of its own, goes into the downloads and can split an outcome into subgroups.
- **Names:** the pencil on a line renames an outcome, a study, a file or *All studies* (`renameLine` in `extract-page.js`); *Other outcomes* has none, because it is not a file. A name another line of the same kind has is refused. The name of *All studies* is `name` on the table: it goes into the table file, names the downloads of the whole table and is offered as the title in *Save to account*; emptied, the line says *All studies* again. A study is renamed in every outcome (`renameStudy`). A file uploaded again after its line was renamed comes in as a new file.
- **Studies from Graph Reader:** results read from a figure (`fig` in a cell's source) are listed under their study (`figured` and `outsBy` in `extract-page.js`), and the open outcome shows that study's rows (`at.study`). *Show all studies* opens the rows of the others too. Analyze and Download on the outcome use it from every study; the study's own line downloads and deletes only that study. An outcome that also has rows from elsewhere keeps a line of its own.
- **Excel files:** the file is a line, and each of its sheets is an outcome under it, named after the sheet (`file` on the outcome). Outcomes pasted or typed here have no `file`; beside files they stand under *Other outcomes*. The same name in two files is two outcomes.
- **Columns:** a table shows the columns its sheet had, in that order (`fields` on the outcome), and only the arms that hold numbers (`armsShown` in `extract.js`). *Columns* under the table adds one, and shows or hides the time points and the sources (`cols` on the outcome). The pencil renames a column and the cross removes it, in that sheet only. When two sheets say different things about a study, each row keeps its own words (`info` on the row, `setInfo`).
- **Split into subgroups by** offers the columns of that sheet, and study details, that split its studies into groups (`groupings` in `export.js`). Analyze gets it as the subgroup column.
- **Analyze** on a line sends that outcome. When there is a choice to make first (a comparison, or which row of a study counts), the line opens at the choice instead, and Analyze is pressed again.
- **Download** on an outcome's line holds that outcome only (`only` in `extract.js`), in files named after it; its R script reads its own CSV. On the first line it holds the whole table.
- **The dots and the bin:** drag a file, an outcome or a row by its dots, or focus the dots and use the arrow keys (`moveBy` in `extract-page.js`). A drag only shifts what is seen; the table changes once, when it is let go. Analyze and the downloads follow the order of the rows. Undo takes any of it back.

## Pasting into the extraction table

- **One row for each arm** (a column headed *Arm*, *Group* or *Treatment*): the arms are put side by side, whatever their order in the sheet. With more than six different names, the arms are sorted within each study into Intervention, Control and Arm 3, and the real names are kept under *Study details*.
- **Ratios** (HR, OR or RR with its 95% CI) are an outcome of their own kind. A ratio belongs to two arms: its numbers sit in the cell of the treated arm, and `ref` on the outcome is the arm it compares with, whose cell stays empty. A 90% or 99% CI read from a paper's words is turned into a 95% one on the log scale. *Analyze this outcome* opens *Ratios from papers*.
- **Sheets of ratios** need one heading row (*Study, HR, Lower, Upper*, or *HR (95% CI)* in one column), or two with the outcomes on top.
- **The site open in two tabs:** each tab takes over what the other saved. Undo in that tab starts again from there.

## The Statistics page

- **One page, one list:** a new test is one entry in `TESTS` (`stats.js`), its R in `body`, its plots in `kindsOf`, its words in `stats-text.js`, its example in `EG` (`stats-page.js`), and its line in `LEAD` and its place in `advise` (`stats-choose.js`).
- **Two sides:** the sheet or the test's choices, and the results, which stay in sight. The line between them moves from 35% to 65%, and either side can take the whole page. Under 900 px they are three tabs: Data, Test, Results.
- **Results are cards** (`cards` in `stats-page.js`): each keeps its own test, columns, choices and plot style. `wanted(card)` is a text of all it depends on; when that differs from the `sig` its result was made with, the card is dimmed and worked out again. A changed column is another object, so only the results that use it are touched. A column that is gone is never replaced by another: the card asks for one.
- **Examples** stand on the sheet as rows that can be edited (`lay`, `seed` in `stats-page.js`). Choosing other columns or leaving out rows keeps it an example (`own.pure`: every value is still the published one, so it stays free); after an edited value it is *Example, changed*, which counts as the person's own table. Every result says which data it stands on (`tagOf`). *Clear* empties the sheet, and no example comes back by itself (`blank`).
- **Chi-square with three groups or answers or more:** each group is set against the control group by the answer to report, the other answers together (`AGAINST` in `stats.js`): difference, risk ratio and odds ratio with Wald intervals, not adjusted.
- **Tours** (`tour` in `stats-page.js`, `T.stats` in `app.js`): the table with its undo steps, the tests and the choices are put away and come back as they were when the tour is closed or finished. While it runs nothing is written to the browser's storage and the address stays. A new test gets a general tour by itself; give it its own words in `SAY` and its picture in `SHAPES` (`stats-guide.js`).
- **The first run is the person's** (`ran`, `start`; the owner's rule): no test runs before its button is pressed, an example neither. After that, every change to the data or the choices updates it by itself. A test waits again when another table takes the place of an example, when the sheet is cleared, when the boxes for a paper's numbers are emptied, and the first time it goes from a table of people to a paper's numbers or back. *Also run* beside a check is a press too. A guided tour runs its own example.
- **What a choice added** (`stats-mark.js`; `hint`, `paintMarks`, `lead` in `stats-page.js`): a box or list among the choices keeps the result as it stood (`snap`). When the new one is there, both are compared: tables by title, rows and columns by name, sentences and checks by their words. So a new test or choice needs no code for this; one line on what it does can go in `SAYS`. The marks stay until the next change, and are not in the files or the copied text. Choosing the outcome or the groups, editing data and the look of the plot mark nothing.
- **When R runs after that** (`refresh`, `work`): 300 ms after typing, 150 ms after leaving a row out, at once after a choice. All numbers first, then the plots, the card on the left before the others; an answer that is out of date when it arrives is dropped. Above 5,000 rows, or when *Update automatically* is off, results wait for a press. The columns are sent with every run, because that is fast enough: 0.03 s for 189 people, 0.06 s for 5,000 and 0.2 s for 20,000, against half a second for a plot.
- **Painting:** `paintCard` writes only the parts of a card that changed, so the page does not jump and what is open stays open.
- **The sheet** (`stats-sheet.js`): a table is never changed in place. Each change makes a new one that shares the columns that stayed the same, so undo is a list of tables (50 steps) and only a changed column is read again. Only the rows in sight are drawn. A row left out (`out`) stays on the sheet and is in no test, script or file.
- **Four kinds of columns** (`column` in `stats.js`): `number` (Continuous), `ordinal`, `group` (Nominal) and `id`. Names, dates and values that are all different become `id`, which no test offers and Table 1 leaves out. Labels, order and missing codes belong to the column and stay when a newer file has a column of the same name (`carry`). A rank test also takes an ordinal column of plain numbers, such as a pain score.
- **Several outcomes** (`pick.ys`) run as one R call: each is the whole test of its own, and only the p values are adjusted together (Holm or Bonferroni). An outcome that cannot run says why and leaves the others alone.
- **A column for each group** (`pick.cols`, `widen` in `stats.js`): the values are put in one column before the test, in the page and in the script alike. People in different columns are taken as different people.
- **Worked-out columns** (`made` in `stats-calc.js`): `{calc}` is a formula, `{of, cuts, names}` groups numbers and `{of, map}` renames answers. `derive` works them out after every change, in the order they need each other. The formula is read by a small parser of its own, never by `eval`. A missing value leaves the cell empty. A new name of a column is followed into formulas and filters (`renamed`).
- **Row filters** (`filters`) leave rows out as if by hand (`off`, beside `out`); a row without a value in that column is left out too. What was filtered, and how a column was made, stands in the result's checks and as a comment in the script; the script's data file holds only the rows used.
- **One R body:** the page and the downloaded script run the same code, so they cannot disagree. Names go into it only through `q()`, which escapes them.
- **People's rows** stay in memory, and so do the steps of undo, which *Remove it now* empties too: never in an account, the counting or the script. Signing out clears them (`switchOwner` in `app.js`). Only if the person ticks *Keep this table in this browser*, the table (not the tests, and not the other sheets of a file) is written to `pooled.stats.<id>` (`statsStore` in `owner.js`), until they untick it or press *Remove it now*.
- **To Analyze** (`studies` in `stats-take.js`, `fromStats` in `app.js`): two groups with means, a 2×2 table or a row of a two-group Table 1 becomes a study, the control group second, under the person's own studies or in place of the example.
- **All results at once:** *All to Word* writes one .docx with the parts that My Data's report uses (`wordKit` in `report.js`). *One R script* (`together` in `stats.js`) joins the scripts of all results and comes in a ZIP with the tables it reads; the tests check that it prints what each script prints alone.
- **Long labels under an axis** wrap, and are turned when they still would not fit (`turned` in `stats.js`, an estimate from their length).
- **Choices that differ from jamovi:** Welch is the default for the t test and ANOVA; Levene is around the median; Dunn is adjusted by Holm; the Wilcoxon tests use the classic normal approximation when there are ties, which R changed in 4.6.
- **Models** (`stats-models.js`): a list of columns in the order they were added (`LISTS`: `x1`, `x2`, `x3` are the blocks, `zs` what is adjusted for, `ms` the visits). Each block makes a model with all columns before it, and all models use the same people, those with a value in every column, or they could not be compared. `opts.ref` holds the reference group of each column by its name.
- **Choices of the models:** repeated measures are corrected by Greenhouse-Geisser unless told otherwise; odds and hazard ratios have Wald intervals, and models are compared with F or likelihood-ratio tests; adjusted means count each group of the other columns the same (as `emmeans`); the interval of the AUC is DeLong's, and percentages have Wilson's. The event is found by its word (`happened`) and always shown, so it can be changed. `survival` is not among Pooled's own files: it comes from repo.r-wasm.org at the first survival curve or Cox regression.
- **Agreement** (`stats-agree.js`): with two raters Cohen's kappa, with three or more Krippendorff's alpha, which copes with missing ratings. Ordered answers start with linear weights. The interval is Wilson's, set against chance (`LIMITS`), because the usual one is too narrow for few people; the Compare page uses the same formulas, so change both together. Words such as *substantial* are read off both ends of the interval, never off the estimate alone.
- **Questionnaires:** questions that ask the opposite are turned around in R (`opts.back`, with the lowest and highest possible answer) and marked ᵃ; the table itself is not changed. The interval of alpha is Feldt's; omega comes from one factor (`factanal`).
- **Sample size** (`PLANS`, `plan`): no table, only numbers (`needs: {}`, `paper: 'plan'`). Each plan is one line of R for the power with n people; the search for n is shared. t tests and ANOVA are exact, percentages without continuity correction, correlation by Fisher's z, survival by Schoenfeld (not compared with another program).
- **Licences:** jamovi is AGPL and its package `jmv` GPL. Nothing is copied from them; `jmv` was only used to compare numbers.
- **The text for the article** (`out.article` in `stats-text.js`): the finding with its size, interval and test; then the values; then what the interval still allows for, and any assumption that failed. It never says "significant", "no difference" or a judging word without the limit it uses, and it doesn't describe the plot. In Turkish and Arabic no ending may be glued to the user's own words.

## Exporting from the extraction table

- **Analyze** fills the matching data type on the Analyze page. If that table holds other studies, Pooled asks first; Undo there brings them back.
- **Download:** an Excel file (a sheet for each outcome, then every result, then the study details), a CSV, or an R script that reads the CSV and runs every outcome. The numbers have the column names `meta` uses (`mean.e`, `sd.e`, `event.e`, `n.e` and so on).
- **One row for each study:** when a study has several time points, its first row is used unless you choose another. In the CSV and the *All results* sheet every row is there, and `analysis` is TRUE for the ones used.
- **Three or more arms:** each arm is compared with the control, as its own analysis. The control group is then in more than one of them, so do not pool these together.
- **Method, r, flags and source** go with every row, including your reasons for keeping a flagged number.
- **Extraction Comparison** (`#compare`; the old `#convert/compare` goes there): two people extract the same studies, each in a file of their own, and Pooled shows every value that differs.
  - **The page** (`compare-page.js`): a bar with the files, *Settings* (what counts as the same, hidden names), how often the two agree and what is left to settle; and once two files are open, four parts: *Settle differences*, *Verify in articles*, *Reliability and report*, *Impact and export*. A file's own panel opens from its name in the bar. All four parts are always in the page, the closed ones hidden. The difference that moves the pooled result most is named above the list.
  - **Files:** `assets/xlsx.js` reads Excel (.xlsx, also what Google Sheets downloads) and CSV in the browser. Old .xls files and files with a password are refused with the reason.
  - **Example** opens two sheets of the same published trials with two numbers changed on purpose (`exampleSides`), when nothing is open yet. The last step of the tour leaves the same example on the page. It is kept in the browser only once something in it is changed.
  - **Several sheets:** all of them are chosen at first, except those the other side has and left out, and any can be left out (`on` in `compare-page.js`). In a Pooled table the sheets are its outcomes. Two files are compared one pair of sheets at a time, matched by name (`pairBooks` in `sheets.js`); a sheet with another name is asked about, and one with no match is named and not compared. What was settled in a sheet stays when others are chosen. The agreed Excel file has every pair on a sheet of its own.
  - **Use my Pooled table** lists the extraction table in this browser and, when signed in, the projects and analyses saved to the account, and shows the rows of one before it is used. An analysis is compared like a file. Every chosen table or file shows its rows on the page.
  - **Two sheets** (`assets/sheets.js`) are compared column by column, whatever the columns are. Headings can take several rows and start below a title. Columns are matched by their words, studies by name, and the rows of one study by the arm, outcome or time and then by their numbers. A name that only looks alike is asked about, never guessed. A column only one sheet has is kept, not counted as a difference, and can be matched by hand. The agreed Excel file has the first sheet's layout, a list of every decision with its reason, how often the two agreed in each column, and both files as they were opened.
    - **What counts as the same:** capitals, spaces, 18 and 18.0, 50% and 0.5. Off at first: NR, N/A and an empty cell as the same, and a number as the same as its rounded form (never for numbers of people). Two empty places are not counted as agreement.
    - **Hints beside a difference** (`likely` in `agree.js`): rounding, swapped digits, groups or columns, SD or SE, a percentage, another row. They suggest; they never choose.
  - **Agreement for each column** (`agree.js` chooses, `irr.js` calculates, `agree-page.js` shows): Cohen's kappa for categories, with linear weights for ordered levels (quadratic can be chosen), and for numbers the share that is identical and the largest difference. ICC(2,1) and Gwet's AC1 are extras under *Details*. The words of Landis and Koch are given for both ends of the interval. Only the files as opened are counted, so settling does not change it. The page says which rule is real (AMSTAR 2's 80% on a sample) and that neither PRISMA nor Cochrane asks for a kappa.
    - **Checked:** the numbers match R (`irr`, `psych`, `irrCAC`). The interval of kappa and alpha is a Wilson interval widened by the spread of the values; in simulations it held the true value in at least 93% (kappa) and on average 96%, at worst 90% (alpha).
  - **Do the differences change the result?** (`impact.js`): the quick calculation of `preview.js` with the numbers of A, of B, and with each single difference. No R.
  - **Check a sample** (`sample-page.js`): for one person checking another, an AI tool, or the values both agree on. Studies are drawn at random and each value is marked right or wrong; the share that is wrong has a Wilson interval. Not offered with three files or more.
  - **Three to five people** (`many.js`, `many-page.js`): Krippendorff's alpha for each column and every pair; what most wrote is only a suggestion; each study counts only for those who extracted it; the file of the one who settled the differences can be left out of the agreement.
  - **Verify in articles** (`assets/articles.js`): people add the articles, PDF or Word (`assets/article-files.js`), and every number of the chosen sheets is looked up in the article of its study (`assets/source-check.js`). It searches for a number that is already in the sheet, so nothing is extracted and nothing is guessed. The article's tables (`assets/table-check.js`, with the table reader `pdf-table.js`) then say which row and group the number stands in. The list of references is left out.
    - **What the tables add:** *printed under another group*, *mean and SD may have changed places*, and *printed elsewhere, but its own row has another number*, with what the table prints there. This is said only when other numbers of the same result stand in that row, and when each group of the sheet is one group of the table: by its name, by its size (n = 40 and n = 42), or by where most numbers stand. The table reader gets about 8 of 10 cells right in papers it has not seen, so a table never turns *found* into *not found*, and the page says to look. Events and percentages are compared too: 69 of 128 where 53.9% is printed.
    - **The article beside the list:** from 1,100 pixels on, the page of the article stands beside the values (`lift` and `mount` move the window `#cp-paper` in and out when the page is drawn again); below that it opens as a window. Green marks are values found, amber ones to look at, a red dashed one is the place where the table prints another number. Pressing a mark goes to its value.
    - **Mark the right table:** press a table (dashed frames) or drag a box, and only that part counts for the study and sheet. Kept until the page is closed.
    - **Exact tables from Europe PMC** (`assets/exact-tables.js`): only after someone presses the button, and only the DOI is sent. For open-access articles the publisher's own tables (JATS XML) are read, spans written out, and win over the tables read from the page; the mark still stands on the page of the file. The title in Europe PMC has to fit the file. Its address is in the rule at the top of `index.html`.
    - **Pages without text or with damaged text:** *Read these pages from their pictures* runs Tesseract.js in the browser (`readPictures` in `article-files.js`), and everything found there says *check by eye*. On three clean pages at 150 dpi it read 86 to 98% of the numbers.
    - **What it says:** *found* (printed beside at least two of the numbers near it in the sheet, or as a number of people), *printed, but not beside the other numbers*, *not found*, or *not found, but part of the article could not be read*. It never says a number is wrong. Each has a button that opens the page with the number marked.
    - **The article's own names:** for each study and sheet, people can type what the article calls the rows (several, with commas). Pooled then looks in those rows, and in the rows under a heading of that name. A number printed only in other rows is *printed, but not in the rows you named*; group sizes are left out of this. The article's own short form is looked for as well (*cross-sectional area (CSA)*), and its list of references is left out. While a value is still open, what those rows, sentences and figure captions print is listed, each with a button that opens the page with the words marked. The names are kept in the browser with the comparison.
    - **Printed in another form** (`assets/converted.js`): a mean and SD that are not printed are compared with every median (quartiles or range), mean (95% CI) and mean ± SE, converted as on Convert, and with the change from a before row to an after row, at a correlation of 0, 0.5, 0.7 or 0.8. *Found after conversion* needs the mean and SD of both groups to fit one line, and no other line; anything weaker is *possibly there in another form*. The printed numbers, the method, n and the correlation are always shown.
    - **Only in a graph** (`assets/graph-check.js`): *Read this graph*, beside a figure's caption and on every page of a PDF, opens that part of the page in Graph Reader, in a window of this page. A saved figure or a screenshot works too. The point after minus the point before, and the SD of that change, are compared with the sheet: *fits the graph* or *differs from the graph*, never *found*. All changes of a sheet are compared at one correlation (0, 0.5, 0.7 or 0.8, whichever fits the most), which is shown. A reading may be off by 1.5% of the distance between the two axis marks: in 10,000 simulated graphs, read by two people whose clicks were off by one pixel, 96% of the right changes lay within that. A mean from other points still fitted in about 8%, and an SD far more often, because SDs in one graph are alike. Graph Reader itself (`graph-page.js`) is unchanged; its part for My Data is hidden here by its class.
    - **Symbols:** 12·5 is 12.5 and every minus sign is the same. A sign that differs, a lost decimal point, or ± that comes out as the digit 6 (some older files) is said.
    - **Files that are hard to read:** damaged text, pages without text and scans with recognised text are named above the results.
    - **Tested** on 78 open-access trials (80 files) against the tables in their XML: all 4,412 numbers were found, 99% of them beside their row. Of 1,960 typing errors put in on purpose, 68% were not found, 22% were found only away from the row, and 10% passed, most of them numbers of one or two digits, such as 14 for 41. With the row's name typed, 3.7% passed. Sheets made from the papers' own medians and changes were matched to a wrong line in 2 of 1,854 changes and in no median; typing errors in them still passed as converted in 25 of 401 medians with one decimal, 5 of 436 with two and none of 444 with three.
    - **What the tables gained,** on 60 other open-access trials, with sheets made from their XML tables (2026-12-30): of 1,095 numbers put under the wrong group, half are now noticed (547; none before), and 717 with the tables from Europe PMC. Of 1,745 typing errors, 266 still pass as found (463 before), 204 with Europe PMC; the number the article prints is shown for 942, or 1,215. Of 5,140 right numbers, 2 got a wrong warning, none with Europe PMC. The sheets come from the same XML that Europe PMC gives, so its figures are a best case.
    - **Kept** only while the page is open. The check downloads as Excel and goes into the agreed file.
  - **Pooled tables:** as soon as one side is a Pooled table, both are compared as tables (`assets/compare.js`), matched by outcome, study, arm and time point. A name that only looks alike is asked about, never guessed. Each difference is settled by hand, with an optional reason, and the agreed table keeps the sources of both. A table travels as a file (`assets/table-file.js`), and everything happens in the browser.
- **Extraction report:** a Word file (`assets/report.js`) that lists every number with its page, table or figure, quoted text, method, assumptions, checks and the day it was entered or last changed, with a summary to paste into a Methods section. Numbers with no source are listed on their own. Numbers saved before Pooled kept dates are *not recorded*. Pooled does not know who extracted the data or whether a second person checked it, so the report says so.
- **Assumed correlations:** *Work out the change from baseline and final values*, in a result's source form, records r. When r was assumed, the files also give the SD at r = 0.2, 0.5 and 0.8, and the script repeats the analysis with each.

## Editing translations

Each string lives in `tools/i18n/*.txt` as three lines: the exact English (the key), then Turkish, then Arabic. Keep `{placeholders}` and HTML tags as they are in the English. Then rebuild:

```powershell
py -3 tools/build_i18n.py
```

The build stops if a translation drops or adds a placeholder or tag. A string with no entry simply shows in English. The statistical terms were translated without a native-speaker review; have one check them before relying on them in teaching.

## Shortcuts

Each command prints little, and its first lines say everything it can do. They need Node, and all but the map need Playwright too.

```
node tools/map.mjs                       the big files, and what each one is
node tools/map.mjs app.js                its parts, with line numbers and the functions in each
node tools/map.mjs "sign out"            every part, function and README line with those words
node tools/test.mjs                      the quick test pages (about a minute); name pages to run only those
node tools/shot.mjs '#convert'           five pictures: English, Turkish and Arabic, computer and phone, light and dark
node tools/shot.mjs live '#convert' ar   the live site, only in Arabic
node tools/publish.mjs                   what would go live, and whether it is ready; "go" publishes it
```

- **The map** is made from the files each time, so nothing has to be kept up to date. It lists what stands under a comment like `// ---- the numbers` (`/* ... */` in the styles, `# ...` in the translations). Give a new part of a big file such a comment.
- **A picture** also reports errors, files that did not load, and text that runs off the side. The account service is answered by the command itself, so no real account is touched; `signed-in` shows the page to a made-up person.
- **Publishing** stops when something is not committed, `main` has moved on, the translations were not built, or a quick test fails. It never forces a push.

## Run it locally

```powershell
py -3 serve.py 8765 .
```

Then open http://localhost:8765/. On localhost, Pooled uses the local `webr/` and `repo/` copies when they are there.

## Accounts (Supabase)

**Who needs one:** Home, Convert, Learn, About, Privacy and the guide pages are open to everyone (`OPEN` in `app.js`). Every other page asks to sign in first (`REQUIRE_SIGN_IN` in `assets/config.js`; `false` opens them all again, and a copy without a Supabase project is never locked).

- **A link to a tool** keeps its address and shows the sign-in page (`showGate`) in its place; nothing of the tool starts. On an open page, a press on anything that leads to a tool opens the sign-in window over that page. A new link, example or tour button needs nothing: one listener in `app.js`, above `arrive()`, catches them all.
- **Afterwards** the person goes on to what they asked for. It waits in `sessionStorage` as `pooled.next` (page, tour, a note's example, or studies from Convert), so it survives the trip to Google or Microsoft. Closing the window forgets it.
- **Signing out** empties every tool, also in other tabs, and leads to Home if the open page needs an account.
- **New accounts:** `EMAIL_SIGN_UP` says whether a new person can use an email address and a password. It is off on the live site, where Supabase's own mail service writes only to the project's team, so new accounts there are made with Google or Microsoft. Switch it on once step 8 below is done.
- **It is a lock on the page only.** The files of this site are public, so someone who changes the code can still open a tool in their own browser. What is saved in accounts is guarded by the database.
- The words are in `tools/i18n/44-sign-in.txt`.

When `assets/config.js` names a Supabase project, a Sign in button appears in the header, **Save to account** appears on the Analyze page, and **My analyses** lists what each person saved (open, rename, delete with Undo, delete account).

A saved analysis is the same document as a `.pooled.json` file, one row per analysis in the `analyses` table, plus a title, data type, number of studies and the result line (for example `RR 0.81 [0.68; 0.95]`). Opening one goes through the same checks as opening a file, so raw R code (`extra`, `loo_extra`) is never applied from the account either.

Who can see what is enforced by the database (`supabase/schema.sql`), not by the page: each signed-in person can only read, change and delete their own rows; signed-out visitors can do nothing. The `plan` column (`free` or `pro`) can only be changed from the Supabase dashboard or a server function with the secret key; the free plan keeps up to 200 analyses, pro 5,000 (change the numbers in `analyses_quota`, and `CAP` in `assets/account.js`, which only shows them).

A page left open is not enough to take an account over. Changing the password asks for the current one, and deleting the account needs a sign-in from the last minutes: with the password in the same window, or with Google or Microsoft and back. The database checks that too (`signed_in_lately`, `delete_my_account`). **Sign out on all devices** in the profile ends every session. Messages after a sign-in link are always Pooled's own words, never text from the address.

Setting up a project:

1. Create a project at supabase.com (the free plan is enough to start; free projects pause after a week without visits).
2. SQL Editor › New query: paste `supabase/schema.sql` and run it, then the same with `supabase/projects.sql`.
3. Authentication › URL Configuration: Site URL `https://pooled-app.github.io/`; Redirect URLs `https://pooled-app.github.io/**` and `http://localhost:8765/**`.
4. Authentication › Sign In / Providers › Email: keep **Confirm email** on, set the minimum password length to 8, and turn on **Require current password when changing password**.
5. Project Settings › API Keys: put the Project URL and the **Publishable** key in `assets/config.js`. Never the secret or `service_role` key.
6. Optional, Google: create an OAuth client (type Web application) in Google Cloud Console with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, enter its ID and secret under Authentication › Sign In / Providers › Google, then set `GOOGLE_SIGN_IN = true`.
7. Optional, Microsoft: in the Microsoft Entra admin center, register an app that accepts any organization's accounts and personal ones, with the redirect URI (type Web) `https://<project-ref>.supabase.co/auth/v1/callback`. In its Manifest, `optionalClaims` must have `email` and `xms_edov` under `idToken` and `xms_edov` under `accessToken`. **Do not skip this:** with it Supabase knows whether an address was checked; without it another organization could claim someone's address and get into their Pooled account. Enter the application ID and the secret's Value under Authentication › Sign In / Providers › Azure, leave the tenant URL as it is, then set `MICROSOFT_SIGN_IN = true`. The secret expires: make a new one before its date, or signing in with Microsoft stops.
8. Before real users arrive: Supabase's built-in mailer sends only a few emails an hour. Connect a mail service (for example Resend) under Authentication › Emails › SMTP Settings. Then set `EMAIL_SIGN_UP = true` in `assets/config.js`.

## Paid plans

Being built; the live site is free for everyone. `PLANS` in `assets/config.js` turns them on, only on the test site and on localhost with `?plans` in the address (`node tools/shot.mjs plans '#convert'`).

| | Free | Student | Researcher |
|---|---|---|---|
| Analyze: pooled result, forest, funnel and leave-one-out plots, R script, tables, PNG up to 300 dpi | 10 analyses a month | no limit | no limit |
| Convert, Graph Reader; every example and guided tour, also of the paid parts | yes | yes | yes |
| The other analyses under More analyses, subgroup and covariate columns; several outcomes in one figure; Extraction Comparison | | yes | yes |
| PDF, SVG, TIFF, 600 dpi; many conversions at once; following a curve by its colour, rebuilt patients | | yes | yes |
| Networks, trial sequential analysis and the Statistics page with your own data | | | yes |
| Saved analyses / projects | 20 / 2 | 200 / 20 | 5,000 / 50 |

- **Who has what:** `paid_plan` (`student` or `researcher`) counts until `paid_until`, both in `profiles`. `plan = 'pro'` is Researcher given by hand, without an end. The website can only read them.
- **Student or Researcher:** which part needs which plan is one line, `TOP` in `plan.js`. It is not settled yet; the texts follow it by themselves.
- **Free analyses** (`runs.js`): an analysis uses one the first time *Run analysis* is pressed for it. It is the same analysis, and uses no other, when 30% or more of the study names match one already counted this month (of the shorter of the two lists; capitals, accents and signs do not matter). So corrections, more studies, other settings and other outcomes of the same review use none; neither do examples and tours. Names like “Study 3” say nothing, so those studies are compared by their numbers. The number is kept for each account by the database (`free_runs`, `use_analysis()`), for a visitor in the browser (3, only while `REQUIRE_SIGN_IN` is off). The limits are `FREE` in `runs.js`.
- **What is enforced:** the numbers of saved analyses and projects, by the database. The rest runs in the visitor's browser, so its locks can be got around by someone who changes the code.
- **Trying the plans:** sign in on the test site and use the list above the STAGING label. It changes your own plan there, and starts the free analyses again. The live site does not load it (`LIVE`), and the live database does not have its function `test_plan()`.
- **To lock something new:** add its reason to `WHY` in `plan.js` (and to `TOP` if only Researcher has it), call `allow('reason')` before the work, and put `paidMark('reason')` in the button's tag.
- **When a plan ends** nothing is deleted: people keep what they saved and cannot add more. Over the limit, deleting asks first, because Undo would be refused.
- **Before sales start:** the payment company's webhook, prices, and terms and refund pages; reword the guide pages that promise something free that is paid by then (forest plot: PDF and TIFF; network; trial sequential; Kaplan-Meier; "Free, with no account"); run `plans.sql` on the live database; then switch `PLANS` on.

## Feedback

The Feedback page (`#feedback`, in the account menu and the footer of people who are signed in) sends a question or a suggestion to pooledmeta@gmail.com. The page calls the function `supabase/functions/feedback`, which asks the database who is writing and whether they may (`feedback_turn`: 5 messages a day for each person, 80 for everyone), then mails the text through Resend, with the person's address to answer to. The text is not kept in the database. Signed-out visitors are refused by the database, not only by the page.

Setting it up: run `supabase/feedback.sql`; deploy the function with **Verify JWT** on; make a Resend account **with the address that receives the mail** (without a web address of our own, Resend delivers only to its owner), create a key with *Sending access*, and store it as the secret `RESEND_API_KEY` under Edge Functions › Secrets. Never put that key in the website. Resend's free plan sends 100 mails a day.

## Counting visits

`assets/count.js` tells a counting service (made for Umami Cloud, free Hobby plan) which page was opened, whether R started (`R 4 ready` and after how many seconds, or `R failed` and at which step; not that someone wanted it, because it starts by itself on many computers) and that a file of some type was downloaded. Of signing in it tells which page asked for it (`gate/stats`, or `sign-in asked` for the window) and that someone `signed in` or `signed up`, never who. No outside script runs in the page: it is one small message each time. It sends our own page names, never the address as it stands, which can hold a sign-in key, and never the kind of analysis: the Privacy page says that settings are not sent.

- **Setting it up:** put the address and Pooled's number there in `COUNT_URL` and `COUNT_ID` (`assets/config.js`), and the address in `connect-src` of the rule in `index.html`. While they are empty nothing is sent.
- **Not counted:** test copies, hidden browsers (our own checks), browsers that ask not to be tracked, and a browser that once opened the site with `?count=off` (`?count=on` takes it back). Use that in your own browser, so that your visits do not blur the numbers.
- **People who come back** are recognised until the end of the week (Sunday, UTC), so weekly numbers are right and monthly ones count a person once for each week.

## What the page may load

`index.html` starts with a rule (Content-Security-Policy) that lists every address the page may load code, fonts and data from. The browser refuses the rest, so text slipped into the page cannot run as code. Under it, the `importmap` holds a fingerprint of each outside library that runs in the page itself (webR, PDF.js, Tesseract.js): a changed file is refused.

- **Changed a script written inside `index.html`, a library's version or the Supabase project?** Change the rule and the fingerprint too. `node tools/test.mjs pages` says what is wrong and prints the new code for a script. For a library: `curl -s <address> | openssl dgst -sha384 -binary | base64`.
- **A new outside address** works only once it is in the rule. An element with `onclick=` or a `javascript:` link never works: use `addEventListener`.
- `'unsafe-eval'` is there because webR does not start without it. Pooled's own code must not use `eval` or `new Function`.
- Background workers (R's, PDF.js's and Tesseract's) are held to the list of addresses but not to fingerprints. They cannot see the saved session.
- GitHub Pages sends no headers of our choosing, so the rule cannot stop other sites from showing Pooled in a frame.

## The test site

Risky changes are tried on a copy, never on the live site.

- **Where:** the branch `staging` is at https://staging.pooled-app.pages.dev (Cloudflare Pages, free plan). Every other branch but `main` gets an address of its own, the branch name with `-` for each `/`: `feat/pay` is at https://feat-pay.pooled-app.pages.dev (long names are cut; the address is at the end of the job's log under Actions). The live site stays on GitHub Pages, from `main`.
- **How a copy gets there:** `.github/workflows/test-site.yml` uploads it at every push. Cloudflare has no access to GitHub. The job's key is the repository secret `CLOUDFLARE_API_TOKEN`: it can only change Pages sites, and it runs out on 29 December 2027. New one: Cloudflare › Manage account › Account API tokens, permission *Pages: Edit*. A branch older than this file has to take in `main` first.
- **How a change goes live:** branch from `main`, merge it into `staging`, try it there, then merge the same branch into `main`. Not `staging` into `main`: that would publish everything on trial at once.
- **What is different on a copy** (`LIVE` in `assets/config.js`): an amber STAGING label, and a database of its own, the Supabase project `pooled-staging`. Your live account does not exist there. localhost counts as a copy too. Sign in with an email address and a password; Google is not set up for it, "Continue with Microsoft" works once step 7 under "Accounts" is done for it, and the Feedback page cannot send mail.
- **A change to the database** goes to `pooled-staging` first, then to the live project, with the same SQL.
- A free Supabase project pauses after a week without visits: open it in the Supabase dashboard and choose Restore.

## Put it online

The live site is https://pooled-app.github.io/ (GitHub Pages, from `main`). To host elsewhere, upload `pooled-site.zip` to any static host, such as Netlify, Cloudflare Pages or GitHub Pages. Hosted, Pooled loads webR from cdn.jsdelivr.net and the R packages from its own `assets/r/` (from repo.r-wasm.org if those cannot be read); the first visit took about 10 seconds in testing on a fast connection, later visits about 4 seconds, with an instant preview meanwhile.

It does not run inside a claude.ai artifact: the artifact sandbox blocks the downloads webR needs.
