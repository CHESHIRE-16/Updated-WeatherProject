// ============================================================
// BUKIDNON WEATHER MONITORING AND FORECAST SYSTEM
// ============================================================

// OPENWEATHER API KEY
const API_KEY = "5375d206fc6b0d2966763ccff8005d71";

const CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

// ============================================================
// BUKIDNON LOCATIONS
// ============================================================

const LOCATIONS = [
    { name: "Malaybalay City", lat: 8.1575, lon: 125.1278 },
    { name: "Valencia City", lat: 7.9064, lon: 125.0942 },
    { name: "Maramag", lat: 7.7633, lon: 125.0050 },
    { name: "Quezon", lat: 7.7308, lon: 125.0980 },
    { name: "Manolo Fortich", lat: 8.3697, lon: 124.8640 }
];

// ============================================================
// GLOBAL VARIABLES
// ============================================================

const $ = id => document.getElementById(id);

let selectedLocation = LOCATIONS[4];

let currentMap = null;
let dashboardMap = null;

let mapReady = false;
let dashboardMapReady = false;

let currentChart = null;
let humidityChart = null;

let latestCurrent = null;
let latestForecast = [];

// ============================================================
// API KEY VALIDATION
// ============================================================

function apiReady() {
    return (
        typeof API_KEY === "string" &&
        API_KEY.trim().length > 20 &&
        API_KEY !== "YOUR_OPENWEATHER_API_KEY"
    );
}

// ============================================================
// STATUS MESSAGE
// ============================================================

function setStatus(message, type = "success") {
    const el = $("statusMessage");

    if (!el) return;

    el.textContent = message;
    el.className = `status-message show ${type}`;
}

function clearStatus() {
    const el = $("statusMessage");

    if (el) {
        el.className = "status-message";
        el.textContent = "";
    }
}

function setConnection(online, message) {
    const el = $("connectionStatus");

    if (!el) return;

    el.className = online
        ? "connection online"
        : "connection";

    const icon = el.querySelector("i");

    el.textContent = message;

    if (icon) {
        el.prepend(icon);
        el.append(" ");
    }
}

// ============================================================
// HIDE API SETUP WARNING
// ============================================================

function updateSetupNotice() {
    const notice = $("setupNotice");

    if (!notice) return;

    if (apiReady()) {
        notice.hidden = true;
        notice.style.display = "none";
    } else {
        notice.hidden = false;
        notice.style.display = "block";
    }
}

// ============================================================
// LOCATION SELECTORS
// ============================================================

function populateSelects() {
    const selectors = [
        "dashboardLocation",
        "mapLocation",
        "forecastLocation"
    ];

    selectors.forEach(id => {
        const select = $(id);

        if (!select) return;

        select.innerHTML = LOCATIONS.map((loc, index) => `
            <option value="${index}">
                ${loc.name}
            </option>
        `).join("");

        select.value = String(
            LOCATIONS.indexOf(selectedLocation)
        );
    });
}

function syncSelects() {
    const index = String(
        LOCATIONS.indexOf(selectedLocation)
    );

    [
        "dashboardLocation",
        "mapLocation",
        "forecastLocation"
    ].forEach(id => {
        if ($(id)) $(id).value = index;
    });
}

function setSelectedByIndex(index) {
    selectedLocation =
        LOCATIONS[Number(index)] || LOCATIONS[0];

    syncSelects();
    loadSelectedWeather();
}

// ============================================================
// WEATHER UTILITIES
// ============================================================

function weatherEmoji(main = "") {
    const value = main.toLowerCase();

    if (value.includes("thunder")) return "⛈️";
    if (value.includes("rain")) return "🌧️";
    if (value.includes("drizzle")) return "🌦️";
    if (value.includes("snow")) return "❄️";
    if (value.includes("cloud")) return "☁️";
    if (value.includes("clear")) return "☀️";

    if (
        value.includes("mist") ||
        value.includes("fog") ||
        value.includes("haze")
    ) {
        return "🌫️";
    }

    return "🌤️";
}

function formatDate(date, options = {
    weekday: "short",
    month: "short",
    day: "numeric"
}) {
    return new Intl.DateTimeFormat(
        "en-PH",
        options
    ).format(date);
}

function windKmh(speed) {
    return (Number(speed || 0) * 3.6).toFixed(1);
}

// ============================================================
// OPENWEATHER API REQUESTS
// ============================================================

function currentUrl(location) {
    return `${CURRENT_URL}?lat=${location.lat}&lon=${location.lon}&appid=${encodeURIComponent(API_KEY)}&units=metric`;
}

