# FlyRank Background Jobs

A small Node.js + Express API that offloads slow report generation to background jobs powered by [Inngest](https://www.inngest.com/), returning `202 Accepted` immediately while clients poll a status endpoint for results.

## Prerequisites

- Node.js (v20+ recommended)
- npm

## Setup

```bash
npm install
```

By default, the server listens on port `3000` (configurable via `PORT` in `.env`).

## How to Run

Open **two terminals** from the project root:

1. **Start the Express API server:**
   ```bash
   npm run server
   ```

2. **Start the Inngest Dev Server:**
   ```bash
   npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
   ```

3. Open the Inngest Dashboard in your browser at `http://localhost:8288`.

## API Endpoints

| Method | Path | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Health check | `200` |
| `POST` | `/reports` | Validates `topic`, stores a `pending` report, and emits `report/requested` | `202`, `400`, `500` |
| `GET` | `/reports/:id` | Returns the current report state (`pending`, `done` + `result`, or `failed`) | `200`, `404`, `500` |
| `ALL` | `/api/inngest` | Inngest serve endpoint for registering and executing functions | — |

## Background Functions (Inngest)

| Function ID | Trigger | Behavior |
| :--- | :--- | :--- |
| `say-hello` | Event: `test/hello` | Sleeps `5s` (`wait-a-moment`) and returns `{ message: "Hello from the background!" }` |
| `make-report` | Event: `report/requested` | Configured with `retries: 2`; sleeps `8s` (`do-the-slow-work`), then builds and stores the report (`build-report`). Throws an error when `topic === "fail"` to demonstrate retries and backoff, and marks the report `failed` via `onFailure` once retries are exhausted. |
| `heartbeat` | Cron: `* * * * *` | Scheduled cron function that runs every minute and logs a summary of `pending`, `done`, and `failed` reports |

## Example Usage

**Create a report (returns `202` immediately):**
```bash
curl -i -X POST http://localhost:3000/reports \
  -H "Content-Type: application/json" \
  -d '{"topic":"cats"}'
```

**Poll report status:**
```bash
curl -i http://localhost:3000/reports/<id>
```

**Trigger retry behavior (`3` attempts -> `Failed`):**
```bash
curl -i -X POST http://localhost:3000/reports \
  -H "Content-Type: application/json" \
  -d '{"topic":"fail"}'
```

**Test bad input validation (`400`, no job created):**
```bash
curl -i -X POST http://localhost:3000/reports \
  -H "Content-Type: application/json" \
  -d '{}'
```

## Retries vs. Input Validation

Invalid client input (such as a missing or empty `topic`) is deterministic and will never succeed on a retry, so `POST /reports` rejects it immediately with `400 Bad Request`, whereas transient or runtime failures inside a background job deserve automatic retries with backoff because a later attempt may succeed.

## Cron Schedules

- **Every day at 08:00:** `0 8 * * *` runs the job at minute `0` of hour `8` every day (note that servers usually evaluate cron schedules in UTC unless a timezone is specified).
- **Every Sunday at 22:00:** `0 22 * * 0` runs the job at minute `0` of hour `22` every Sunday (`0` represents Sunday in standard 5-field cron).

## Verification Proof 

<!-- TODO (Stage 5): Paste the 202 POST response + the two GET /reports/:id poll responses (pending, then done). -->

## Dashboard Screenshot 

<!-- TODO (Stage 5): Add a screenshot of the Inngest dashboard showing your runs. -->
