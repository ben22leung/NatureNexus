const express = require('express');
const axios = require('axios');
const router = express.Router();

let env = {};
try {
  env = require('../../env.json');
} catch (e) {
  console.log("rentalCar: No env.json found, using environment variables");
}

// Priceline API Configuration
const PRICELINE_API_KEY = process.env.NEW_CAR_RENTAL_API_KEY || env.new_car_rental_api_key;
const PRICELINE_API_HOST = process.env.NEW_CAR_RENTAL_API_HOST || env.new_car_rental_api_host;
const PRICELINE_BASE_URL = `https://${PRICELINE_API_HOST}`;

// Test endpoint
router.get('/test', async (_req, res) => {
  return res.json({ 
    success: true,
    message: 'Car rental API configured',
    apiHost: PRICELINE_API_HOST ? 'Set' : 'Not set',
    apiKey: PRICELINE_API_KEY ? 'Set' : 'Not set'
  });
});

// Search for rental locations by query (city name)
router.get('/locations', async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    console.log('=== LOCATION SEARCH ===');
    console.log('Query:', query);

    // The Priceline API requires specific parameters
    const response = await axios.get(`${PRICELINE_BASE_URL}/v1/cars-rentals/locations`, {
      headers: {
        'x-rapidapi-key': PRICELINE_API_KEY,
        'x-rapidapi-host': PRICELINE_API_HOST
      },
      params: {
        name: query,
        search_type: 'ALL' // Search all location types (airports, cities, etc.)
      }
    });

    console.log('Location API Response Status:', response.status);
    console.log('Location API Response:', JSON.stringify(response.data, null, 2).slice(0, 500));
    
    // Extract locations from response - handle different response structures
    let locations = [];
    if (Array.isArray(response.data)) {
      locations = response.data;
    } else if (response.data?.locations) {
      locations = response.data.locations;
    } else if (response.data?.data) {
      locations = response.data.data;
    } else if (response.data?.results) {
      locations = response.data.results;
    }
    
    console.log(`Found ${locations.length} locations`);
    console.log('=======================');

    return res.json({
      data: locations,
      meta: {
        query: query,
        count: locations.length
      }
    });

  } catch (err) {
    console.error('Location search error:', err.response?.data || err.message);
    
    // If the API fails, return some fallback airport locations based on the query
    console.log('Falling back to generated locations...');
    const fallbackLocations = generateFallbackLocations(query);
    
    return res.json({
      data: fallbackLocations,
      meta: {
        query: query,
        count: fallbackLocations.length,
        source: 'fallback'
      }
    });
  }
});

