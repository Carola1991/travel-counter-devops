# Travel Counter

A travel-themed counter styled as a **transport ticket** with a **passport stamp**: press **+** and **−** to keep track of how many countries you visited in the last year. 

The project is developed in **pure JavaScript**, containerized with **Docker**, validated and published by a **GitHub Actions** pipeline to **GitHub Pages**, with **Sentry** (errors) and **UptimeRobot** (uptime).

---

>  **Link to the online application:** https://carola1991.github.io/travel-counter-devops/

---

##  Screenshot

![Travel Counter screenshot](assets/screenshots/screenshot.jpg)

---

## App analysis

**What it does.**
 It shows a counter that starts at **0**. The **+** and **−** buttons increase or decrease it by the selected *step* (×1, ×5, ×10), from 0 to 999. The number appears in a passport stamp drawn in SVG, and the **traveler rank** changes with the score.

| Value | Rank |
| :---: | --- |
| 0 | Traveler work in progress |
| 1 | Ready to go |
| 5 | Tourist |
| 10 | Explorer |
| 25 | Globetrotter |

**How it is built.**
- Static **Front end**: `index.html` is an empty container, and the whole interface is created by JavaScript through the DOM. No framework.
- **Saving** of value, step and counter name in the browser's `localStorage`.
- **Keyboard shortcuts**: `+`/`↑` increases, `-`/`↓` decreases, `0` resets.
- **Back end**: a small Node.js API with no dependencies, with `GET /health`, `GET /api/config` and `GET /api/secure-ping` (token-protected). 

---

## Project plan

```mermaid
flowchart LR
  A[Code] --> B[Push / Pull request to main]
  B --> C[CI: secrets, lint, tests, Docker build]
  C -->|OK| D[Staging smoke test in containers]
  D --> E[Deploy to GitHub Pages]
  E --> F[Public URL smoke test]
  F --> G[UptimeRobot + Sentry]
  G -->|alert| A
```

| Phase | Goal | Expected outcome |
| --- | --- | --- |
| 1. Container | Front end Dockerfile, `docker-compose.yml` with front end + back end | `docker compose up` starts everything locally |
| 2. Secrets | `.env` kept out of the repository, secrets stored on GitHub | no secret in git, in the image or in the logs |
| 3. CI | On every push to `main`: secrets check, lint, tests, build | problematic code stopped before production |
| 4. CD | Automatic deploy to GitHub Pages | green push to `main` = production updated |
| 5. Monitoring | Uptime monitor + error tracker, both verified | real alerts when something goes wrong |

### Environments

| | **Development** | **Staging** | **Production** |
| --- | --- | --- | --- |
| Where | Your computer, `docker compose up` | GitHub Actions runner: ephemeral Docker stack | GitHub Pages |
| When it exists | When you start it | On every pipeline run (job *Docker build + staging smoke test*) | After CI and staging are green, only on a push to `main` |
| `APP_ENV` | `development` | `staging` | `production` |
| Files used | `docker-compose.yml` + `docker-compose.override.yml` (mounted code, automatic back end restart) | only `docker-compose.yml`, images built from the Dockerfile | `index.html` + `assets/` + generated `config.js` |
| Sentry | Off (empty DSN) | Off (no DSN) | On (DSN from GitHub Secret) |
| Back end | Yes, port 3000 | Yes, only inside the runner | No (Pages is static only) |

> **Why staging is ephemeral.** GitHub Pages publishes a single site per repository. For this reason staging is the same image that would be shipped, started in a container inside the runner and tested before reaching production. If a public staging is needed in the future, a second repository or a host with multiple environments can be used.

---

## Choice of tools

| Tool | Why |
| --- | --- |
| **GitHub Actions** (instead of GitLab CI) | The code is on GitHub and the deploy on GitHub Pages: the official actions (`configure-pages`, `upload-pages-artifact`, `deploy-pages`) and **GitHub Secrets** are built in, with no extra servers or accounts. GitLab CI would have meant moving or mirroring the repository. |
| **Docker + nginx:alpine** | Small, reproducible image to serve static files; same environment locally and in CI. |
| **ESLint** | Standard JavaScript linter, configured in `eslint.config.js`. |
| **`node:test`** | Back end tests with no additional dependencies. |
| **GitHub Pages** | Free static hosting chosen. |
| **Sentry** | Browser error tracker, with a free plan. |
| **UptimeRobot** | Free uptime monitor (checks every 5 minutes), with email alerts. |

---

## Repository structure

