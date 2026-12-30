# CivicPulse frontend (React + Vite)

    npm install
    npm run dev          # http://localhost:5173

`.env` decides where data comes from:

- `VITE_USE_MOCK_API=false` uses the Spring Boot backend on port 8080.
- `VITE_USE_MOCK_API=true` uses demo data, with quick demo sign-in.

Restart `npm run dev` after changing it. API paths are in `docs/api-contract.md`.
