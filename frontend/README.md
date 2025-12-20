# NatureNexus Frontend

A React-based frontend for the NatureNexus national parks booking application.

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will run at `http://localhost:5173` and connect to the backend at `http://localhost:3000`.

## Environment Variables

Create a `.env` file in the frontend root for custom configuration:

```env
# Backend API URL (optional for local dev, required for production)
VITE_API_URL=https://naturenexus.onrender.com
```

## Deploying to Render

### 1. Create a New Static Site on Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click **New** → **Static Site**
3. Connect your GitHub repository
4. Configure the following settings:

| Setting | Value |
|---------|-------|
| **Name** | `naturenexus-frontend` (or your choice) |
| **Root Directory** | `NatureNexus/frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |

### 2. Set Environment Variables

In Render's dashboard for your static site:

1. Go to **Environment** tab
2. Add the following environment variable:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://naturenexus.onrender.com` |

### 3. Configure Redirects for SPA

Create a `_redirects` file or configure in Render to handle client-side routing (if needed).

### 4. Deploy

Click **Create Static Site** - Render will automatically build and deploy your frontend.

## Tech Stack

- **React 19** with Vite
- **Leaflet** for maps
- **React DatePicker** for date selection
- **Custom CSS** with CSS variables for theming

## Project Structure

```
src/
├── config.js          # API configuration
├── App.jsx            # Main app component & routing
├── Login.jsx          # Authentication
├── BrowseParkPage.jsx # Park browsing with map
├── ParkInfoPage.jsx   # Individual park details
├── ItineraryPage.jsx  # Trip planning
├── AddTrailsPage.jsx  # Trail selection
├── AddHotelPage.jsx   # Hotel search
├── AddCarRentalPage.jsx # Car rental search
├── MyItinerariesPage.jsx # Saved itineraries
├── WeatherModal.jsx   # Weather forecast modal
├── MapComponent.jsx   # Leaflet map wrapper
├── index.css          # Global styles & CSS variables
└── App.css            # Component-specific styles
```