// Generate fallback locations when API fails
function generateFallbackLocations(query) {
  // Common airport codes by city/state
  const airportData = {
    // Major cities
    'new york': [{ id: 'JFK', name: 'John F. Kennedy International Airport (JFK)', city: 'New York', type: 'airport' }, { id: 'LGA', name: 'LaGuardia Airport (LGA)', city: 'New York', type: 'airport' }],
    'los angeles': [{ id: 'LAX', name: 'Los Angeles International Airport (LAX)', city: 'Los Angeles', type: 'airport' }],
    'chicago': [{ id: 'ORD', name: "O'Hare International Airport (ORD)", city: 'Chicago', type: 'airport' }, { id: 'MDW', name: 'Midway International Airport (MDW)', city: 'Chicago', type: 'airport' }],
    'miami': [{ id: 'MIA', name: 'Miami International Airport (MIA)', city: 'Miami', type: 'airport' }],
    'las vegas': [{ id: 'LAS', name: 'Harry Reid International Airport (LAS)', city: 'Las Vegas', type: 'airport' }],
    'denver': [{ id: 'DEN', name: 'Denver International Airport (DEN)', city: 'Denver', type: 'airport' }],
    'seattle': [{ id: 'SEA', name: 'Seattle-Tacoma International Airport (SEA)', city: 'Seattle', type: 'airport' }],
    'san francisco': [{ id: 'SFO', name: 'San Francisco International Airport (SFO)', city: 'San Francisco', type: 'airport' }],
    'phoenix': [{ id: 'PHX', name: 'Phoenix Sky Harbor International Airport (PHX)', city: 'Phoenix', type: 'airport' }],
    'atlanta': [{ id: 'ATL', name: 'Hartsfield-Jackson Atlanta International Airport (ATL)', city: 'Atlanta', type: 'airport' }],
    'boston': [{ id: 'BOS', name: 'Boston Logan International Airport (BOS)', city: 'Boston', type: 'airport' }],
    'dallas': [{ id: 'DFW', name: 'Dallas/Fort Worth International Airport (DFW)', city: 'Dallas', type: 'airport' }],
    'houston': [{ id: 'IAH', name: 'George Bush Intercontinental Airport (IAH)', city: 'Houston', type: 'airport' }],
    'orlando': [{ id: 'MCO', name: 'Orlando International Airport (MCO)', city: 'Orlando', type: 'airport' }],
    'salt lake': [{ id: 'SLC', name: 'Salt Lake City International Airport (SLC)', city: 'Salt Lake City', type: 'airport' }],
    'portland': [{ id: 'PDX', name: 'Portland International Airport (PDX)', city: 'Portland', type: 'airport' }],
    'anchorage': [{ id: 'ANC', name: 'Ted Stevens Anchorage International Airport (ANC)', city: 'Anchorage', type: 'airport' }],
    'honolulu': [{ id: 'HNL', name: 'Daniel K. Inouye International Airport (HNL)', city: 'Honolulu', type: 'airport' }],
    // State abbreviations
    'ca': [{ id: 'LAX', name: 'Los Angeles International Airport (LAX)', city: 'Los Angeles', type: 'airport' }, { id: 'SFO', name: 'San Francisco International Airport (SFO)', city: 'San Francisco', type: 'airport' }],
    'ny': [{ id: 'JFK', name: 'John F. Kennedy International Airport (JFK)', city: 'New York', type: 'airport' }],
    'fl': [{ id: 'MIA', name: 'Miami International Airport (MIA)', city: 'Miami', type: 'airport' }, { id: 'MCO', name: 'Orlando International Airport (MCO)', city: 'Orlando', type: 'airport' }],
    'tx': [{ id: 'DFW', name: 'Dallas/Fort Worth International Airport (DFW)', city: 'Dallas', type: 'airport' }, { id: 'IAH', name: 'George Bush Intercontinental Airport (IAH)', city: 'Houston', type: 'airport' }],
    'az': [{ id: 'PHX', name: 'Phoenix Sky Harbor International Airport (PHX)', city: 'Phoenix', type: 'airport' }],
    'nv': [{ id: 'LAS', name: 'Harry Reid International Airport (LAS)', city: 'Las Vegas', type: 'airport' }],
    'co': [{ id: 'DEN', name: 'Denver International Airport (DEN)', city: 'Denver', type: 'airport' }],
    'wa': [{ id: 'SEA', name: 'Seattle-Tacoma International Airport (SEA)', city: 'Seattle', type: 'airport' }],
    'ut': [{ id: 'SLC', name: 'Salt Lake City International Airport (SLC)', city: 'Salt Lake City', type: 'airport' }],
    'ak': [{ id: 'ANC', name: 'Ted Stevens Anchorage International Airport (ANC)', city: 'Anchorage', type: 'airport' }],
    'hi': [{ id: 'HNL', name: 'Daniel K. Inouye International Airport (HNL)', city: 'Honolulu', type: 'airport' }],
    'al': [{ id: 'BHM', name: 'Birmingham-Shuttlesworth International Airport (BHM)', city: 'Birmingham', type: 'airport' }],
    'ga': [{ id: 'ATL', name: 'Hartsfield-Jackson Atlanta International Airport (ATL)', city: 'Atlanta', type: 'airport' }],
    'wy': [{ id: 'JAC', name: 'Jackson Hole Airport (JAC)', city: 'Jackson', type: 'airport' }],
    'mt': [{ id: 'BZN', name: 'Bozeman Yellowstone International Airport (BZN)', city: 'Bozeman', type: 'airport' }],
  };

  const queryLower = query.toLowerCase();
  
  // Try exact match first
  if (airportData[queryLower]) {
    return airportData[queryLower];
  }
  
  // Try partial match
  for (const [key, value] of Object.entries(airportData)) {
    if (queryLower.includes(key) || key.includes(queryLower)) {
      return value;
    }
  }
  
  // Default: create a generic location entry
  return [{
    id: `city_${query.replace(/\s+/g, '_').toLowerCase()}`,
    name: `${query} - City Center`,
    city: query,
    type: 'city'
  }];
}