```
travel-counter/
├── index.html
├── config.js                    # Runtime configuration (safe defaults, no secrets)
├── Dockerfile                   # Front end (nginx)
├── docker-compose.yml           # Front end + back end
├── docker-compose.override.yml  # Development only: code mounted into the container
├── nginx/default.conf
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   └── server.test.js
├── scripts/
│   ├── generate-config.sh       # Generates config.js from environment variables
│   ├── smoke-test.sh            # Checks that a URL answers 200 and contains a keyword
│   └── verify-secrets.sh        # Checks that secrets are separated from the repository
├── assets/
│   ├── css/style.css
│   ├── img/compass.jpg
│   ├── js/ (storage.js, counter.js, ui.js, main.js, monitoring.js)
│   └── screenshots/screenshot.jpg
├── .github/workflows/pipeline.yml
├── .env.example                 # Variable template 
├── .gitignore
├── .dockerignore
├── .gitattributes
├── eslint.config.js            # ESLint rules
├── package.json                # npm scripts (lint, test, verify:secrets) and dev dependencies
├── package-lock.json           # Created by "npm install"
└── README.md
```

---

## Running locally with Docker

### Prerequisites

[Docker](https://docs.docker.com/get-docker/) with Compose v2, and [Git](https://git-scm.com/). For lint and tests you also need [Node.js](https://nodejs.org/) 20 or later.

### Start

```bash
git clone https://github.com/YOUR-USERNAME/REPOSITORY-NAME.git
cd REPOSITORY-NAME

cp .env.example .env              # creates the variables file (it will never be committed)
openssl rand -hex 32              # generates a token: paste it as API_TOKEN in the .env file

docker compose up --build         # builds the images and starts front end + back end
```

If `API_TOKEN` is missing, Compose stops immediately with an explicit message.


### How to check that startup is correct

In a second terminal, with the stack running:

| Check | Command | Expected result |
| --- | --- | --- |
| Containers | `docker compose ps` | `backend` and `frontend` in `running (healthy)` state |
| Front end answers | `curl -I http://localhost:8080` | `HTTP/1.1 200 OK` |
| nginx check | `curl http://localhost:8080/healthz` | `ok` |
| Environment configuration | `curl http://localhost:8080/config.js` | contains `environment: "development"` |
| Back end answers | `curl http://localhost:3000/health` | `{"status":"ok","environment":"development",...}` |
| Token required | `curl -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/secure-ping` | `401` |
| Valid token | `curl -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/secure-ping` | `200` |
| Interface | open http://localhost:8080 and press **+** | the number changes and the rank updates |

### Other useful commands

```bash
docker compose logs -f                      # logs of both services
docker compose logs frontend                # logs of a single service
docker compose down                         # stops and removes the containers
docker compose -f docker-compose.yml up -d  # without the development override (as in staging)
docker build -t travel-counter-frontend .   # front end image only
```

### Lint, tests and secrets check (without Docker)

```bash
npm install            # installs ESLint (creates package-lock.json: commit it)
npm run lint           # ESLint, fails on any error or warning
npm test               # back end tests 
npm run verify:secrets # checks that no secret is in the repository
```

---

## Secrets management

### Principles

1. Real values live **only** in the local `.env` file and in **GitHub Secrets**.
2. The repository only contains `.env.example`, with variable names and no values.
3. `.env` is excluded from **git** (`.gitignore`) and from **Docker images** (`.dockerignore`; the Dockerfile never uses `COPY . .`).
4. The back end never writes the token to the logs.

### The `.env` file

Create it with `cp .env.example .env`. Variables:

| Variable | What it is for | Required |
| --- | --- | --- |
| `APP_ENV` | Environment name (`development`, `staging`, `production`) | no |
| `APP_VERSION` | Version/release shown in Sentry | no |
| `FRONTEND_PORT`, `BACKEND_PORT` | Ports exposed on your computer (8080, 3000) | no |
| `ALLOWED_ORIGIN` | Origin allowed by the back end CORS | no |
| `API_TOKEN` | Back end token | **yes** |
| `SENTRY_DSN` | Sentry project address; empty = Sentry off | no |
| `SENTRY_SDK_VERSION` | Version of the Sentry SDK loaded from the CDN | no |

### How to verify that the separation is real

The `scripts/verify-secrets.sh` script runs five checks and **never prints values**, only file names:

```bash
bash scripts/verify-secrets.sh
```

| # | Check |
| --- | --- |
| 1 | `.env` is ignored by `.gitignore` |
| 2 | no `.env*` file is tracked (except `.env.example`) |
| 3 | no `.env*` file appears in the **history** of any branch |
| 4 | no secret-looking value (DSN with key, long `API_TOKEN=…`) in any revision |
| 5 | `.env` is excluded from the Docker build context |

Equivalent manual commands:

```bash
git check-ignore -v .env        # shows the .gitignore rule that excludes it
git status --short              # .env must not appear
git ls-files | grep -E '(^|/)\.env'    # must show only .env.example
git log --all --oneline -- .env # must be empty: never in the history
```

The check also runs in the pipeline (job *Secrets separation check*, with the full history), so a `.env` committed by mistake blocks the CI.

> **If a secret has already been committed**, removing the file with a new commit is not enough: it stays in the history. You must **revoke/regenerate** the secret and, if needed, rewrite the history.

### GitHub Secrets

1. In the repository: **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: `SENTRY_DSN`. Value: the DSN of the Sentry project (see [Sentry](#sentry-error-tracking)).
3. The workflow reads it as `${{ secrets.SENTRY_DSN }}` and passes it to `scripts/generate-config.sh`, which writes `config.js` into the published site.

> **Note about the DSN.** The Sentry DSN for the browser ends up in the published site: it is public by design, and Sentry intends it that way. Keeping it in Secrets removes it from the repository and lets you change it without editing the code, but it does not make it secret for anyone who opens the browser developer tools. To limit abuse, set a rate limit on the Sentry project. Real secrets (such as `API_TOKEN`) live only in the back end, never in the front end.

### Secrets in the pipeline logs

Measures already in the workflow:

- GitHub automatically masks Secret values in the logs (`***`).
- The token generated for staging is created on every run and masked by hand with `::add-mask::`, because generated values are not masked automatically.
- `generate-config.sh` only prints whether Sentry is active (`enabled`/`disabled`), never the value.
- No step uses `echo` or `set -x` on secret variables.

**How to verify it after the first run**: open **Actions → the latest run → *Deploy* job → *Assemble the site…* step** and check that only `config.js written … (environment: production, Sentry: enabled)` appears. Then search the logs (`Ctrl+F`) for `ingest.sentry.io` and the token: they must not appear.

---

## CI/CD pipeline

File: [`.github/workflows/pipeline.yml`](.github/workflows/pipeline.yml).

**When it runs.** On every **push to `main`** (CI + deploy), on every **pull request to `main`** (CI only) and manually (*Run workflow*).

| Job | What it does | If it fails |
| --- | --- | --- |
| **Secrets separation check** | Runs `verify-secrets.sh` on the full history | blocks the deploy |
| **Lint (ESLint)** | `npm run lint` with `--max-warnings 0` | red job, blocks the deploy |
| **Back end tests** | `npm test` | blocks the deploy |
| **Docker build + staging smoke test** | Builds the two images, starts the stack with `APP_ENV=staging`, checks `/healthz`, `config.js`, `/health` and the token (401 without, 200 with) | blocks the deploy |
| **Deploy to GitHub Pages** | Assembles the site, generates `config.js` (production + DSN from the Secret), publishes, then tests the public URL | reports the failed deploy |

The deploy job has `needs: [secrets-scan, lint, backend-tests, container]` and only runs on a push to `main`: **if any check fails, the deploy does not start**.

**Visible failure.** A lint error makes the job end with a non-zero exit code: the job turns red, the commit gets a red ✗, GitHub sends the *workflow failed* email, and the deploy is skipped.

**Testing the lint block** (on a test branch):

```bash
git checkout -b lint-test
echo 'var unusedVariable = 1;' >> assets/js/main.js   # violates no-var and no-unused-vars
git commit -am "test: lint error" && git push -u origin lint-test
# open a pull request to main: the "Lint (ESLint)" job must turn red
```

Then delete the branch without merging.

**Blocking the merge of problematic code.** In the pipeline, CI also runs *after* a push to `main`. To stop code **before** it reaches `main`: **Settings → Branches → Add branch ruleset/protection rule** on `main`, with *Require a pull request* and *Require status checks to pass* (select the four CI jobs).

### One-time settings on GitHub

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.** Without this the deploy fails.
2. Create the `SENTRY_DSN` secret (see above).
3. Make the first push to `main` and check the **Actions** tab.

### First push, with checks

```bash
git init -b main
git add .
git status                       # .env must NOT appear
bash scripts/verify-secrets.sh   
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR-USERNAME/REPOSITORY-NAME.git
git push -u origin main
```

---

## Monitoring

### UptimeRobot (uptime)

1. Sign up at [uptimerobot.com](https://uptimerobot.com) (free plan).
2. **+ New monitor**, type **Keyword**.
3. *URL*: the public GitHub Pages address. *Keyword*: `Travel Counter`.*Alert when*: the keyword **does not** exist. Interval: 5 minutes.
4. Choose the alert contacts (email) and save.

A *Keyword* monitor is more reliable than a plain HTTP check: it also flags a page that answers 200 but with the wrong content.

**Check that it works**: create a second test monitor on the same URL with a keyword that does not exist, such as `keyword-that-does-not-exist`. Within 5-10 minutes the *Down* email must arrive; then delete it.

### Sentry (error tracking)

1. Sign up at [sentry.io](https://sentry.io) and create a project with the **Browser JavaScript** platform.
2. Copy the **DSN**: **Settings → Projects → (project) → Client Keys (DSN)**.
3. Save it as the GitHub Secret `SENTRY_DSN` (and, for local tests, in `.env`).
4. Check the SDK version on [docs.sentry.io](https://docs.sentry.io/platforms/javascript/install/loader/) and, if needed, update `SENTRY_SDK_VERSION` (the default is `8.33.1`).
5. **Recommended:** in the project settings set a **rate limit** on the DSN and add an alert rule (*Alerts → Create Alert*) for new issues in `production`.

**How it works in the code.** `config.js` provides environment, release and DSN. `assets/js/monitoring.js` loads the SDK from the Sentry CDN only if the DSN is present, initializes it with `environment` and `release` (the commit SHA) and from then on unhandled JavaScript errors are sent to Sentry automatically.

**Simulating an error.** Open the site with `?sentry-test` in the address, or from the browser console:

```text
https://YOUR-USERNAME.github.io/REPOSITORY-NAME/?sentry-test
```

```js
Monitoring.simulaErrore()
```

This deliberately throws the error `Sentry test error: intentional, triggered from monitoring.js`.

**Check that it is tracked.** In Sentry, **Issues** section, within a few seconds the issue must appear with: environment `production`, release equal to the SHA of the latest deploy, and a stack trace pointing to `monitoring.js`. If it appears, tracking works. Then resolve the test issue (*Resolve*).

> `?sentry-test` is public: anyone could trigger it. That is why a rate limit on Sentry is advisable. Alternatively, remove the line that reads the parameter in `monitoring.js` after the check.

---

## How to interpret alerts

### UptimeRobot

| Alert | Meaning | What to do |
| --- | --- | --- |
| **Down** with `HTTP 404` | Page not found: missing deploy or Pages site disabled | Check **Settings → Pages**, then the latest run in **Actions** |
| **Down** with `HTTP 5xx` | Problem on GitHub's side | Check [githubstatus.com](https://www.githubstatus.com); it usually resolves itself |
| **Down** with `Connection Timeout` | The site does not answer in time | Retry from the browser; if it persists, check githubstatus.com and your network |
| **Down** with `Keyword not found` | The page answers but the content is wrong (broken deploy or replacement page) | Open the site, check the latest deploy and roll back by using *Re-run* on a previous run |
| **Up** | The site is reachable again; the email shows the **duration** of the outage | Note the time and the cause |

A single *Down* followed right away by *Up* is usually a momentary problem; repeated *Down* alerts point to a real problem.

### Sentry

| Alert | Meaning | What to do |
| --- | --- | --- |
| **New issue** | An error never seen before in `production` | Open the issue, read the **title**, **stack trace** (line and file) and **breadcrumbs** (what the user did before the error) |
| **Regression** | An issue already *resolved* is back | Check the **release**: usually the latest deploy brought it back |
| **Spike / many events** | The same error repeats often | Look at **Users affected** and **Events**: more users involved = higher priority |

Fields to look at in every issue: **Environment** (`production` or another: ignore test errors), **Release** (the SHA of the commit that introduced the error), **First/Last seen** and **Browser** (is the error tied to a single browser?). After fixing, press *Resolve* so Sentry alerts you if it comes back.

### GitHub Actions

| Alert | Meaning | What to do |
| --- | --- | --- |
| *Run failed* email: **Lint** | The code violates the ESLint rules | Read the job log: it shows file, line and rule. Fix and push |
| *Run failed* email: **Secrets separation check** | A secret or a `.env` is in the repository | **Revoke the secret immediately**, then remove it (also from the history) |
| *Run failed* email: **Docker build + staging smoke test** | The image does not build or the stack does not answer | Read the container logs printed by the *Show container logs on failure* step |
| *Run failed* email: **Deploy** | Publishing or the URL check failed | Check **Settings → Pages → Source: GitHub Actions** and re-run the job |

---

## Author

Carola D'Orsi
