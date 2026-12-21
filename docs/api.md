# API reference

The frontend calls these endpoints through Fetch. Examples use `http://localhost:3000`; use the deployed domain when testing Vercel. Successful responses are JSON. Route errors have a `message` field, although Express may return a different format for malformed JSON.

## GET /api/health

Returns `200` with `status: "ok"` and `message: "Playcast server is running"`. The Home page calls it. It checks Express, not database or weather-provider connectivity.

## GET /api/locations

Example: `/api/locations?name=College%20Park`.

Requires a city name with 2–100 characters after trimming. Returns `200` with up to six matches. Each record has `name`, `region`, `country`, `latitude`, and `longitude`. No matches returns `[]`.

Invalid input returns `400`. A failed provider request returns `502`. Requests time out after 10 seconds. The Planner search form uses this endpoint.

## GET /api/forecast

Example: `/api/forecast?latitude=38.98&longitude=-76.94`.

Both coordinates are required. Latitude must be finite and between -90 and 90; longitude must be finite and between -180 and 180. Zero is valid.

Returns `200` with `timezone`, `retrievedAt`, `units`, and an `hours` array covering seven forecast days. Each hour has `time`, `temperature`, `rainProbability`, and `windSpeed`. Units are Celsius, percent, and km/h. Missing measurements stay null.

Hourly times are local to the returned time zone. `retrievedAt` records the server's retrieval time in UTC. Invalid or missing coordinates return `400`; provider failure or incomplete data returns `502`. Provider requests time out after 10 seconds.

The Planner calls this after selecting a city. Date changes filter the response without another request.

## GET /api/favorites

Returns `200` with the shared saved locations, newest first. Each record has `id` (UUID), `name`, `region`, `country`, `latitude`, `longitude`, and `created_at` (timestamp). An empty table returns `[]`. No sign-in is required.

Missing Supabase configuration or a failed query returns `503`. The Planner calls this on page load, after saving, and when retrying a failed list request.

## POST /api/favorites

Send JSON with the `Content-Type: application/json` header:

```json
{
  "name": "College Park",
  "region": "Maryland",
  "country": "United States",
  "latitude": 38.98067,
  "longitude": -76.93692
}
```

`name` is required and must have 1–150 characters after trimming. `region` and `country` are optional strings with a maximum of 150 characters before trimming. Both default to an empty string. Coordinates must be finite numbers, not strings, within the same ranges as the forecast endpoint.

Returns `201` with the saved record, including its generated `id` and `created_at`. Invalid input returns `400`, duplicate coordinates return `409`, and missing configuration or database errors return `503`. The Planner's Save location button uses this endpoint. No sign-in is required.

To test it while the server is running:

```sh
curl -i http://localhost:3000/api/favorites \
  -H 'Content-Type: application/json' \
  -d '{"name":"College Park","region":"Maryland","country":"United States","latitude":38.98067,"longitude":-76.93692}'
```

This saves a real row. Repeating it returns `409` if that location is already saved. The app has no PUT, PATCH, or DELETE routes.
