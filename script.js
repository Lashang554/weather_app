const apiKey = "8fbbc72b90998a693fe7240795cc65cd";
const weatherEndpoint = "https://api.openweathermap.org/data/2.5/weather";
const defaultCity = "Kathmandu";
const requestTimeout = 10000;

const formElement = document.querySelector(".search-form");
const inputElement = document.querySelector(".city-input");
const searchButton = document.querySelector(".search-btn");
const locationButton = document.querySelector(".location-btn");
const cityElement = document.querySelector(".city");
const temperature = document.querySelector(".temp");
const windSpeed = document.querySelector(".wind-speed");
const humidity = document.querySelector(".humidity");
const visibility = document.querySelector(".visibility-distance");
const feelsLike = document.querySelector(".feels-like");
const pressure = document.querySelector(".pressure");
const descriptionIcon = document.querySelector(".description .material-icons");
const descriptionText = document.querySelector(".description-text");
const date = document.querySelector(".date");
const statusMessage = document.querySelector(".status-message");
const unitButtons = document.querySelectorAll(".unit-btn");
let currentUnit = localStorage.getItem("weatherUnit") || "metric";
let currentWeatherData = null;

const iconMap = {
    Thunderstorm: "thunderstorm",
    Drizzle: "grain",
    Rain: "rainy",
    Snow: "weather_snowy",
    Mist: "foggy",
    Smoke: "foggy",
    Haze: "foggy",
    Dust: "foggy",
    Fog: "foggy",
    Sand: "foggy",
    Ash: "foggy",
    Squall: "air",
    Tornado: "cyclone",
    Clear: "sunny",
    Clouds: "cloud",
};

function setStatus(message = "", isMuted = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("is-muted", isMuted);
}

function setLoading(isLoading) {
    searchButton.disabled = isLoading;
    locationButton.disabled = isLoading;
    inputElement.disabled = isLoading;
    if (isLoading) {
        setStatus("Fetching the latest weather...", true);
    }
}

function normalizeCityName(city) {
    return city.trim().replace(/\s+/g, " ");
}

function buildWeatherUrl(city) {
    const params = new URLSearchParams({
        q: city,
        units: currentUnit,
        appid: apiKey,
    });

    return `${weatherEndpoint}?${params.toString()}`;
}

function buildCoordsWeatherUrl(latitude, longitude) {
    const params = new URLSearchParams({
        lat: latitude,
        lon: longitude,
        units: currentUnit,
        appid: apiKey,
    });

    return `${weatherEndpoint}?${params.toString()}`;
}

async function fetchWeatherData(city) {
    const data = await requestWeather(buildWeatherUrl(city));

    return data;
}

async function fetchWeatherByCoords(latitude, longitude) {
    const data = await requestWeather(buildCoordsWeatherUrl(latitude, longitude));

    return data;
}

async function requestWeather(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), requestTimeout);

    try {
        const response = await fetch(url, { signal: controller.signal });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Weather data is unavailable right now.");
        }

        return data;
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("The weather service took too long to respond.");
        }

        throw error;
    } finally {
        clearTimeout(timeoutId);
    }
}

function formatDate(timestamp, timezoneOffset) {
    const localTime = new Date((timestamp + timezoneOffset) * 1000);

    return new Intl.DateTimeFormat("en", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
    }).format(localTime);
}

function formatVisibility(meters) {
    return `${(meters / 1000).toFixed(1)} km`;
}

function updateWeatherUI(data) {
    const weather = data.weather?.[0] || {};
    const tempUnit = currentUnit === "metric" ? "°C" : "°F";
    const windUnit = currentUnit === "metric" ? "km/h" : "mph";
    const windValue = currentUnit === "metric" ? data.wind.speed * 3.6 : data.wind.speed;

    currentWeatherData = data;
    cityElement.textContent = `${data.name}, ${data.sys.country}`;
    temperature.textContent = `${Math.round(data.main.temp)}${tempUnit}`;
    windSpeed.textContent = `${Math.round(windValue)} ${windUnit}`;
    humidity.textContent = `${data.main.humidity}%`;
    visibility.textContent = formatVisibility(data.visibility);
    feelsLike.textContent = `${Math.round(data.main.feels_like)}${tempUnit}`;
    pressure.textContent = `${data.main.pressure} hPa`;
    descriptionText.textContent = weather.description || "Weather";
    descriptionIcon.textContent = iconMap[weather.main] || "partly_cloudy_day";
    date.textContent = formatDate(data.dt, data.timezone);
}

function updateUnitControls() {
    unitButtons.forEach((button) => {
        const isActive = button.dataset.unit === currentUnit;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}

async function loadWeather(city) {
    const cleanCity = normalizeCityName(city);

    if (!cleanCity) {
        setStatus("Please enter a city name.");
        return;
    }

    if (cleanCity.length < 2) {
        setStatus("Please enter at least two letters for a city.");
        return;
    }

    try {
        setLoading(true);
        const data = await fetchWeatherData(cleanCity);
        updateWeatherUI(data);
        inputElement.value = cleanCity;
        localStorage.setItem("lastWeatherCity", cleanCity);
        setStatus("");
    } catch (error) {
        setStatus(`Could not load weather: ${error.message}`);
    } finally {
        setLoading(false);
    }
}

function loadCurrentLocationWeather() {
    if (!navigator.geolocation) {
        setStatus("Your browser does not support location lookup.");
        return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
            try {
                const data = await fetchWeatherByCoords(coords.latitude, coords.longitude);
                updateWeatherUI(data);
                inputElement.value = data.name;
                localStorage.setItem("lastWeatherCity", data.name);
                setStatus("");
            } catch (error) {
                setStatus(`Could not load your location weather: ${error.message}`);
            } finally {
                setLoading(false);
            }
        },
        () => {
            setLoading(false);
            setStatus("Location permission was denied or unavailable.");
        },
        { timeout: 10000 }
    );
}

formElement.addEventListener("submit", (event) => {
    event.preventDefault();
    loadWeather(inputElement.value);
});

locationButton.addEventListener("click", loadCurrentLocationWeather);

unitButtons.forEach((button) => {
    button.addEventListener("click", () => {
        currentUnit = button.dataset.unit;
        localStorage.setItem("weatherUnit", currentUnit);
        updateUnitControls();

        if (currentWeatherData) {
            loadWeather(currentWeatherData.name);
        }
    });
});

updateUnitControls();
loadWeather(localStorage.getItem("lastWeatherCity") || defaultCity);