function forecastUrl(location) {
    return `${FORECAST_URL}?lat=${location.lat}&lon=${location.lon}&appid=${encodeURIComponent(API_KEY)}&units=metric`;
}

async function fetchJSON(url) {
    const response = await fetch(url);

    const data = await response.json();

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error(
                "Invalid or inactive OpenWeather API key. Check your API key."
            );
        }

        if (response.status === 404) {
            throw new Error(
                "Weather information was not found."
            );
        }

        if (response.status === 429) {
            throw new Error(
                "API request limit reached. Please try again later."
            );
        }

        throw new Error(
            data.message || "Unable to retrieve weather data."
        );
    }

    return data;
}

// ============================================================
// LOAD WEATHER DATA
// ============================================================

async function loadSelectedWeather() {

    updateSetupNotice();

    if (!apiReady()) {
        setConnection(false, "API key needed");

        setStatus(
            "Please configure your OpenWeather API key in script.js.",
            "error"
        );

        return;
    }

    if (!navigator.onLine) {
        setConnection(false, "Offline");

        setStatus(
            "No internet connection. Please check your network.",
            "error"
        );

        return;
    }

    setConnection(false, "Loading weather");
    clearStatus();

    try {

        const [current, forecast] = await Promise.all([
            fetchJSON(currentUrl(selectedLocation)),
            fetchJSON(forecastUrl(selectedLocation))
        ]);

        latestCurrent = current;
        latestForecast = forecast.list || [];

        renderCurrent(current);
        renderForecast(forecast);
        renderAlerts(forecast);

        saveHistory(current);
        renderHistory();
        renderCharts();

        setConnection(true, "Connected");

        setStatus(
            `Weather successfully updated for ${selectedLocation.name}.`,
            "success"
        );

    } catch (error) {

        console.error("Weather API Error:", error);

        setConnection(false, "Data unavailable");

        setStatus(
            error.message,
            "error"
        );
    }
}

// ============================================================
// CURRENT WEATHER DISPLAY
// ============================================================

function renderCurrent(data) {

    const temp = Math.round(data.main.temp);
    const humidity = data.main.humidity;
    const wind = windKmh(data.wind?.speed);

    const condition =
        data.weather?.[0]?.description || "Unavailable";

    const emoji = weatherEmoji(
        data.weather?.[0]?.main
    );

    $("currentPlace").textContent =
        `${data.name || selectedLocation.name}, Bukidnon`;

    $("currentTemp").textContent = `${temp}°C`;

    $("currentCondition").textContent = condition;

    $("currentIcon").textContent = emoji;

    $("currentUpdated").textContent =
        `Last updated: ${new Date().toLocaleTimeString("en-PH")}`;

    $("currentHumidity").textContent =
        `${humidity}%`;

    $("currentWind").textContent =
        `${wind} km/h`;

    $("currentFeels").textContent =
        `${Math.round(data.main.feels_like)}°C`;

    $("currentRain").textContent =
        latestForecast[0]
            ? `${Math.round((latestForecast[0].pop || 0) * 100)}%`
            : "N/A";

    $("metricTemp").textContent = `${temp}°C`;

    $("metricHumidity").textContent =
        `${humidity}%`;

    $("metricWind").textContent =
        `${wind} km/h`;

    $("metricPressure").textContent =
        `${data.main.pressure} hPa`;
}

// ============================================================
// GROUP FORECAST BY DAY
// ============================================================

function groupForecastByDay(list) {

    const groups = {};

    list.forEach(item => {

        const key = new Date(item.dt * 1000)
            .toLocaleDateString("en-CA");

        if (!groups[key]) {
            groups[key] = [];
        }

        groups[key].push(item);

    });

    return Object.entries(groups).slice(0, 5);
}

// ============================================================
// HOURLY AND 5-DAY FORECAST
// ============================================================

