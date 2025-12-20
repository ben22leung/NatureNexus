# Nature Nexus Backend

Node.js Express backend for the Nature Nexus application with PostgreSQL database.

## Setup Instructions

### 1. Install Dependencies

Navigate to the backend folder and install the required packages:

```bash
cd backend
npm install
npm install bcrypt
```

### 2. Configure Environment

Create/edit the `env.json` file in the backend root directory with your configuration:

```json
{
  "DATABASE_URL": "postgresql://username:password@localhost:5432/nature_nexus",
  "API_KEY": "your-api-key-here"
}
```

Replace the values with your actual database credentials and any API keys you need.

### 3. Set Up the Database

If you have a database setup script, run it:

```bash
psql -U your_username -d your_database -f setup.sql
```

Or manually create your database and run any necessary migrations.

### 4. Start the Server

Run the backend server:

```bash
npm start
```

The server will start at: `http://localhost:3000`

## Testing the API

Once the server is running, test it by visiting:
`http://localhost:3000` 
You should see Hello World