# pype.dev (markata-go migration)

## Homepage

- `/` is `pages/index.md` with `slug: ""` + `template: home.html`. Without the empty slug, markata-go's implicit root feed claims `/index.html`.
- `templates-go/home.html` is a standalone page (no `extends`); styles live in `static/home.css` only.
- `static/index.html` can never own `/` — generated output overwrites static copies.
- Recent posts come from `feed_posts("all", 6)`. Post maps expose frontmatter like `cover` directly.

## Template gotchas

- pongo2 cannot parse dict literals (`{"limit": 6}`). A parse error makes the page silently fall back to `post.html` — check the built HTML for your markup after every template edit.
- markata injects `/css/fonts.css` after custom stylesheets; its element rules (`h1`, `blockquote`) beat inheritance unless you scope `font-family: inherit` on `.tx *`.
- Template-only edits can skip incremental rebuilds. Rebuild clean, but stop `markata-go serve` first or it races your `rm -rf markout-go`.

## markata-go fork

- CI pins a fork release in `.forgejo/workflows/gh-pages.yml` (currently `v0.13.0-pype.4`). Patches live on branch `pype-patches` in `~/projects/personal/markata-go`.
- Releases are built by hand, not goreleaser: `CGO_ENABLED=0 /usr/local/go/bin/go build -trimpath -o markata-go ./cmd/markata-go`, tar the lone binary as `markata-go_<ver>_linux_x86_64.tar.gz`, `gh release create <tag> -R pypeaday/markata-go --target pype-patches <tarball>`, then bump the workflow URL.
- `go` is not on PATH in the distrobox; use `/usr/local/go/bin/go`.
- og:image comes from `social_image` > `image` > `cover` > `seo.default_image`. Structured data is cached: verify SEO changes with a clean build.

- Media hosting: images/video live in GitHub `pypeaday/images.pype.dev` (`blog-media/`).
  **statically.io blocks video** ("File type not allowed" — images fine, mp4 403s).
  Use jsDelivr for video: `https://cdn.jsdelivr.net/gh/pypeaday/images.pype.dev@main/blog-media/<file>`
  (serves correct `video/mp4`; 20MB cap per file — re-encode under it).

## Standalone interactive pages

- Self-contained HTML/JS pages (dashboards, explorers) go under `static/` — e.g. `static/mens-group/week-41/` → `/mens-group/week-41/` (the week-41 journal history dashboard).
- They bypass templates entirely; add a link from the relevant markdown page for discoverability.
- Scripture popovers use vendored **BSB** (`verses.js` next to the page — public domain). Never vendor ESV into static files; Crossway terms forbid it.

## Weekly setup split

- Journal scaffold lives here: `pages/notes/olivet-mens-group-{year}-week-{N}.md` (`.devin/skills/weekly-journal/SKILL.md`).
- History/context dashboards and research-claims verification live in `~/projects/personal/scriptorium` — static pages at `public/dash/week-{N}/`, served at `https://scriptorium.paynepride.com/dash/week-{N}/` and linked from the week note. `static/mens-group/week-41..44` here are older dashboards predating the move; `bible-workspace` holds only cross-repo skills/context, not study data.

## Deploy

- Push → Forgejo runs two workflows: `mirror.yml` (sanitizes → GitHub `main`) and `gh-pages.yml` (builds `markout-go` → GitHub `markout` branch, which the site serves). Mirror succeeding does NOT mean the site deployed.
- A post 404ing with correct frontmatter = check run status: `curl -H "Authorization: token $(cat ~/.local/share/devin/forgejo-token)" "https://git.paynepride.com/api/v1/repos/nic/pype.dev/actions/tasks?limit=6"` (token file never gets committed).
- Known failure mode (hit 2026-11-09 + 2026-11-13): runner claims the gh-pages task, emits **zero logs**, dies at ~10min server timeout. Fix: `ssh ghost 'docker restart forgejo-runner'`, then `workflow_dispatch` the `gh-pages.yml` run (or any push) and it goes green.
- Failed runs leave no log file under `actions_log/nic/pype.dev/` on ghost — "no file" = never executed, not "empty log".

## Verify

- `markata-go build --fast`, then grep `markout-go/index.html` for the expected classes.
- Screenshot: `"$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome 2>/dev/null | sort -V | tail -1)" --headless=new --no-sandbox --disable-gpu --window-size=1440,1000 --screenshot=/tmp/x.png http://localhost:8643/` (no `--virtual-time-budget`: the status-bar clock interval hangs it). The chromium build number drifts as playwright updates (1243 → 1255+); never hardcode it.