function renderForecast(data) {

    const list = data.list || [];

    $("forecastPlace").textContent =
        selectedLocation.name;

    // NEXT 24 HOURS

    $("hourlyForecast").innerHTML =
        list.slice(0, 8).map(item => {

            const date = new Date(item.dt * 1000);

            return `
                <article class="hour-card card">

                    <div class="time">
                        ${date.toLocaleTimeString("en-PH", {
                            hour: "numeric"
                        })}
                    </div>

                    <div class="weather-emoji">
                        ${weatherEmoji(item.weather?.[0]?.main)}
                    </div>

                    <strong>
                        ${Math.round(item.main.temp)}°
                    </strong>

                    <small>
                        Rain ${Math.round((item.pop || 0) * 100)}%
                    </small>

                </article>
            `;

        }).join("") ||
        `<div class="empty-state card">
            No hourly forecast available.
        </div>`;

    // 5-DAY FORECAST

    const days = groupForecastByDay(list);

    $("dailyForecast").innerHTML =
        days.map(([key, items]) => {

            const temps = items.map(
                item => item.main.temp
            );

            const average = Math.round(
                temps.reduce((a, b) => a + b, 0) /
                temps.length
            );

            const representative =
                items[Math.floor(items.length / 2)];

            const rainChance = Math.round(
                Math.max(
                    ...items.map(item => item.pop || 0)
                ) * 100
            );

            return `
                <article class="day-card card">

                    <h3>
                        ${formatDate(
                            new Date(`${key}T12:00:00`)
                        )}
                    </h3>

                    <div class="weather-emoji">
                        ${weatherEmoji(
                            representative.weather?.[0]?.main
                        )}
                    </div>

                    <strong>${average}°C</strong>

                    <p>
                        ${representative.weather?.[0]?.description || ""}
                    </p>

                    <small>
                        Rain chance: ${rainChance}%
                    </small>

                </article>
            `;

        }).join("") ||
        `<div class="empty-state card">
            No daily forecast available.
        </div>`;

    // DASHBOARD FORECAST PREVIEW

    $("dashboardForecast").innerHTML =
        days.map(([key, items]) => {

            const representative =
                items[Math.floor(items.length / 2)];

            const average = Math.round(
                items.reduce(
                    (sum, item) => sum + item.main.temp,
                    0
                ) / items.length
            );

            return `
                <div class="forecast-mini">

                    <span>
                        ${formatDate(
                            new Date(`${key}T12:00:00`),
                            { weekday: "short" }
                        )}
                    </span>

                    <b>
                        ${weatherEmoji(
                            representative.weather?.[0]?.main
                        )}
                    </b>

                    <strong>${average}°C</strong>

                    <span>
                        ${representative.weather?.[0]?.main || ""}
                    </span>

                </div>
            `;

        }).join("") ||
        `<div class="empty-state">
            Forecast unavailable.
        </div>`;
}

// ============================================================
// WEATHER ALERTS AND ADVISORIES
// ============================================================

function renderAlerts(data) {

    const alerts = [];

    (data.list || []).forEach(item => {

        const condition =
            item.weather?.[0]?.description || "";

        const wind = item.wind?.speed || 0;
        const rain = item.pop || 0;
        const temp = item.main?.temp || 0;

        const time = new Date(item.dt * 1000)
            .toLocaleString("en-PH", {
                weekday: "short",
                hour: "numeric",
                minute: "2-digit"
            });

        if (rain >= 0.7) {
            alerts.push({
                type: "Rain Advisory",
                icon: "🌧️",
                time,
                detail: `Rain probability is ${Math.round(rain * 100)}%. Prepare for possible rainfall.`
            });
        }

        if (wind >= 10) {
            alerts.push({
                type: "Strong Wind Advisory",
                icon: "💨",
                time,
                detail: `Forecast wind speed is ${wind.toFixed(1)} m/s. Secure loose outdoor objects.`
            });
        }

        if (temp >= 35) {
            alerts.push({
                type: "High Temperature Advisory",
                icon: "🌡️",
                time,
                detail: `Forecast temperature is ${Math.round(temp)}°C. Stay hydrated and avoid prolonged exposure to heat.`
            });
        }

        if (condition.toLowerCase().includes("thunderstorm")) {
            alerts.push({
                type: "Thunderstorm Advisory",
                icon: "⛈️",
                time,
                detail: "Thunderstorm conditions are forecast. Monitor official weather bulletins."
            });
        }

    });

    const unique = [
        ...new Map(
            alerts.map(alert => [
                `${alert.type}-${alert.time}`,
                alert
            ])
        ).values()
    ].slice(0, 12);

    $("alertNavCount").textContent = unique.length;

    $("alertSummary").textContent =
        `${unique.length} advisory item${unique.length === 1 ? "" : "s"}`;

    $("alertsList").innerHTML = unique.length
        ? unique.map(alert => `
            <div class="alert-item">

                <div class="alert-symbol">
                    ${alert.icon}
                </div>

                <div>
                    <h3>
                        ${alert.type} · ${alert.time}
                    </h3>

                    <p>${alert.detail}</p>
                </div>

            </div>
        `).join("")
        : `
            <div class="empty-state">
                No advisory thresholds were triggered.
                Continue checking official weather bulletins.
            </div>
        `;
}

// ============================================================
// LEAFLET WEATHER MAP
// ============================================================

