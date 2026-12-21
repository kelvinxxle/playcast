# Developer Manual

PlayCast uses Express and plain HTML, CSS, and JavaScript. `index.js` contains the server and API routes. The pages, scripts, and shared stylesheet are in `public`. Most frontend logic is in `public/planner.js`.

## Setup and running

Install Node.js 22 or newer and npm. Development used Node.js 26.13.1. In the project folder, run:

```sh
npm ci
cp .env.example .env
```

Fill in `.env` with your Supabase project details:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REFERENCE.supabase.co
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
PORT=3000
```

Use the project API URL, not the dashboard URL. Keep the secret key on the server. `.env` is ignored by Git. Missing credentials make favorites return `503`; an invalid URL can prevent startup.

```sh
npm run dev
```

Open <http://localhost:3000>. The watcher restarts the server after server-file changes. Refresh the browser after frontend edits. Restart manually after changing `.env`. `npm start` runs without watching, and Control + C stops the server. `PORT` defaults to 3000. There is no frontend build step.

## Supabase setup

For a new database, run this once in the Supabase SQL Editor. Skip it if the table already exists.

```sql
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(name) between 1 and 150),
  region text not null default ''
    check (char_length(region) <= 150),
  country text not null default ''
    check (char_length(country) <= 150),
  latitude double precision not null
    check (latitude between -90 and 90),
  longitude double precision not null
    check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  unique (latitude, longitude)
);

alter table public.favorites enable row level security;

revoke all on table public.favorites from anon, authenticated;
```

The secret key bypasses Row Level Security and is used only by Express. The browser calls our API routes. Favorites are shared, and those routes do not require sign-in.

## How it works

The browser uses Fetch to call Express. The server calls Open-Meteo for city searches and seven-day forecasts, and Supabase for saved locations. See [api.md](api.md) for all endpoints and request formats.

Forecast hours use the selected city's time zone. The browser keeps the response in memory and filters it by date. Chart.js shows temperature and rain chance, while the table also includes wind. Flatpickr enables only available forecast dates. Both libraries load from a CDN.

## Testing

There are no automated tests. `npm test` is a placeholder. Check JavaScript syntax with:

```sh
node --check index.js
node --check public/app.js
node --check public/planner.js
```

With the app running, check navigation, city search, an unmatched search, forecast loading, changing dates, and the chart. Save a new city, save it again to check the duplicate message, and reload to confirm it stays in the list. Click a saved city to open its forecast. Confirm the row in Supabase.

The save endpoint should return `201` for a new location, `409` for a duplicate, and `400` for invalid coordinates. Missing or invalid forecast coordinates should return `400`. The API reference has a sample POST command.

These main features have been checked manually locally and on Vercel. Full browser compatibility testing is still incomplete. Repeat the checks in desktop browsers and on a narrow screen, including keyboard navigation.

## Hosting

The project has been pushed to its public GitHub repository and deployed to Vercel. It keeps the Week 13 `vercel.json` setup. To set up another deployment, import the repository into Vercel, leave the frontend build command unset, and add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` as environment variables. Let Vercel manage the port.

After deploying, check the pages, search, forecast, calendar, chart, and database reads and writes on the deployed URL. Keep `.env` and `node_modules` out of Git.

## Known issues and next steps

The CSS has an extra closing brace, and the startup log prints the port placeholder literally. Favorites have no individual ownership or delete option. CDN or provider outages can affect the app.

Next steps are fixing the known issues, completing browser checks, and adding automated tests. The [README](../README.md) has the project overview.
