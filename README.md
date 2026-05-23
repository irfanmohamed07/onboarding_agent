# Onboarding Agent

Node + Express + PostgreSQL agent that reads your Supabase `users` table, finds users with `onboarding = false`, and sends their **name** and **email** to Telegram.

Available checks:

| Check | What it does |
|-------|----------------|
| **all** | Every user with incomplete onboarding |
| **day2** | Users who signed up **2 days ago** (by `created_at` date) with incomplete onboarding |
| **day3** | Users who signed up **3 days ago** with incomplete onboarding |
| **day3plus** | Users who signed up **3 or more days ago** with incomplete onboarding |

## Prerequisites

- Supabase project with a `users` table containing at least: `name`, `email`, `onboarding` (boolean), `created_at`
- Telegram bot token ([@BotFather](https://t.me/BotFather)) and chat ID

## Setup

```bash
cp .env.example .env
# Edit .env with DATABASE_URL, Telegram credentials, and column names if needed
npm install
npm start
```

`DATABASE_URL` is the Supabase Postgres connection string (Project Settings → Database → Connection string → URI).

## Cloud hosting

This app is now a normal HTTP service and can be hosted on platforms like Render, Railway, Fly.io, or any Node.js server.

Use these deployment settings:

```txt
Build command: npm install
Start command: npm start
Health check path: /health
```

Set these environment variables in your cloud provider:

```txt
DATABASE_URL=postgresql://...
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...
USERS_TABLE=users
ONBOARDING_COLUMN=onboarding
NAME_COLUMN=name
EMAIL_COLUMN=email
CREATED_AT_COLUMN=created_at
PORT=3000
SCHEDULER_ENABLED=true
SCHEDULER_INITIAL_DELAY_HOURS=24
SCHEDULER_INTERVAL_HOURS=24
SCHEDULER_CHECKS=all
```

Many cloud providers set `PORT` automatically. If they do, you can omit `PORT` from the dashboard.

The built-in scheduler waits 24 hours after the server starts, runs the checks listed in `SCHEDULER_CHECKS`, sends Telegram notifications, then repeats every 24 hours. With `SCHEDULER_CHECKS=all`, it checks all users with incomplete onboarding without any day limit. It also prevents overlapping runs if a previous scheduled run is still active.

To avoid duplicate Telegram messages, notified users are stored in a Postgres table named `onboarding_notification_log`. Later runs only send newly found incomplete users. If a run has no new users, Telegram receives a "No new users found" message with the current date.

For reliable daily execution, host this as an always-on web service. Serverless deployments can sleep between requests, which may stop in-process scheduled jobs from running on time.

## Express API

```bash
# 1st check — all incomplete onboarding (no Telegram unless ?notify=true)
curl http://localhost:3000/check/all

# Send to Telegram
curl -X POST "http://localhost:3000/check/all?notify=true"

# 2nd check — day 2 cohort
curl -X POST "http://localhost:3000/check/day2?notify=true"

# 3rd check — day 3 cohort
curl -X POST "http://localhost:3000/check/day3?notify=true"

# Continuous day 3+ check — users 3 or more days old
curl -X POST "http://localhost:3000/check/day3plus?notify=true"
```

Response shape:

```json
{
  "check": "day2",
  "label": "Day 2 new users",
  "count": 2,
  "users": [{ "name": "Jane", "email": "jane@example.com" }],
  "message": "...",
  "notified": true
}
```

## Custom schema

If your columns differ, set in `.env`:

```
USERS_TABLE=users
ONBOARDING_COLUMN=onboarding
NAME_COLUMN=full_name
EMAIL_COLUMN=email
CREATED_AT_COLUMN=created_at
```

## Day 2 / Day 3 logic

`day2` and `day3` match when `created_at::date` equals **today minus N days** (calendar day in DB timezone). `day3plus` matches users whose `created_at::date` is **today minus 3 days or older**, so incomplete users keep appearing in the daily scheduled run until onboarding is complete.
