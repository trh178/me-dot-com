# me-dot-com

Personal site hosted on GitHub Pages. Single-page layout with posts, projects, and ideas sourced from markdown files.

## How it works

Content lives in three directories as plain markdown files:

```
posts/       # blog-style writing
ideas/       # shorter, exploratory thoughts
projects/    # project descriptions
```

A set of Node.js build scripts read those files and generate JSON metadata (`posts.json`, `ideas.json`, `projects.json`) that the frontend fetches at runtime. The main page shows the 3 most recent posts and ideas; the archive page lists everything.

## Writing content

Each markdown file needs a frontmatter block at the top:

**Posts and Ideas:**
```markdown
---
title: My Title
date: 2026-03-20
description: One-line summary (ideas only, optional for posts)
---

Content goes here...
```

**Projects:**
```markdown
---
title: Project Name
description: What it does
tech: [TypeScript, Node.js, PostgreSQL]
repo: https://github.com/you/repo
---
```

The `date` field controls sort order — newest first. Ideas without a date sort to the bottom.

## Deploying

Push to `main`. The GitHub Actions workflow at `.github/workflows/deploy.yml` automatically runs the build scripts and deploys to GitHub Pages. No manual build step needed.

**Required one-time setup:** In the GitHub repo, go to Settings → Pages → Build and deployment → Source and select **GitHub Actions**.

## Testing locally

**1. Rebuild the JSON** (run this after adding or editing any markdown file):
```bash
npm run build
```

**2. Start the local server:**
```bash
npx serve .
```

**3. Open** `http://localhost:3000`

The `serve.json` in the repo root configures the local server to preserve query strings on `.html` files, which is required for `view.html?file=...` links to work correctly.

## Sudoku app

The Projects section links to the standalone Sudoku SPA at [toddhaldeman.com/apps/sudoku/](https://toddhaldeman.com/apps/sudoku/). The Sudoku source, recognition assets, and AWS solver deployment are maintained in [trh178/sudoku-solver](https://github.com/trh178/sudoku-solver). This site owns static hosting and the project link.

Projects can include an optional demo frontmatter field pointing to the app's URL. The sudoku-release.json configuration pins the source commit, public API endpoint and nested base path. The Pages workflow checks out that commit separately, tests and builds the SPA with its API URL, stages only the compiled files under apps/sudoku/, and publishes the personal-site artifact on a main-branch push. Pull requests run the build and tests without publishing. AWS credentials are unnecessary in the Pages workflow.

For local review, from a Sudoku checkout's web directory run npm ci, set VITE_API_BASE_URL to the value in sudoku-release.json, then run:

    npm run build -- --base=/apps/sudoku/

From this personal-site checkout, run:

    npm run build
    npm run stage:sudoku -- ../sudoku-solver/web/dist
    npm test
    npx serve . --listen 5173

Open http://localhost:5173, select Projects, and follow Open app in the Sudoku Solver card. Use the same base path when running the Sudoku repository's deployed browser test against the local site. Generated app files are ignored by Git. Update the pinned ref in sudoku-release.json through a PR when releasing newer frontend changes.
