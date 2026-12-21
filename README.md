# PlayCast

PlayCast helps people check the weather before planning something outside. You can search for a city and look at its temperature, rain chance, and wind by the hour. The Planner has a chart and a table, and the calendar lets you choose which day to look at. You can also save cities to a shared list so you do not have to search for them again.

There are three pages: Home, About, and Planner. The project started with the INST377 Week 13 Express template. Open-Meteo handles weather and city searches, and Supabase stores the saved locations. The two frontend libraries are Chart.js for the chart and Flatpickr for the calendar. All application data goes through the Express backend using Fetch.

## Target browsers

The app is intended to work in browsers on desktop. The layout also adjusts for Chrome on Android and Safari on iOS. 

## Developer Manual

[Detailed setup and maintenance instructions](docs/developer-manual.md) · [API reference](docs/api.md)

To set it up locally, start here.

Install Node.js 22 or newer and npm. Development so far has used Node.js 26.13.1. From the project folder, run:

```sh
npm ci
```

Copy `.env.example` to `.env` in the same folder as `index.js`:

```sh
cp .env.example .env
```

Fill in the project URL and secret key so the file looks like this:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REFERENCE.supabase.co
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
PORT=3000
```

Replace the example values with your project's credentials. Keep the secret key on the server and out of Git. The current `.gitignore` includes `.env`.

The database needs a `favorites` table. Its setup SQL is in [docs/developer-manual.md](docs/developer-manual.md#supabase-setup).

Start the development server with:

```sh
npm run dev
```

Open <http://localhost:3000>. This command watches server files and restarts the app after changes. Refresh the browser after editing frontend files. Restart the server manually after changing `.env`.

For a normal server run without the watcher:

```sh
npm start
```

There is no frontend build step. Express serves HTML, CSS, and JavaScript from `public`.

### Testing

There are no automated tests yet. Running `npm test` still gives the placeholder error from the template. Manual checks for search, forecasts, the calendar, the chart, and saved locations are listed in [the testing instructions](docs/developer-manual.md#testing).

The save endpoint was tested manually. It returned `201` for a new save, `409` for a duplicate, and `400` for invalid coordinates. The saved row also showed up in Supabase. Browser testing and checking the deployed app are still left to do.

The server has these endpoints:

- `GET /api/health` checks that the server is running.
- `GET /api/locations?name=College%20Park` searches for cities through Open-Meteo.
- `GET /api/forecast?latitude=38.98&longitude=-76.94` gets hourly weather through Open-Meteo.
- `GET /api/favorites` gets the shared saved locations from Supabase.
- `POST /api/favorites` saves a location to Supabase.

All five endpoints have frontend callers. Request bodies, response fields, and error codes are documented in [docs/api.md](docs/api.md).

### Known limitations

Favorites are shared by everyone using the app. There are no accounts, private lists, or delete controls. The app displays weather measurements but does not rate whether conditions are suitable for a particular sport.

Chart.js and Flatpickr load from a CDN. Weather search requires Open-Meteo, and saved locations require Supabase. If Flatpickr fails to load, the forecast view displays an error. If Chart.js fails to load, the table remains available.

The About page still mentions choosing an activity, although that control is not implemented. The stylesheet has an extra closing brace that should be reviewed separately. The startup log prints `${port}` literally; use the configured port when opening the app. These issues still need to be fixed.

The project has no request caching or application-level rate limiting. Public favorites writes are open to anyone using the endpoint. Forecast retrieval time is returned by the API but not displayed in the Planner.

### Roadmap and submission status

The main things left before submission are putting the project on a public GitHub repository, deploying it to Vercel, and checking that everything works there. The browser checks and known issues above also need to be addressed. For a group submission, each member needs to contribute through their own account.

The package is named `playcast`, and `node_modules` has been removed from Git tracking while staying on the local computer. Install dependencies using `package-lock.json`. `.env`, `node_modules`, `.DS_Store`, and `.vercel` are ignored. `.env.example` has blank credential fields for setup. The template history is still intact; creating the public repository, committing, pushing, and deploying are still pending.

Later on, automated tests and request caching would be useful. Accounts, private favorites, and activity ratings could also be added, but they are not part of the current app.

### Credits

The app started from Anmol Dash's [INST377 Week 13 sample app](https://github.com/anmoldash98/inst377-week13-sampleapp-fa26). Weather and location search use [Open-Meteo](https://open-meteo.com/), with location data from [GeoNames](https://www.geonames.org/). The frontend libraries are [Chart.js](https://www.chartjs.org/) and [Flatpickr](https://flatpickr.js.org/).
