# AI-Assisted Template Generator

A web app that uses AI to generate customisable templates. Built with TypeScript, Express, React, and `@canonical/react-components`.

## Prerequisites

- Node.js 20+
- npm 10+
- An [OpenRouter](https://openrouter.ai) API key (`sk-or-...`)

## Setup

1. **Clone and install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set your `OPENROUTER_API_KEY`. Optionally override `OPENROUTER_MODEL` and `PORT`.

## Running the app

### Development (both backend + frontend)

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

The frontend proxies `/api` requests to the backend automatically.

### Backend only

```bash
npm run dev -w backend
```

### Frontend only

```bash
npm run dev -w frontend
```

## Building for production

```bash
npm run build
```

Compiled backend output goes to `backend/dist/`. Frontend static files go to `frontend/dist/`.

### Running in production

```bash
npm start
```

Starts the Express server on port `3000` (or the value of `PORT` in `.env`). Serve the `frontend/dist/` folder via a CDN or static file server of your choice.

## Project structure

```
/
├── backend/        # TypeScript + Express API
├── frontend/       # React + Vite + @canonical/react-components
└── .env.example    # Environment variable template
```
