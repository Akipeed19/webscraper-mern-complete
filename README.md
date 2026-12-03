# PagePilot Web Scraper

A full-stack MERN web scraper built with MongoDB, Express, React, and Node.js. Users can register, log in, scrape public webpages, inspect extracted page details, and retrieve or delete their saved scrape records.

## Features

- MongoDB connection through Mongoose and `MONGODB_URI`.
- Mongoose schemas for users and scraped website records.
- `webscraper` database (set in the MongoDB connection string) and explicit `scraped_data` collection.
- JWT registration and login; passwords are hashed with bcrypt.
- Scrape page title, description, headings, links, and a text preview.
- Save, list, view, and delete records, with each user's records kept private to their account.
- Responsive React interface with a scrape history view.

## Run locally

Requirements: Node.js 18+ and either a local MongoDB server or a MongoDB Atlas cluster.

1. In `server`, install dependencies with `npm install`.
2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value. For local MongoDB, the example URI creates/uses the `webscraper` database.
3. Start the backend from `server` with `npm run dev`.
4. In `client`, install dependencies with `npm install`.
5. Copy `client/.env.example` to `client/.env` and set `VITE_API_URL=http://localhost:5001/api`.
6. Start the frontend from `client` with `npm run dev`, then open the Vite URL (normally `http://localhost:5173`).

The backend health endpoint is `http://localhost:5001/api/health`. It reports the current MongoDB connection state.

## Deploy

### 1. MongoDB Atlas

1. Create an Atlas cluster and a database user.
2. Allow network access from the backend host. For a class project, Atlas's `0.0.0.0/0` rule can be used if required by the hosting setup; restrict it when a fixed outbound IP is available.
3. Copy the application connection string and set its database path to `/webscraper`, for example `mongodb+srv://<user>:<password>@<cluster>/webscraper`.
4. Keep the URI private; configure it as a backend environment variable rather than committing it to the project.

### 2. Backend on Render

Create a Render **Web Service** from the repository and configure:

- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Environment: `MONGODB_URI` (Atlas URI), `JWT_SECRET` (long random secret), `CLIENT_ORIGIN` (deployed frontend origin, e.g. `https://your-app.vercel.app`), and `NODE_ENV=production`.

Render supplies `PORT` automatically. The API base URL is the service URL plus `/api`; confirm the service health at `<service-url>/api/health`.

### 3. Frontend

Deploy the `client` directory to a static host such as Vercel or Netlify:

- Root Directory: `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`

Set the backend's `CLIENT_ORIGIN` to the frontend's exact origin (scheme and hostname, no path). For multiple frontend origins, separate them with commas. Redeploy the frontend after changing `VITE_API_URL`, since Vite embeds it at build time.

## Deployment verification checklist

After both services are deployed:

1. Open `<backend-url>/api/health` and confirm `database` is `connected`.
2. Register a new user and log in.
3. Scrape a public HTTP/HTTPS website.
4. Confirm the result appears in the UI and refresh the history to verify retrieval from MongoDB Atlas.
5. Delete the saved record and confirm it is removed from history.

The scraper only fetches public HTTP/HTTPS pages. Some sites block automated requests or render their content in client-side JavaScript, which may limit extracted results.
