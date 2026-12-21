# API reference

There are five application endpoints. The frontend calls them with Fetch, and Express handles the requests to Supabase and Open-Meteo.

These examples use `http://localhost:3000`. Use the deployed URL once the app is hosted. Responses are normally JSON, and the error responses written in the routes include a `message`. Invalid JSON in a request body is handled by Express, so that error can look different.

## GET /api/health

Checks that Express responds. It does not check Supabase or Open-Meteo connectivity.

Response: `200 OK`.

```json
{
  "status": "ok",
  "message": "Playcast server is running"
}
```

The Home page uses this endpoint for its server-status message.

## GET /api/locations

Searches Open-Meteo Geocoding for a city. The `name` query parameter must be a string with 2–100 characters after trimming.

```text
/api/locations?name=College%20Park
```

Response: `200 OK` with up to six matching locations. No matches returns `[]`.

Example record:

```json
{
  "name": "College Park",
  "region": "Maryland",
  "country": "United States",
  "latitude": 38.98067,
  "longitude": -76.93692
}
```

The response is an array of these records. Region and country can be empty strings when the provider omits them.

Errors: `400` for an invalid search term; `502` when the external request fails. The provider request has a 10-second timeout. The Planner search form calls this route.

## GET /api/forecast

Retrieves seven days of hourly weather from Open-Meteo.

```text
/api/forecast?latitude=38.98&longitude=-76.94
```

Both query parameters are required. Latitude must be finite and between -90 and 90. Longitude must be finite and between -180 and 180. Zero is valid for either coordinate.

Response: `200 OK`. The following is an illustrative response with one hour; actual responses contain the available forecast hours.

```json
{
  "timezone": "America/New_York",
  "retrievedAt": "2026-12-20T12:00:00.000Z",
  "units": {
    "temperature": "°C",
    "rainProbability": "%",
    "windSpeed": "km/h"
  },
  "hours": [
    {
      "time": "2026-12-20T12:00",
      "temperature": 12.5,
      "rainProbability": 20,
      "windSpeed": 10.2
    }
  ]
}
```

`time` represents the selected location's local date and time. `retrievedAt` is a UTC timestamp for the server request, not the weather-model update time. Measurements can be null when unavailable.

Errors: `400` for missing or invalid coordinates; `502` for provider failure or incomplete hourly arrays. The external request has a 10-second timeout.

The Planner calls this route after selecting a search result or saved location. It filters the response in memory when the calendar date changes.

## GET /api/favorites

Reads the shared `favorites` table in Supabase, ordered by `created_at` from newest to oldest. There are no parameters or sign-in requirements.

Response: `200 OK` with an array of records containing:

Each record has an `id` as a UUID string, `name`, `region`, and `country` as strings, `latitude` and `longitude` as numbers, and `created_at` as a timestamp string.

An empty table returns `[]`. Errors return `503` when Supabase is not configured or the query fails.

The Planner loads this list on page load, after a successful save, and when Retry is selected after a failed list request.

## POST /api/favorites

Saves a location to the shared list. Send `Content-Type: application/json`.

```json
{
  "name": "College Park",
  "region": "Maryland",
  "country": "United States",
  "latitude": 38.98067,
  "longitude": -76.93692
}
```

`name` is required and must be a string with 1–150 characters after trimming. `region` and `country` are optional strings, each limited to 150 characters before trimming. Both default to an empty string.

`latitude` and `longitude` must be finite numbers, not numeric strings. Latitude can be -90 to 90, and longitude can be -180 to 180.

Response: `201 Created` with the inserted record, including its generated `id` and `created_at`.

Invalid fields return `400`. A location with coordinates that are already saved returns `409`. Missing Supabase configuration or a failed insert returns `503`.

Example duplicate response:

```json
{"message":"This location is already saved."}
```

To test from a terminal while the server is running:

```sh
curl -i http://localhost:3000/api/favorites \
  -H 'Content-Type: application/json' \
  -d '{"name":"College Park","region":"Maryland","country":"United States","latitude":38.98067,"longitude":-76.93692}'
```

This saves a real row if College Park is not already in the table. Run it again to check the `409` response, then use GET and the Supabase Table Editor to confirm the row is there.

The Planner's Save location button calls this endpoint. There are no PATCH, PUT, or DELETE endpoints in the current app.