// Search for available car rentals
router.get('/search', async (req, res) => {
  try {
    const { 
      location_pickup, 
      location_return, 
      date_time_pickup, 
      date_time_return 
    } = req.query;

    console.log('=== CAR RENTAL SEARCH ===');
    console.log('Pickup Location ID:', location_pickup);
    console.log('Return Location ID:', location_return);
    console.log('Pickup DateTime:', date_time_pickup);
    console.log('Return DateTime:', date_time_return);

    if (!location_pickup || !date_time_pickup || !date_time_return) {
      return res.status(400).json({ 
        error: 'Missing required parameters: location_pickup, date_time_pickup, date_time_return' 
      });
    }

    // Try the real API first
    try {
      const response = await axios.get(`${PRICELINE_BASE_URL}/v1/cars-rentals/search`, {
        headers: {
          'x-rapidapi-key': PRICELINE_API_KEY,
          'x-rapidapi-host': PRICELINE_API_HOST
        },
        params: {
          location_pickup: location_pickup,
          location_return: location_return || location_pickup,
          date_time_pickup: date_time_pickup,
          date_time_return: date_time_return
        }
      });

      console.log('Car Search API Response Status:', response.status);

      // Parse the response data
      const responseData = response.data;
      let cars = [];

      // Handle different response structures
      if (responseData && responseData.cars) {
        cars = responseData.cars;
      } else if (responseData && Array.isArray(responseData)) {
        cars = responseData;
      } else if (responseData && responseData.data) {
        cars = responseData.data;
      }

      if (cars.length > 0) {
        // Transform data to consistent format
        const transformedCars = cars.map((car, index) => ({
          id: car.id || car.offerId || `car_${index}`,
          provider: car.partner?.name || car.vendor?.name || car.provider || 'Unknown',
          vehicleClass: car.vehicle?.category || car.vehicleClass || car.category || 'Standard',
          model: car.vehicle?.name || car.vehicle?.model || car.model || 'Vehicle',
          priceTotal: parseFloat(car.price?.total || car.totalPrice || car.priceTotal || 0),
          currency: car.price?.currency || car.currency || 'USD',
          pickupLocation: car.pickupLocation?.name || car.pickupLocation || 'Pickup Location',
          dropoffLocation: car.dropoffLocation?.name || car.dropoffLocation || 'Return Location',
          freeCancellation: car.freeCancellation || car.cancellation?.free || false,
          imageUrl: car.vehicle?.image || car.imageUrl || car.image || null,
          features: {
            transmission: car.vehicle?.transmission || car.transmission || 'Automatic',
            seats: car.vehicle?.seats || car.seats || 5,
            doors: car.vehicle?.doors || car.doors || 4,
            airConditioning: car.vehicle?.airConditioning !== false,
            bags: car.vehicle?.bags || car.bags || 2
          }
        }));

        console.log(`Found ${transformedCars.length} car rentals from API`);
        console.log('=========================');

        return res.json({
          data: transformedCars,
          meta: {
            count: transformedCars.length,
            source: 'priceline_api',
            location_pickup,
            location_return: location_return || location_pickup,
            date_time_pickup,
            date_time_return
          }
        });
      }
    } catch (apiErr) {
      console.log('API call failed, using generated data:', apiErr.message);
    }

    // Fallback: Generate realistic rental data
    console.log('Generating fallback car rental data...');
    const pickupDate = date_time_pickup.split(' ')[0];
    const returnDate = date_time_return.split(' ')[0];
    const generatedCars = generateRealisticRentals(location_pickup, pickupDate, returnDate);

    console.log(`Generated ${generatedCars.length} car rentals`);
    console.log('=========================');

    return res.json({
      data: generatedCars,
      meta: {
        count: generatedCars.length,
        source: 'generated',
        location_pickup,
        location_return: location_return || location_pickup,
        date_time_pickup,
        date_time_return
      }
    });

  } catch (err) {
    console.error('Car search error:', err.message);
    res.status(500).json({
      error: 'Failed to search car rentals',
      message: err.message
    });
  }
});