function initMap(containerId) {

    if (typeof L === "undefined") {
        console.error("Leaflet library was not loaded.");
        return null;
    }

    const container = $(containerId);

    if (!container) return null;

    const map = L.map(containerId).setView(
        [8.05, 125.03],
        9
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    ).addTo(map);

    const markers = L.layerGroup().addTo(map);

    LOCATIONS.forEach((loc, index) => {

        const marker = L.marker([
            loc.lat,
            loc.lon
        ]).addTo(markers);

        marker.bindPopup(`
            <strong>${loc.name}</strong>
            <br>
            <button onclick="chooseMapLocation(${index})">
                View weather
            </button>
        `);

    });

    return map;
}

// ============================================================
// MAP LOCATION SELECTION
// ============================================================

window.chooseMapLocation = function(index) {

    setSelectedByIndex(index);

    showPage("dashboard");

};

// ============================================================
// MAP INITIALIZATION
// ============================================================

function ensureMap(page) {

    if (page === "map" && !mapReady) {

        currentMap = initMap("mainMap");

        mapReady = Boolean(currentMap);

        setTimeout(() => {
            currentMap?.invalidateSize();
        }, 200);

    }

    if (page === "dashboard" && !dashboardMapReady) {

        dashboardMap = initMap("dashboardMap");

        dashboardMapReady = Boolean(dashboardMap);

        setTimeout(() => {
            dashboardMap?.invalidateSize();
        }, 200);

    }
}

// ============================================================
// WEATHER HISTORY
// ============================================================

function getHistory() {

    try {
        return JSON.parse(
            localStorage.getItem("bukidnonWeatherHistory") || "[]"
        );
    } catch {
        return [];
    }
}

function saveHistory(data) {

    const history = getHistory();

    const record = {
        time: new Date().toLocaleString("en-PH"),
        location: selectedLocation.name,
        temp: Math.round(data.main.temp),
        humidity: data.main.humidity,
        wind: windKmh(data.wind?.speed)
    };

    history.push(record);

    localStorage.setItem(
        "bukidnonWeatherHistory",
        JSON.stringify(history.slice(-100))
    );
}

function renderHistory() {

    const history = getHistory();

    $("historyTable").innerHTML = history.length
        ? history.slice().reverse().slice(0, 30)
            .map(record => `
                <tr>
                    <td>${record.time}</td>
                    <td>${record.location}</td>
                    <td>${record.temp}°C</td>
                    <td>${record.humidity}%</td>
                    <td>${record.wind} km/h</td>
                </tr>
            `).join("")
        : `
            <tr>
                <td colspan="5" class="empty-cell">
                    No saved weather records yet.
                </td>
            </tr>
        `;
}

// ============================================================
// ANALYTICS AND CHARTS
// ============================================================

