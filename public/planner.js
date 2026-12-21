const searchForm = document.getElementById('city-search-form');
const cityInput = document.getElementById('city-input');
const searchStatus = document.getElementById('search-status');
const searchResults = document.getElementById('search-results');
const searchButton = searchForm.querySelector('button[type="submit"]');
const selectedLocationSection =
  document.getElementById('selected-location');

const selectedLocationName =
  document.getElementById('selected-location-name');

let selectedLocation = null;
const saveLocationButton = document.getElementById('save-location');
const saveStatus = document.getElementById('save-status');
const favoritesStatus = document.getElementById('favorites-status');
const savedLocationsList = document.getElementById('saved-locations');
const retryFavoritesButton = document.getElementById('retry-favorites');

saveLocationButton.addEventListener('click', saveFavorite);
retryFavoritesButton.addEventListener('click', loadFavorites);

const forecastSection = document.getElementById('forecast-section');
const forecastStatus = document.getElementById('forecast-status');
const forecastTable = document.getElementById('forecast-table');
const forecastCaption = document.getElementById('forecast-caption');
const forecastBody = document.getElementById('forecast-body');

let forecastController = null;
const forecastDateControl = document.getElementById('forecast-date-control');
const forecastDate = document.getElementById('forecast-date');
let currentForecast = null;
let forecastDatePicker = null;
const forecastChartContainer = document.getElementById('forecast-chart-container');
const forecastChartCanvas = document.getElementById('forecast-chart');
let weatherChart = null;





searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();

  searchResults.replaceChildren();

  if (city.length < 2 || city.length > 100) {
    searchStatus.textContent =
      'Enter a city name between 2 and 100 characters.';
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = 'Searching...';
  searchStatus.textContent = 'Searching for matching cities...';

  try {
    const query = new URLSearchParams({ name: city });

    const response = await fetch('/api/locations?' + query.toString());
    const locations = await response.json();

    if (!response.ok) {
      throw new Error(locations.message || 'Location search failed.');
    }

    if (locations.length === 0) {
      searchStatus.textContent =
        'No matching cities. Try another spelling or a nearby city.';
      return;
    }

    searchStatus.textContent =
      'Found ' + locations.length + ' matching locations.';

    locations.forEach((location) => {
  const item = document.createElement('li');
  const button = document.createElement('button');

  const locationName = [
    location.name,
    location.region,
    location.country,
  ]
    .filter(Boolean)
    .join(', ');

  button.type = 'button';
  button.className = 'location-result';
  button.textContent = locationName;

  button.addEventListener('click', () => {
    selectedLocation = location;
    saveStatus.textContent = '';

    selectedLocationName.textContent = locationName;
    selectedLocationSection.hidden = false;

    searchResults.replaceChildren();
    searchStatus.textContent = 'Location selected: ' + locationName;

    loadForecast(selectedLocation);
  });

  item.appendChild(button);
  searchResults.appendChild(item);
});
  } catch (error) {
    searchStatus.textContent = error.message;
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = 'Search';
  }
});

async function loadForecast(location) {
  if (forecastController) {
    forecastController.abort();
  }

  const controller = new AbortController();
  forecastController = controller;

  if (weatherChart) {
    weatherChart.destroy();
    weatherChart = null;
  }
  forecastChartContainer.hidden = true;

  forecastSection.hidden = false;
  forecastTable.hidden = true;
  forecastDateControl.hidden = true;
  if (forecastDatePicker) {
    forecastDatePicker.destroy();
    forecastDatePicker = null;
  }
  forecastDate.value = '';
  currentForecast = null;
  forecastBody.replaceChildren();
  forecastStatus.textContent = 'Loading hourly weather...';

  try {
    const query = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
    });

    console.log('Forecast request:', '/api/forecast?' + query.toString());

    const response = await fetch('/api/forecast?' + query.toString(), {
      signal: controller.signal,
    });

    const forecast = await response.json();

    if (!response.ok) {
      throw new Error(forecast.message || 'Unable to load the forecast.');
    }

    currentForecast = forecast;

    const dates = [...new Set(
      forecast.hours.map((hour) => hour.time.slice(0, 10))
    )];

    if (typeof flatpickr === 'undefined') {
      throw new Error('The date calendar could not load. Check your connection and refresh the page.');
    }

    forecastDatePicker = flatpickr(forecastDate, {
      dateFormat: 'Y-m-d',
      defaultDate: dates[0],
      enable: dates,
      disableMobile: true,
      onChange: () => {
        renderForecastDay();
      },
      onReady: (selectedDates, dateString, instance) => {
        instance.calendarContainer.classList.add('forecast-calendar');
      },
    });

    forecastCaption.textContent =
      'Weather for ' + location.name +
      ' — local time: ' + forecast.timezone;

    forecastDateControl.hidden = false;
    renderForecastDay();
  } catch (error) {
    if (error.name === 'AbortError') {
      return;
    }

    forecastStatus.textContent = error.message;
  }
}


