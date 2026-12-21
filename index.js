const express = require('express');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;
const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname + '/public'));

app.get('/', (req, res) => {
  res.sendFile('public/index.html', { root: __dirname });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Playcast server is running',
  });
});

app.get('/about', (req, res) => {
  res.sendFile('public/about.html', {root: __dirname });
});

app.get('/planner', (req, res) => {
  res.sendFile('public/planner.html', { root: __dirname });
});

app.get('/api/locations', async (req, res) => {
  const name = 
    typeof req.query.name ==='string' ? req.query.name.trim() : '';

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        message: "Enter a city name between 2 and 100 characters in length."
      });
    }

    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');

    url.search = new URLSearchParams({
      name: name, 
      count: '6',
      language: 'en',
      format: 'json',
    }).toString();

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        throw new Error('Location provider request failed');
      }

      const data = await response.json();

      const locations = (data.results || []).map((place) => ({
        name: place.name,
        region: place.admin1 || '',
        country: place.country || '',
        latitude: place.latitude,
        longitude: place.longitude
      }));

      res.json(locations);
    } catch (error) {
      console.error('Location search failed:', error.message);

      res.status(502).json({
        message: 'Location search is unavailable. Please try again.',
      });
    }
});

app.get('/api/forecast', async (req, res) => {
  const latitudeInput = req.query.latitude;
  const longitudeInput = req.query.longitude;

  if (
    typeof latitudeInput !== 'string' ||
    typeof longitudeInput !== 'string' ||
    latitudeInput.trim() === '' ||
    longitudeInput.trim() === ''
  ) {
    return res.status(400).json({
      message: 'Latitude and longitude are required.',
    });
  }

  const latitude = Number(latitudeInput);
  const longitude = Number(longitudeInput);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      message: 'Enter valid latitude and longitude coordinates.',
    });
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');

  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly:
      'temperature_2m,precipitation_probability,wind_speed_10m',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    timezone: 'auto',
    forecast_days: '7',
  }).toString();

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error('Weather provider request failed');
    }

    const data = await response.json();
    const hourly = data.hourly;

    if (
      !hourly ||
      !Array.isArray(hourly.time) ||
      hourly.time.length === 0 ||
      ![
        'temperature_2m',
        'precipitation_probability',
        'wind_speed_10m',
      ].every(
        (field) =>
          Array.isArray(hourly[field]) &&
          hourly[field].length === hourly.time.length
      )
    ) {
      throw new Error('Weather provider returned incomplete data');
    }

    const hours = hourly.time.map((time, index) => ({
      time: time,
      temperature: hourly.temperature_2m[index],
      rainProbability: hourly.precipitation_probability[index],
      windSpeed: hourly.wind_speed_10m[index],
    }));

    res.json({
      timezone: data.timezone,
      retrievedAt: new Date().toISOString(),
      units: {
        temperature: '°C',
        rainProbability: '%',
        windSpeed: 'km/h',
      },
      hours: hours,
    });
  } catch (error) {
    console.error('Forecast request failed:', error.message);

    res.status(502).json({
      message: 'The forecast is unavailable. Please try again.',
    });
  }
});

app.get('/api/favorites', async (req, res) => {
  if (!supabase) {
    return res.status(503).json({
      message: 'Supabase is not configured. Add the project URL and secret key to .env and restart the server.',
    });
  }

  const { data, error } = await supabase
    .from('favorites')
    .select('id, name, region, country, latitude, longitude, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Favorites query failed:', error.message);

    return res.status(503).json({
      message: 'Unable to load saved locations. Please try again.',
    });
  }

  res.json(data);
});

app.post('/api/favorites', async (req, res) => {
  if (!supabase) {
    return res.status(503).json({
      message: 'Supabase is not configured.',
    });
  }

  const { name, region = '', country = '', latitude, longitude } =
    req.body || {};

  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    name.trim().length > 150 ||
    typeof region !== 'string' ||
    region.length > 150 ||
    typeof country !== 'string' ||
    country.length > 150
  ) {
    return res.status(400).json({
      message: 'Enter a valid location name, region, and country.',
    });
  }

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      message: 'Enter valid numeric latitude and longitude coordinates.',
    });
  }

  const { data, error } = await supabase
    .from('favorites')
    .insert({
      name: name.trim(),
      region: region.trim(),
      country: country.trim(),
      latitude: latitude,
      longitude: longitude,
    })
    .select('id, name, region, country, latitude, longitude, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'This location is already saved.',
      });
    }

    console.error('Saving favorite failed:', error.message);

    return res.status(503).json({
      message: 'Unable to save this location. Please try again.',
    });
  }

  res.status(201).json(data);
});

app.listen(port, () => {
  console.log('PlayCast is available at http://localhost:${port}');
});