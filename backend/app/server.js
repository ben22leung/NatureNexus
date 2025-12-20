process.env.USE_MOCK_RENTALS = 'false';

let axios = require("axios");
let express = require("express");
let app = express();
const pg = require("pg");
const bcrypt = require("bcryptjs");

// Load env.json for local development, use environment variables in production
let env = {};
try {
  env = require("../env.json");
} catch (e) {
  console.log("No env.json found, using environment variables");
}

// Configuration with environment variable fallbacks
const NPS_API_KEY = process.env.NPS_API_KEY || env.api_nps_key;
const NPS_BASE_URL = process.env.NPS_BASE_URL || env.api_nps_url || "https://developer.nps.gov/api/v1";
const port = process.env.PORT || 3000;
const hostname = "0.0.0.0";
const cors = require("cors");

app.use(cors()); 
app.use(express.json()); 
app.use(express.static("public"));

// Detect serverless environment (Vercel)
const isServerless = process.env.VERCEL === '1';

// Database configuration - use DATABASE_URL for production, env.json for local
const dbConfig = process.env.DATABASE_URL 
  ? { 
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    }
  : env.database;

// For local dev: use persistent pool
// For serverless: we'll create fresh clients per request
let pool = null;
if (!isServerless) {
  pool = new pg.Pool(dbConfig);
  pool.connect().then(function () {
    console.log(`Connected to database`);
  }).catch(err => {
    console.error("Database connection error:", err.message);
  });
}

// Helper function: get a database query function
// In serverless: creates a new client, runs query, closes connection
// In local: uses the persistent pool
async function dbQuery(text, params) {
  if (isServerless) {
    const client = new pg.Client(dbConfig);
    try {
      await client.connect();
      const result = await client.query(text, params);
      return result;
    } finally {
      await client.end();
    }
  } else {
    return pool.query(text, params);
  }
}



const hotelApiRoutes = require('./routes/hotelApi');
app.use('/api/hotels', hotelApiRoutes);

const rentalCarRoutes = require('./routes/rentalCar');
app.use('/api/rentals', rentalCarRoutes);

const weatherAPIRoutes = require('./routes/weatherAPI');
app.use('/api/weather', weatherAPIRoutes);


app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'NatureNexus API is running' });
});

app.get('/api/parks', async (req, res) => {
  const { stateCode, parkCode } = req.query;
  let url;
  if (parkCode) {
    url = `${NPS_BASE_URL}/parks?parkCode=${parkCode}&api_key=${NPS_API_KEY}`;
  } else if (stateCode) {
    url = `${NPS_BASE_URL}/parks?stateCode=${stateCode}&api_key=${NPS_API_KEY}`;
  } else {
    return res.status(400).json({ error: 'stateCode or parkCode is required' });
  }

  console.log("Backend fetching from:", url);
  try {
    const response = await axios.get(url);
    let data = response.data;
    //add coordinates for the map 
    if (data && data.data) {
      data.data = data.data.map(p => ({
        ...p,
        latitude: parseFloat(p.latitude),
        longitude: parseFloat(p.longitude)
      }));
      //filter to parks that contain selected state code
      if (stateCode){
        data.data = data.data.filter(p =>
          p.states && p.states.split(',').includes(stateCode)
        );
      }
     // filter out anything that is not a park
      data.data = data.data.filter(p => {
        const name = (p.fullName || "").toLowerCase();
        const designation = (p.designation || "").toLowerCase();

        const isPark =
          designation.includes("park") ||
          name.includes("park");

        return isPark;
      });      
    }
    res.json(data);
  } catch (error) {
    console.error("Error fetching from NPS API:", error.message);
    res.status(500).json({ error: 'Failed to fetch data from NPS API' });
  }
});

app.get('/api/alerts', async (req, res) => {
  const { parkCode, limit = 5 } = req.query;
  if (!parkCode) return res.status(400).json({ error: 'parkCode is required' });

  const url = `${NPS_BASE_URL}/alerts?parkCode=${parkCode}&limit=${limit}&api_key=${NPS_API_KEY}`;
  console.log("Backend fetching from:", url);
  try {
    const response = await axios.get(url);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch data' });
  }
});

