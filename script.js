const apiKey = "8fbbc72b90998a693fe7240795cc65cd";
const weatherEndpoint = "https://api.openweathermap.org/data/2.5/weather";
const defaultCity = "Kathmandu";

const formElement = document.querySelector(".search-form");
const inputElement = document.querySelector(".city-input");
const searchButton = document.querySelector(".search-btn");
const cityElement = document.querySelector(".city");
const temperature = document.querySelector(".temp");
const windSpeed = document.querySelector(".wind-speed");
const humidity = document.querySelector(".humidity");
const visibility = document.querySelector(".visibility-distance");
const feelsLike = document.querySelector(".feels-like");
const descriptionIcon = document.querySelector(".description .material-icons");
const descriptionText = document.querySelector(".description-text");
const date = document.querySelector(".date");
const statusMessage = document.querySelector(".status-message");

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
    inputElement.disabled = isLoading;
    if (isLoading) {
        setStatus("Fetching the latest weather...", true);
    }
}

function buildWeatherUrl(city) {
    const params = new URLSearchParams({
        q: city,
        units: "metric",
        appid: apiKey,
    });

    return `${weatherEndpoint}?${params.toString()}`;
}

async function fetchWeatherData(city) {
    const response = await fetch(buildWeatherUrl(city));
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Weather data is unavailable right now.");
    }

    return data;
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

    cityElement.textContent = `${data.name}, ${data.sys.country}`;
    temperature.textContent = `${Math.round(data.main.temp)}°C`;
    windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
    humidity.textContent = `${data.main.humidity}%`;
    visibility.textContent = formatVisibility(data.visibility);
    feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
    descriptionText.textContent = weather.description || "Weather";
    descriptionIcon.textContent = iconMap[weather.main] || "partly_cloudy_day";
    date.textContent = formatDate(data.dt, data.timezone);
}

async function loadWeather(city) {
    const cleanCity = city.trim();

    if (!cleanCity) {
        setStatus("Please enter a city name.");
        return;
    }

    try {
        setLoading(true);
        const data = await fetchWeatherData(cleanCity);
        updateWeatherUI(data);
        localStorage.setItem("lastWeatherCity", cleanCity);
        setStatus("");
    } catch (error) {
        setStatus(`Could not load weather: ${error.message}`);
    } finally {
        setLoading(false);
    }
}

formElement.addEventListener("submit", (event) => {
    event.preventDefault();
    loadWeather(inputElement.value);
});

loadWeather(localStorage.getItem("lastWeatherCity") || defaultCity);
