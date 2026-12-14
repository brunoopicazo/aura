
/* =========================================
   AURA | WEATHER SYNC
   Integración de API RESTful Open-Meteo
========================================= */

const WeatherAPI = (() => {

    const FORECAST_URL =
        "https://api.open-meteo.com/v1/forecast";

    const GEOCODING_URL =
        "https://geocoding-api.open-meteo.com/v1/search";

    const DEFAULT_LOCATION = {
        name: "Ciudad de México",
        country: "México",
        latitude: 19.4326,
        longitude: -99.1332
    };

    // Solicitudes HTTP GET y respuesta JSON

    async function request(url) {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                `Error de conexión: ${response.status}`
            );
        }

        return await response.json();
    }

    // Buscar una ciudad y obtener sus coordenadas

    async function searchCity(city) {

        const name = city.trim();

        if (!name) {
            throw new Error("Escribe el nombre de una ciudad.");
        }

        if (/^(ciudad de méxico|cdmx|mexico city)$/i.test(name)) {
            return DEFAULT_LOCATION;
        }

        const params = new URLSearchParams({
            name: name,
            count: "5",
            language: "es",
            format: "json"
        });

        const data = await request(
            `${GEOCODING_URL}?${params}`
        );

        if (!data.results || !data.results.length) {
            throw new Error("No encontramos esa ciudad.");
        }

        const result = data.results[0];

        return {
            name: result.name,
            country: result.country,
            latitude: result.latitude,
            longitude: result.longitude
        };
    }

    // Interpretar códigos meteorológicos WMO

    function getCondition(code) {

        if (code === 0) {
            return {
                description: "Cielo despejado",
                icon: "bi-sun"
            };
        }

        if (code === 1 || code === 2) {
            return {
                description: "Parcialmente nublado",
                icon: "bi-cloud-sun"
            };
        }

        if (code === 3) {
            return {
                description: "Nublado",
                icon: "bi-clouds"
            };
        }

        if (code === 45 || code === 48) {
            return {
                description: "Niebla",
                icon: "bi-cloud-fog"
            };
        }

        if ([51, 53, 55, 56, 57].includes(code)) {
            return {
                description: "Llovizna",
                icon: "bi-cloud-drizzle"
            };
        }

        if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
            return {
                description: "Lluvia",
                icon: "bi-cloud-rain"
            };
        }

        if ([71, 73, 75, 77, 85, 86].includes(code)) {
            return {
                description: "Nieve",
                icon: "bi-cloud-snow"
            };
        }

        if ([95, 96, 99].includes(code)) {
            return {
                description: "Tormenta eléctrica",
                icon: "bi-cloud-lightning-rain"
            };
        }

        return {
            description: "Condición no disponible",
            icon: "bi-cloud"
        };
    }

    // Consultar datos meteorológicos actuales

    async function getWeather(location = DEFAULT_LOCATION) {

        const params = new URLSearchParams({

            latitude: location.latitude,
            longitude: location.longitude,

            current: [
                "temperature_2m",
                "apparent_temperature",
                "precipitation",
                "weather_code",
                "wind_speed_10m"
            ].join(","),

            hourly: "precipitation_probability",

            temperature_unit: "celsius",
            wind_speed_unit: "kmh",
            timezone: "auto",
            forecast_days: "2"

        });

        const data = await request(
            `${FORECAST_URL}?${params}`
        );

        const current = data.current;

        if (!current) {
            throw new Error("Datos meteorológicos no disponibles.");
        }

        // Probabilidad de lluvia de la hora actual

        const currentHour =
            current.time.slice(0, 13) + ":00";

        const hourIndex =
            data.hourly?.time?.indexOf(currentHour) ?? -1;

        const rainProbability = hourIndex >= 0
            ? data.hourly.precipitation_probability[hourIndex]
            : null;

        const condition = getCondition(
            current.weather_code
        );

        return {
            city: location.name,
            country: location.country,
            latitude: location.latitude,
            longitude: location.longitude,

            temperature: current.temperature_2m,
            feelsLike: current.apparent_temperature,
            precipitation: current.precipitation,
            rainProbability: rainProbability,
            wind: current.wind_speed_10m,

            weatherCode: current.weather_code,
            description: condition.description,
            icon: condition.icon,

            updatedAt: current.time,
            timezone: data.timezone
        };
    }

    // Mostrar información en la interfaz HTML

    function renderWeather(weather) {

        const setText = (id, value) => {

            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        };

        setText(
            "temperature",
            `${Math.round(weather.temperature)}°`
        );

        setText("weather-city", weather.city);

        setText(
            "weather-description",
            weather.description
        );

        setText(
            "feels-like",
            `${Math.round(weather.feelsLike)}°C`
        );

        setText(
            "rain",
            weather.rainProbability === null
                ? "N/D"
                : `${weather.rainProbability}%`
        );

        setText(
            "wind",
            `${Math.round(weather.wind)} km/h`
        );

        const icon =
            document.getElementById("weather-icon");

        if (icon) {
            icon.className = `bi ${weather.icon}`;
        }

        setText(
            "weather-status",
            `Open-Meteo · ${weather.updatedAt.replace("T", " ")} · Hora local`
        );
    }

    // Cargar clima y gestionar posibles errores

    async function loadWeather(city) {

        const status =
            document.getElementById("weather-status");

        const form =
            document.getElementById("weather-form");

        const button =
            form?.querySelector("button");

        if (status) {
            status.textContent = "Consultando Open-Meteo...";
        }

        if (button) {
            button.disabled = true;
        }

        try {

            let location = DEFAULT_LOCATION;

            if (city) {

                location = await searchCity(city);

            } else {

                const saved =
                    localStorage.getItem("aura-location");

                if (saved) {
                    location = JSON.parse(saved);
                }
            }

            const weather = await getWeather(location);

            localStorage.setItem(
                "aura-location",
                JSON.stringify(location)
            );

            window.auraWeather = weather;

            renderWeather(weather);

            // Notificar al motor de recomendaciones

            document.dispatchEvent(
                new CustomEvent("aura:weather-updated", {
                    detail: weather
                })
            );

            console.log(
                "AURA | Open-Meteo conectado:",
                weather
            );

            return weather;

        } catch (error) {

            console.error("AURA Weather Error:", error);

            if (status) {
                status.textContent =
                    error.message +
                    " No se pudo actualizar el clima.";
            }

            return null;

        } finally {

            if (button) {
                button.disabled = false;
            }
        }
    }

    // Inicialización de Weather Sync

    document.addEventListener("DOMContentLoaded", () => {

        const form =
            document.getElementById("weather-form");

        if (form) {

            form.addEventListener("submit", async (event) => {

                event.preventDefault();

                const input =
                    document.getElementById("city-input");

                const weather =
                    await loadWeather(input.value);

                if (weather) {
                    input.value = "";
                }
            });
        }

        if (document.getElementById("temperature")) {
            loadWeather();
        }
    });

    return {
        searchCity,
        getWeather,
        getCondition,
        renderWeather,
        loadWeather,
        DEFAULT_LOCATION
    };

})();
