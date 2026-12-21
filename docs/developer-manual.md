# Developer Manual

If you are picking up this project, the backend is Express with CommonJS, and the frontend is plain HTML, CSS, and JavaScript. There is no React setup or frontend build step.

## Local setup

Install Node.js 22 or newer and npm, then open the project folder in a terminal:

```sh
npm ci
```

Copy `.env.example` to `.env` beside `index.js`:

```sh
cp .env.example .env
```

Then fill in your project URL and secret key:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REFERENCE.supabase.co
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
PORT=3000
```

Use the project's API URL, not its dashboard address or database connection string. The secret key is used only by Express. Never place it in `public`, commit it, or include it in browser requests.

`SUPABASE_URL` is the project's API URL and needs to start with `https://`. `SUPABASE_SECRET_KEY` is the server key used to access the database. `PORT` is optional and defaults to 3000.

If either Supabase setting is missing, the weather routes can still work, but favorites return `503`. A populated but invalid project URL can prevent the server from starting.

## Supabase setup

Create a Supabase project and run this SQL once in its SQL Editor:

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

If the table already exists, inspect it instead of running the creation statement again. The app expects the columns and unique coordinate constraint shown above.

The server secret key bypasses Row Level Security. Browser clients do not receive that key or query Supabase directly. Express exposes a shared read endpoint and a validated insert endpoint; neither requires sign-in. Row Level Security does not make the list private through those Express routes.

## Running locally

```sh
npm run dev
```

Open <http://localhost:3000>. Use `npm start` to run without the server watcher. Stop either command with Control + C.

Frontend edits need a browser refresh. Environment-variable changes need a server restart. If port 3000 is occupied, stop the other app or set a different `PORT` in `.env` and use that port in the browser. The current startup message does not interpolate the port correctly.

## Files and data flow

Most of the backend work is in `index.js`. It sets up Express and Supabase and contains the page and API routes.

The pages are `public/index.html`, `public/about.html`, and `public/planner.html`. The Home page uses `public/app.js` to check `/api/health`. Most frontend logic is in `public/planner.js`, including search, date filtering, charts, and favorites. Shared styles are in `public/styles.css`.

`package.json` contains the dependencies and commands, and `package-lock.json` records their versions. `vercel.json` is the deployment configuration from the lecture template.

When the browser needs data, it makes a Fetch request to Express. Express then calls Open-Meteo or Supabase and sends JSON back. The server uses native Fetch for Open-Meteo and the Supabase library for favorites.

The forecast request gets seven days of weather in the selected city's time zone. Open-Meteo returns separate arrays for each measurement, so the backend puts them together into one object per hour. The browser keeps that forecast in memory. Choosing another date filters those hours without making another request.

Chart.js 4.5.1 shows temperature and rain probability. Wind remains in the table. Flatpickr 4.6.13 permits only dates returned in the forecast. Both libraries load from jsDelivr. Switching cities destroys the old chart and calendar, and aborts an unfinished forecast request.

## Testing

There is no automated test suite. `npm test` is an unchanged placeholder that reports no test specified. JavaScript syntax can be checked without running the app:

```sh
node --check index.js
node --check public/app.js
node --check public/planner.js
```

These only catch syntax errors. To check how the app actually works, run it and go through these steps:

1. Visit Home, About, and Planner through navigation and by entering their URLs directly.
2. Confirm the Home page displays its server message.
3. Search for College Park and distinguish the returned places by region and country.
4. Try an unmatched city name and confirm the empty-results message.
5. Select a city and check that the forecast table and chart load.
6. Choose another available date. Confirm that the table and chart update together and that unavailable dates cannot be selected.
7. Select another city and confirm the calendar and forecast reset.
8. Save a new city. Confirm the success message, refreshed list, and row in Supabase.
9. Save it again and confirm the duplicate message.
10. Reload the Planner and open a saved city. Its forecast should load from the stored coordinates.
11. Use Tab to reach links, controls, and the scrollable table. Check the calendar with keyboard input as well.
12. Repeat the main flows in desktop Chrome, Edge, Firefox, and Safari. Check narrow layouts and phone browsers separately.

For backend validation, opening `/api/forecast` without coordinates should return `400`. Latitude `999` should also return `400`. The API reference includes a POST example; a new location should return `201`, a duplicate `409`, and invalid coordinates `400`.

The save, duplicate, invalid-coordinate, and Supabase-row checks have passed during development. Search, forecasts, date filtering, the chart, calendar, and favorites have also been checked manually. Full browser testing and testing after deployment still need to be done.

## Deployment to Vercel

The app has not been deployed yet. Keep the Week 13 `index.js`, `public`, and `vercel.json` structure when setting it up.

1. Review the files before committing. `.env`, `node_modules`, `.DS_Store`, and `.vercel` are ignored, and `node_modules` has been removed from Git tracking without deleting the local dependencies. Keep `.env.example` in the repository with its credential fields blank. The template history is preserved.
2. Create your own public GitHub repository and push the project. Keep the template attribution. Team members should contribute through their own accounts.
3. Import that repository into Vercel and choose a supported Node.js runtime compatible with the app. There is no frontend build command.
4. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in Vercel's environment settings. Do not upload `.env` as a public file. Leave `PORT` to the hosting environment.
5. Deploy and inspect build/function logs if it fails. The current lecture configuration still needs verification on the actual deployment.
6. Test `/`, `/about`, `/planner`, and `/api/health` on the deployed URL. Repeat search, forecast, date selection, saved-list reads, and a new save. Check Supabase for the saved row.

Check the actual deployed URL even if everything works locally. Once it works there, use the final repository and deployed URLs for the submission.

## Maintenance and known issues

The shared list has no per-user ownership, deletion route, or size limit. Public users can add records through Express. Request rate limits, caching, and automated tests are not implemented.

The About page mentions an activity selector that the current app does not have. There is an extra closing brace in the stylesheet, and the startup log prints the port placeholder literally. Review these separately before submission. Those fixes are still separate from this documentation.

Keep null weather measurements as unavailable values. Do not replace them with zero. Forecast timestamps are local to the returned time zone; converting them as browser-local dates can shift the displayed hours. `retrievedAt` is when Express fetched the response, not the model's update time.

For the remaining submission work and possible later features, see the [README roadmap](../README.md#roadmap-and-submission-status). Endpoint details are in [api.md](api.md).