function renderCharts() {

    if (typeof Chart === "undefined") return;

    const history = getHistory().slice(-20);

    const labels = history.map(record =>
        record.time.split(",").pop().trim()
    );

    if (currentChart) {
        currentChart.destroy();
    }

    if (humidityChart) {
        humidityChart.destroy();
    }

    currentChart = new Chart(
        $("temperatureChart"),
        {
            type: "line",

            data: {
                labels,

                datasets: [{
                    label: "Temperature °C",

                    data: history.map(record => record.temp),

                    borderColor: "#1976d2",
                    backgroundColor: "rgba(25,118,210,.12)",

                    fill: true,
                    tension: 0.35
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );

    humidityChart = new Chart(
        $("humidityChart"),
        {
            type: "bar",

            data: {
                labels,

                datasets: [{
                    label: "Humidity %",

                    data: history.map(record => record.humidity),

                    backgroundColor: "#54a9df",
                    borderRadius: 5
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}

// ============================================================
// EXPORT WEATHER HISTORY TO CSV
// ============================================================

function exportCSV() {

    const history = getHistory();

    if (!history.length) {
        setStatus(
            "There are no weather records to export.",
            "error"
        );
        return;
    }

    const rows = [
        [
            "Date and time",
            "Location",
            "Temperature C",
            "Humidity percent",
            "Wind km/h"
        ],

        ...history.map(record => [
            record.time,
            record.location,
            record.temp,
            record.humidity,
            record.wind
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "bukidnon-weather-history.csv";

    link.click();

    URL.revokeObjectURL(url);
}

// ============================================================
// COMPARE BUKIDNON LOCATIONS
// ============================================================

async function loadComparison() {

    if (!apiReady()) {
        setStatus(
            "Please configure your OpenWeather API key.",
            "error"
        );
        return;
    }

    $("compareGrid").innerHTML = `
        <div class="empty-state card">
            Loading weather for all locations...
        </div>
    `;

    try {

        const results = await Promise.all(
            LOCATIONS.map(async location => {

                try {
                    const data = await fetchJSON(
                        currentUrl(location)
                    );

                    return {
                        location,
                        data
                    };

                } catch (error) {
                    return {
                        location,
                        error: error.message
                    };
                }

            })
        );

        $("compareGrid").innerHTML =
            results.map(({ location, data, error }) => {

                if (error) {
                    return `
                        <article class="compare-card card">
                            <h3>${location.name}</h3>
                            <p>${error}</p>
                        </article>
                    `;
                }

                return `
                    <article class="compare-card card">

                        <h3>${location.name}</h3>

                        <div class="compare-temp">
                            ${Math.round(data.main.temp)}°C
                        </div>

                        <p>
                            ${weatherEmoji(data.weather?.[0]?.main)}
                            ${data.weather?.[0]?.description || ""}
                        </p>

                        <div class="compare-stats">

                            <span>
                                💧 ${data.main.humidity}%
                            </span>

                            <span>
                                🌬 ${windKmh(data.wind?.speed)} km/h
                            </span>

                        </div>

                    </article>
                `;

            }).join("");

    } catch (error) {

        setStatus(error.message, "error");

    }
}

// ============================================================
// PAGE NAVIGATION
// ============================================================

function showPage(page) {

    document.querySelectorAll(".page-section")
        .forEach(section => {

            section.classList.toggle(
                "active",
                section.id === `page-${page}`
            );

        });

    document.querySelectorAll(".nav-link")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });

    const titles = {
        dashboard: "Dashboard",
        map: "Weather Map",
        forecast: "Forecast",
        alerts: "Weather Alerts",
        analytics: "Analytics & History",
        compare: "Compare Locations"
    };

    $("pageTitle").textContent =
        titles[page] || "Dashboard";

    ensureMap(page);

    if (page === "analytics") {
        renderHistory();
        renderCharts();
    }

    if (page === "map") {
        setTimeout(() => {
            currentMap?.invalidateSize();
        }, 150);
    }

    if (page === "dashboard") {
        setTimeout(() => {
            dashboardMap?.invalidateSize();
        }, 150);
    }

    $("sidebar").classList.remove("open");
}

// ============================================================
// EVENT LISTENERS
// ============================================================

function bindEvents() {

    document.querySelectorAll(".nav-link")
        .forEach(button => {

            button.addEventListener("click", () => {
                showPage(button.dataset.page);
            });

        });

    document.querySelectorAll("[data-goto]")
        .forEach(button => {

            button.addEventListener("click", () => {
                showPage(button.dataset.goto);
            });

        });

    [
        "dashboardLocation",
        "mapLocation",
        "forecastLocation"
    ].forEach(id => {

        $(id).addEventListener("change", event => {
            setSelectedByIndex(event.target.value);
        });

    });

    $("refreshAll").addEventListener(
        "click",
        loadSelectedWeather
    );

    $("loadCompare").addEventListener(
        "click",
        loadComparison
    );

    $("exportHistory").addEventListener(
        "click",
        exportCSV
    );

    $("clearHistory").addEventListener("click", () => {

        if (confirm("Delete all saved weather history?")) {

            localStorage.removeItem(
                "bukidnonWeatherHistory"
            );

            renderHistory();
            renderCharts();

            setStatus(
                "Weather history cleared.",
                "success"
            );
        }

    });

    $("mobileMenu").addEventListener("click", () => {
        $("sidebar").classList.toggle("open");
    });

    $("rainLayerToggle").addEventListener("change", event => {

        if (event.target.checked) {

            setStatus(
                "Rainfall overlay is not enabled in this version. It requires a supported weather-map tile service.",
                "error"
            );

        } else {
            clearStatus();
        }

    });

    window.addEventListener("online", () => {

        setConnection(true, "Online");

        setStatus(
            "Internet connection restored. Refresh weather to update data.",
            "success"
        );

    });

    window.addEventListener("offline", () => {

        setConnection(false, "Offline");

        setStatus(
            "Internet connection lost. Please reconnect.",
            "error"
        );

    });
}

// ============================================================
// INITIALIZE SYSTEM
// ============================================================

function init() {

    console.log("Bukidnon Weather Monitoring System initialized.");

    updateSetupNotice();

    populateSelects();

    bindEvents();

    ensureMap("dashboard");

    renderHistory();

    if (apiReady()) {

        loadSelectedWeather();

    } else {

        setConnection(false, "API key needed");

        setStatus(
            "Add your OpenWeather API key in script.js to activate live weather.",
            "error"
        );

    }
}

// ============================================================
// START APPLICATION
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    init
);