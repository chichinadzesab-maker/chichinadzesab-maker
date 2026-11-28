# Job Agent

A TypeScript job-search assistant that gathers remote listings, filters for role and location fit, ranks matches, and prepares a local report and application drafts. It includes a command-line workflow and a small browser control panel.

## Run locally

Requires Node.js 24 or newer.

```bash
npm install
npm start
```

The local control panel opens at `http://localhost:4317`. The CLI exposes `npm run daily` and `npm run agent -- stats`.

## Configuration and privacy

The public source copy contains no CV, job-search database, reports, saved profile, API credentials, or OAuth secrets. Import your own CV and configure your own providers locally before running any searches. Do not commit `data/`, `profiles/`, `reports/`, `secrets/`, `settings.json`, or `.env` files.

This is a personal-project snapshot; review current job-board terms and application actions before using it with real accounts.
