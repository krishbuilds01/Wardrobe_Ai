const axios = require("axios");

// Open-Meteo: free, no API key needed.
const CONDITIONS = {
  0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast",
  45: "fog", 48: "fog", 51: "light drizzle", 53: "drizzle", 55: "drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow",
  73: "snow", 75: "heavy snow", 80: "rain showers", 81: "rain showers",
  82: "heavy rain showers", 95: "thunderstorm",
};

async function getWeather(city = "Bangalore") {
  const geo = await axios.get("https://geocoding-api.open-meteo.com/v1/search", {
    params: { name: city, count: 1 },
    timeout: 5000,
  });
  const place = geo.data?.results?.[0];
  if (!place) throw new Error(`City not found: ${city}`);

  const { data } = await axios.get("https://api.open-meteo.com/v1/forecast", {
    params: {
      latitude: place.latitude,
      longitude: place.longitude,
      current: "temperature_2m,weather_code",
    },
    timeout: 5000,
  });
  const description = CONDITIONS[data.current.weather_code] || "current conditions";
  return {
    city: place.name,
    temp: Math.round(data.current.temperature_2m),
    condition: description,
    description,
  };
}

module.exports = { getWeather };
