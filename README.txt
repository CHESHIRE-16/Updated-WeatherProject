BUKIDNON WEATHER MONITORING AND FORECAST SYSTEM
================================================

PROJECT FILES
-------------
index.html  - website structure and six navigation pages
style.css   - responsive blue-and-white dashboard design
script.js   - Leaflet map, OpenWeather requests, forecasts, alerts,
              comparisons, local history, charts, and CSV export

HOW TO RUN IN VS CODE
---------------------
1. Extract this ZIP file.
2. Open the extracted folder in Visual Studio Code.
3. Open script.js.
4. Find:
      const API_KEY = "YOUR_OPENWEATHER_API_KEY";
5. Replace the placeholder with your own OpenWeather API key.
6. Save the file.
7. Run index.html using VS Code Live Server, or another local web server.
   If Live Server is not installed, open Extensions in VS Code, search
   for "Live Server" by Ritwick Dey, and install it.
8. Make sure you have an internet connection because Leaflet, map tiles,
   Chart.js, and OpenWeather are loaded online.

NAVIGATION
----------
1. Dashboard - Weather at a Glance, metrics, forecast preview, map preview
2. Weather Map - Leaflet map with five Bukidnon municipality markers
3. Forecast - next 24 hours and daily summaries from the 5-day/3-hour API
4. Weather Alerts - system-generated advisories based on forecast thresholds
5. Analytics & History - browser-local readings, charts, CSV export
6. Compare Locations - current weather comparison for five locations

IMPORTANT LIMITATIONS AND NOTES
-------------------------------
- This is a front-end student project starter. It uses OpenWeather's
  current weather endpoint and 5-day / 3-hour forecast endpoint.
- The daily forecast cards summarize the forecast intervals returned by
  the API. They are not a separate official daily forecast product.
- Weather alerts are rule-based project advisories, NOT official PAGASA
  warnings. Clearly identify them as automated advisories.
- The Rainfall Map Layer control is a placeholder. Actual rainfall map
  tiles require a supported weather-map tile service and eligible API access.
  Do not present the placeholder as a working rainfall overlay.
- Weather history is saved in this browser's localStorage only. It is not
  a shared database, and records begin only after the app retrieves weather.
- Comparison and weather data require a working API key and internet.
- API keys embedded in browser JavaScript are visible to website visitors.
  Do not commit a real key to a public GitHub repository. For public hosting,
  use a backend server to keep the key private. If the key has already been
  exposed publicly, revoke or regenerate it.

WIND SPEED
----------
The OpenWeather metric response provides wind speed in meters per second.
This project multiplies it by 3.6 and displays kilometers per hour.

DATA SOURCE
-----------
OpenWeather API: https://openweathermap.org/api
OpenStreetMap: https://www.openstreetmap.org/copyright
Leaflet: https://leafletjs.com/
Chart.js: https://www.chartjs.org/