function formatMeasurement(value, unit) {
  if (value === null || value === undefined) {
    return 'Unavailable';
  }

  return value + ' ' + unit;
}

function renderForecastDay() {
  if (!currentForecast) {
    return;
  }

  const selectedDate = forecastDate.value;
  const hours = currentForecast.hours.filter((hour) => {
    return hour.time.slice(0, 10) === selectedDate;
  });

  forecastBody.replaceChildren();

  hours.forEach((hour) => {
    const row = document.createElement('tr');
    const timeCell = document.createElement('th');
    timeCell.scope = 'row';
    timeCell.textContent = hour.time.slice(11, 16);
    row.appendChild(timeCell);

    const measurements = [
      formatMeasurement(hour.temperature, currentForecast.units.temperature),
      formatMeasurement(hour.rainProbability, currentForecast.units.rainProbability),
      formatMeasurement(hour.windSpeed, currentForecast.units.windSpeed),
    ];

    measurements.forEach((measurement) => {
      const cell = document.createElement('td');
      cell.textContent = measurement;
      row.appendChild(cell);
    });

    forecastBody.appendChild(row);
  });

  forecastStatus.textContent =
    'Showing ' + hours.length + ' hours for ' + selectedDate +
    '. Times are local to ' + currentForecast.timezone + '.';
  forecastTable.hidden = false;
  renderWeatherChart(hours);
}


function renderWeatherChart(hours) {
  if (weatherChart) {
    weatherChart.destroy();
    weatherChart = null;
  }

  if (typeof Chart === 'undefined') {
    forecastChartContainer.hidden = true;
    return;
  }

  forecastChartContainer.hidden = false;
  weatherChart = new Chart(forecastChartCanvas, {
    type: 'line',
    data: {
      labels: hours.map((hour) => hour.time.slice(11, 16)),
      datasets: [
        {
          label: 'Temperature (°C)',
          data: hours.map((hour) => hour.temperature),
          borderColor: '#246044',
          backgroundColor: '#246044',
          yAxisID: 'temperature',
          borderWidth: 2,
          pointRadius: 2,
          tension: 0.2,
        },
        {
          label: 'Rain chance (%)',
          data: hours.map((hour) => hour.rainProbability),
          borderColor: '#356aaf',
          backgroundColor: '#356aaf',
          borderDash: [6, 4],
          yAxisID: 'rain',
          borderWidth: 2,
          pointRadius: 2,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom' },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { maxTicksLimit: 8 },
          title: { display: true, text: 'Local time' },
        },
        temperature: {
          position: 'left',
          title: { display: true, text: 'Temperature (°C)' },
          grid: { color: '#dce1dd' },
        },
        rain: {
          position: 'right',
          min: 0,
          max: 100,
          title: { display: true, text: 'Rain chance (%)' },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
}


async function saveFavorite() {
  if (!selectedLocation) {
    return;
  }

  const locationToSave = selectedLocation;
  saveLocationButton.disabled = true;
  saveLocationButton.textContent = 'Saving...';
  saveStatus.textContent = '';

  try {
    const response = await fetch('/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: locationToSave.name,
        region: locationToSave.region,
        country: locationToSave.country,
        latitude: locationToSave.latitude,
        longitude: locationToSave.longitude,
      }),
    });
    const favorite = await response.json();

    if (!response.ok) {
      throw new Error(favorite.message || 'Unable to save this location.');
    }

    if (selectedLocation === locationToSave) {
      saveStatus.textContent = 'Location saved';
    }
    await loadFavorites();
  } catch (error) {
    if (selectedLocation === locationToSave) {
      saveStatus.textContent = error.message;
    }
  } finally {
    saveLocationButton.disabled = false;
    saveLocationButton.textContent = 'Save location';
  }
}

async function loadFavorites() {
  favoritesStatus.textContent = 'Loading saved locations...';
  retryFavoritesButton.hidden = true;
  savedLocationsList.replaceChildren();

  try {
    const response = await fetch('/api/favorites');
    const favorites = await response.json();

    if (!response.ok) {
      throw new Error(favorites.message || 'Unable to load saved locations.');
    }

    favoritesStatus.textContent = favorites.length === 0
      ? 'No saved locations yet.'
      : 'Select a saved location to view its forecast.';

    favorites.forEach((favorite) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const locationName = [favorite.name, favorite.region, favorite.country]
        .filter(Boolean)
        .join(', ');

      button.type = 'button';
      button.className = 'saved-location';
      button.textContent = locationName;
      button.addEventListener('click', () => {
        selectedLocation = favorite;
        selectedLocationName.textContent = locationName;
        selectedLocationSection.hidden = false;
        saveStatus.textContent = '';
        searchResults.replaceChildren();
        searchStatus.textContent = 'Location selected: ' + locationName;
        loadForecast(selectedLocation);
      });

      item.appendChild(button);
      savedLocationsList.appendChild(item);
    });
  } catch (error) {
    favoritesStatus.textContent = error.message;
    retryFavoritesButton.hidden = false;
  }
}

loadFavorites();
