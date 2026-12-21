# PlayCast

PlayCast helps people check the weather before planning something outside. Search for a city, choose a date, and compare hourly temperature, rain chance, and wind in a chart and table. You can also save cities to a shared list.

The app has Home, About, and Planner pages. It uses the INST377 Week 13 Express template, Open-Meteo for weather and city searches, and Supabase for saved locations. Chart.js provides the chart, and Flatpickr provides the calendar. Application data is loaded through the backend using Fetch.

## Target browsers

The app targets current Chrome, Edge, Firefox, and Safari on desktop, plus Chrome on Android and Safari on iOS. Full browser compatibility testing has not been completed.

The project is on [GitHub](https://github.com/kelvinxxle/playcast) and has been deployed to Vercel. The deployed app's main features have been checked manually.

## Developer Manual

[Setup and maintenance](docs/developer-manual.md) · [API details](docs/api.md)

Install Node.js 22 or newer and npm. From the project folder, run:

```sh
npm ci
cp .env.example .env
```

Fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env`. Keep the secret key out of Git and frontend files. The database setup is in the [developer manual](docs/developer-manual.md#supabase-setup).

Start the app with:

```sh
npm run dev
```

Open <http://localhost:3000>. Use `npm start` to run without the watcher. Refresh the browser after frontend edits and restart the server after changing `.env`. There is no build step.

### Testing

There are no automated tests. `npm test` is still the template's placeholder and exits with an error. Manual checks cover search, forecasts, date selection, the chart, and saved locations. Saving has been checked for success (`201`), duplicates (`409`), and invalid coordinates (`400`), including checking the saved row in Supabase. See the [testing steps](docs/developer-manual.md#testing) to repeat them.

### Server API

- `GET /api/health` checks the server.
- `GET /api/locations?name=College%20Park` searches cities.
- `GET /api/forecast?latitude=38.98&longitude=-76.94` gets hourly weather.
- `GET /api/favorites` reads saved locations from Supabase.
- `POST /api/favorites` saves a location to Supabase.

All five are used by the frontend. Request formats and error responses are in [docs/api.md](docs/api.md).

### Known issues and future work

Favorites are shared. There are no accounts or delete controls. Weather requires Open-Meteo, and the chart and calendar require their CDN connections. A failed calendar download prevents forecast display; a failed chart download leaves the table available.

The stylesheet has an extra closing brace, and the server log prints `${port}` literally. These are known issues. Future work includes fixing those issues, finishing browser testing, and adding automated tests.

### Credits

The starting template is Anmol Dash's [Week 13 sample app](https://github.com/anmoldash98/inst377-week13-sampleapp-fa26). Weather comes from [Open-Meteo](https://open-meteo.com/), with location data from [GeoNames](https://www.geonames.org/). The frontend libraries are [Chart.js](https://www.chartjs.org/) and [Flatpickr](https://flatpickr.js.org/).
