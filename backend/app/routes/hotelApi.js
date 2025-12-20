const express = require('express');
const axios = require('axios');
const router = express.Router();

// Load env.json for local development
let env = {};
try {
  env = require('../../env.json');
} catch (e) {
  console.log("hotelApi: No env.json found, using environment variables");
}

const HOTEL_API_KEY = process.env.HOTEL_API_KEY || env.hotel?.api_key;
const LOCATION_API_URL = process.env.LOCATION_API_URL || env.location?.api_url || 'https://priceline-com-provider.p.rapidapi.com/v1/hotels/locations'; 
const HOTEL_API_URL = process.env.HOTEL_API_URL || env.hotel?.api_url || 'https://priceline-com-provider.p.rapidapi.com/v1/hotels/search';    
const RAPIDAPI_HOST = 'priceline-com-provider.p.rapidapi.com';

function rapidHeaders() {
  return {
    'X-RapidAPI-Key': HOTEL_API_KEY,
    'X-RapidAPI-Host': RAPIDAPI_HOST
  };
}

router.get('/search-by-park', async (req, res) => {
  const { city, check_in, check_out, rooms_number } = req.query;

  if (!city || !check_in || !check_out) {
    return res.status(400).json({ error: 'city, check_in, and check_out are required' });
  }

  try {
    console.log(`Fetching location ID for city: ${city}`);
    const locationParams = { name: city, search_type: 'ALL' };
    
    const locationResponse = await axios.get(LOCATION_API_URL, {
      params: locationParams,
      headers: rapidHeaders()
    });

    const locationData = locationResponse.data;
    if (!Array.isArray(locationData) || locationData.length === 0) {
      return res.status(404).json({ error: `No location ID found for city: ${city}` });
    }
    
    const city_id = locationData[0].id; 
    
    if (!city_id) {
       return res.status(404).json({ error: 'Could not determine a city ID for this park.' });
    }
    
    console.log(`Got location_id: ${city_id}`);

    console.log(`Searching hotels for location_id: ${city_id}`);
  
    const searchParams = {
      location_id: city_id, 
      date_checkin: check_in,
      date_checkout: check_out,
      rooms_number: Number(rooms_number) || 1,
      sort_order: 'HDR'
    };

    console.log('Sending hotel search request with params:', {
      location_id: city_id,
      date_checkin: check_in,
      date_checkout: check_out,
      rooms_number: Number(rooms_number) || 1,
      sort_order: 'HDR'
    });
    
    const hotelResponse = await axios.get(HOTEL_API_URL, {
      params: searchParams,
      headers: rapidHeaders()
    });
    
    const hotels = hotelResponse.data?.hotels || [];
    res.json({ data: hotels });

  } catch (err) {
    if (err.response) {
      console.error('Hotel route API error:', err.response.data);
    } else {
      console.error('Hotel route error:', err.message);
    }
    res.status(500).json({ error: 'Failed to fetch hotel data' });
  }
});

module.exports = router;