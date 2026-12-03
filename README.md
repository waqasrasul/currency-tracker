# Live Currency Tracker

## How provider links stay safe
The page never contains provider URLs. It only shows a "Visit ↗" link when ALL of these hold:
1. The provider is listed in `provider-links.json`, which is written only by `check-links.mjs`
   (it fetches every link in `provider-candidates.json`; 404s, errors, timeouts, non-HTTPS and off-site redirects are dropped).
2. That entry was checked in the last 14 days.
3. The site answers a live reachability ping from the visitor's browser.

If any step fails, or the page is opened as a local file, no link is shown for that provider.

## Set up on GitHub (works from a phone browser)
1. github.com → New repository (e.g. `currency-tracker`, public) → Create.
2. "Add file → Upload files": upload `index.html`, `provider-candidates.json`, `provider-links.json`, `check-links.mjs`. Commit.
3. "Add file → Create new file": name it `.github/workflows/check-links.yml` (typing the slashes makes the folders), paste the contents of `check-links.yml` from this package, commit.
4. Settings → Actions → General → Workflow permissions → "Read and write permissions" → Save.
5. Settings → Pages → Build and deployment → "Deploy from a branch" → `main` / `(root)` → Save. Your app will be at `https://<your-username>.github.io/<repo>/`.
6. Actions tab → "Check provider links" → Run workflow. When it finishes, `provider-links.json` is updated and verified "Visit ↗" links appear.
   The check then re-runs daily. The workflow log lists each provider as OK or HIDE with the reason.

Until the repo is hosted (or if you open `index.html` as a local file) the app works normally but shows no provider links.

To add a provider: add it to the `templates` list in `index.html` and its link to `provider-candidates.json`.