// Generate realistic rental car data
function generateRealisticRentals(locationName, pickupDate, dropoffDate) {
  const providers = [
    { name: 'Enterprise', multiplier: 1.0 },
    { name: 'Hertz', multiplier: 1.15 },
    { name: 'Budget', multiplier: 0.85 },
    { name: 'Avis', multiplier: 1.1 },
    { name: 'National', multiplier: 1.05 },
    { name: 'Alamo', multiplier: 0.9 }
  ];

  const vehicles = [
    { class: 'Economy', models: ['Toyota Yaris', 'Nissan Versa', 'Kia Rio'], baseDailyRate: 45 },
    { class: 'Compact', models: ['Toyota Corolla', 'Honda Civic', 'Mazda 3'], baseDailyRate: 52 },
    { class: 'Midsize', models: ['Toyota Camry', 'Honda Accord', 'Nissan Altima'], baseDailyRate: 62 },
    { class: 'Standard SUV', models: ['Toyota RAV4', 'Honda CR-V', 'Ford Escape'], baseDailyRate: 75 },
    { class: 'Full-size', models: ['Chevrolet Impala', 'Toyota Avalon', 'Nissan Maxima'], baseDailyRate: 68 },
    { class: 'Premium SUV', models: ['Jeep Grand Cherokee', 'Ford Explorer', 'Toyota Highlander'], baseDailyRate: 95 },
    { class: 'Luxury', models: ['BMW 3 Series', 'Mercedes C-Class', 'Audi A4'], baseDailyRate: 120 },
    { class: 'Minivan', models: ['Chrysler Pacifica', 'Honda Odyssey', 'Toyota Sienna'], baseDailyRate: 85 }
  ];

  const pickup = new Date(pickupDate);
  const dropoff = new Date(dropoffDate);
  const days = Math.max(1, Math.ceil((dropoff - pickup) / (1000 * 60 * 60 * 24)));

  const rentals = [];
  let rentalId = 1000;

  providers.forEach((provider, providerIdx) => {
    const numVehicles = 2 + (providerIdx % 2);
    const startIdx = providerIdx % vehicles.length;
    
    for (let i = 0; i < numVehicles; i++) {
      const vehicleIdx = (startIdx + i) % vehicles.length;
      const vehicle = vehicles[vehicleIdx];
      const model = vehicle.models[Math.floor(Math.random() * vehicle.models.length)];
      
      const dailyRate = vehicle.baseDailyRate * provider.multiplier * (0.95 + Math.random() * 0.1);
      const totalPrice = (dailyRate * days).toFixed(2);
      const freeCancellation = Math.random() > 0.3;
      
      rentals.push({
        id: `rental_${rentalId++}_${provider.name.toLowerCase()}`,
        provider: provider.name,
        vehicleClass: vehicle.class,
        model: `${model} or similar`,
        priceTotal: parseFloat(totalPrice),
        currency: 'USD',
        pickupLocation: locationName,
        dropoffLocation: locationName,
        freeCancellation: freeCancellation,
        imageUrl: null,
        features: {
          transmission: 'Automatic',
          seats: vehicle.class === 'Minivan' ? 7 : 5,
          doors: 4,
          airConditioning: true,
          bags: vehicle.class.includes('SUV') ? 4 : 2
        }
      });
    }
  });

  return rentals.sort((a, b) => a.priceTotal - b.priceTotal);
}

// Keep the old endpoint for backwards compatibility (fallback to mock data)
router.get('/', async (req, res) => {
  try {
    const { lat, lon, pickupDate, pickupTime, dropoffDate, dropoffTime, stateCode } = req.query;

    // If we have location IDs, redirect to the new search endpoint
    if (req.query.location_pickup) {
      return res.redirect(`/api/rentals/search?${new URLSearchParams(req.query).toString()}`);
    }

    console.log('=== LEGACY CAR RENTAL REQUEST (Mock Data) ===');
    console.log('This endpoint returns mock data. Use /api/rentals/search with location IDs for real data.');

    // Return empty with instruction to use new endpoint
    return res.json({
      data: [],
      meta: {
        message: 'Please use /api/rentals/locations to find location IDs, then /api/rentals/search for car results',
        legacy: true
      }
    });

  } catch (err) {
    console.error('Car rental error:', err.message);
    res.status(500).json({
      error: 'Failed to fetch car rentals',
      message: err.message
    });
  }
});

module.exports = router;