app.get('/api/news', async (req, res) => {
  const { parkCode, limit = 3 } = req.query;
  if (!parkCode) return res.status(400).json({ error: 'parkCode is required' });

  const url = `${NPS_BASE_URL}/newsreleases?parkCode=${parkCode}&limit=${limit}&api_key=${NPS_API_KEY}`;
  console.log("Backend fetching from:", url);
  try {
  const response = await axios.get(url);
  res.json(response.data);
} catch (error) {
  console.error("Error fetching from NPS API:", error.message);
  res.status(500).json({ error: 'Failed to fetch data' });
}
});

app.get('/api/thingstodo', async (req, res) => {
  const { parkCode, limit = 6 } = req.query;
  if (!parkCode) return res.status(400).json({ error: 'parkCode is required' });

  const url = `${NPS_BASE_URL}/thingstodo?parkCode=${parkCode}&limit=${limit}&api_key=${NPS_API_KEY}`;
  console.log("Backend fetching from:", url);
  try {
    const response = await axios.get(url);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch data' });
  }
});


app.get("/signin", async (req, res) => {
  const username = req.query.username;
  const password = req.query.password;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const result = await dbQuery(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ error: "User does not exist." });
    }
    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ error: "Incorrect username or password." });
    }
    res.status(200).json({ message: "Login successful.", username });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});


app.post("/signup", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const result = await dbQuery("SELECT * FROM users WHERE username = $1", [username]);
    if (result.rows.length > 0) {
      return res.status(400).json({ error: "User already exists." });
    }
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    await dbQuery(
      "INSERT INTO users (username, password) VALUES ($1, $2)",
      [username, hashedPassword]
    );
    res.status(200).json({ message: "User created successfully.", username });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/logout", (req, res) => {
  // Logout is now handled on the frontend via localStorage
  // This endpoint exists for any cleanup if needed in the future
  res.status(200).json({ message: "User signed out." });
});


//SAVING TO ITINERARY
app.post("/api/itinerary", async (req, res) => {
  const { 
    username, 
    parkCode, 
    startDate, 
    endDate, 
    trails, 
    hotels, 
    cars 
  } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'User is not logged in.' });
  }

  try {
    const userResult = await dbQuery(
      "SELECT id FROM users WHERE username = $1", 
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const userId = userResult.rows[0].id;
    const newItinerary = await dbQuery(
      `INSERT INTO itineraries 
        (user_id, park_code, start_date, end_date, saved_trails, saved_hotels, saved_cars)
       VALUES 
        ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        userId, 
        parkCode, 
        startDate || null, 
        endDate || null, 
        JSON.stringify(trails), 
        JSON.stringify(hotels),
        JSON.stringify(cars)
      ]
    );

    res.status(201).json(newItinerary.rows[0]);

  } catch (err) {
    console.error('Error saving itinerary:', err);
    res.status(500).json({ error: 'Failed to save itinerary.' });
  }
});

app.get("/api/itineraries", async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json({ error: 'Username is required.' });
  }

  try {
    const userResult = await dbQuery(
      "SELECT id FROM users WHERE username = $1", 
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const userId = userResult.rows[0].id;
    const itinerariesResult = await dbQuery(
      "SELECT * FROM itineraries WHERE user_id = $1 ORDER BY start_date DESC",
      [userId]
    );
    
    res.status(200).json(itinerariesResult.rows);

  } catch (err) {
    console.error('Error fetching itineraries:', err);
    res.status(500).json({ error: 'Failed to fetch itineraries.' });
  }
});

// PUBLIC: Get a single itinerary by ID (for sharing)
app.get("/api/itinerary/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await dbQuery(
      "SELECT * FROM itineraries WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Itinerary not found.' });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching itinerary:', err);
    res.status(500).json({ error: 'Failed to fetch itinerary.' });
  }
});

app.delete("/api/itinerary/:id", async (req, res) => {
  const { id } = req.params;
  
  try {
    const deleteResult = await dbQuery(
      "DELETE FROM itineraries WHERE id = $1 RETURNING *",
      [id]
    );

    if (deleteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Itinerary not found.' });
    } 
    res.status(200).json({ message: 'Itinerary deleted successfully.' });
  } catch (err) {
    console.error('Error deleting itinerary:', err);
    res.status(500).json({ error: 'Failed to delete itinerary.' });
  }
});


// --- SERVER LISTENER ---
// Only start server in non-serverless environments (local dev)
if (!isServerless) {
  app.listen(port, hostname, () => {
    console.log(`Listening at: http://${hostname}:${port}`);
  });
}

// Export for Vercel serverless
module.exports = app;