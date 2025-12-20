let axios = require("axios");
let express = require("express");
const router = express.Router();

// Load env.json for local development
let env = {};
try {
  env = require("../../env.json");
} catch (e) {
  console.log("weatherAPI: No env.json found, using environment variables");
}

const weatherApiKey = process.env.WEATHER_API_KEY || env.weather_api_key;
const weatherForecastUrl = process.env.WEATHER_FORECAST_URL || env.weather_forecast_url || "https://api.openweathermap.org/data/2.5/forecast";

// Route to get 5-day weather forecast (3-hour intervals) by latitude and longitude
// FREE tier OpenWeather API - returns forecast every 3 hours for 5 days (40 timestamps)
router.get('/forecast', async (req, res) => {
  const { lat, lon, units = 'metric', cnt } = req.query;
  
  // Validate required parameters
  if (!lat || !lon) {
    return res.status(400).json({ 
      error: 'Latitude (lat) and Longitude (lon) are required parameters' 
    });
  }

  // Build the API URL
  let url = `${weatherForecastUrl}?lat=${lat}&lon=${lon}&appid=${weatherApiKey}&units=${units}`;
  
  // Add optional count parameter if provided (limit number of 3-hour intervals returned)
  if (cnt) {
    url += `&cnt=${cnt}`;
  }

  console.log("Backend fetching from:", url.replace(weatherApiKey, 'API_KEY_HIDDEN'));

  try {
    const response = await axios.get(url);
    res.json(response.data);
  } catch (error) {
    console.error("Error fetching from OpenWeather API:", error.message);
    const status = error.response?.status || 500;
    const message = error.response?.data?.message || 'Failed to fetch weather forecast data';
    res.status(status).json({ error: message });
  }
});

module.exports = router;  