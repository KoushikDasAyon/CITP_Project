# CIT/P Movie Project - database + backend + frontend

    CITP_Project/
    ├─ database/    SQL scripts of Subproject 1 (run in pgAdmin, already done)
    ├─ backend/     Subproject 2: Express + TypeScript REST API      (port 3000)
    ├─ frontend/    Subproject 3: React + TypeScript + Bootstrap SPA (port 5173)
    └─ package.json one command to start backend and frontend together

## Run it (database must be running)

    npm run install:all     (once)
    npm run dev             (every time) -> open http://localhost:5173

Stop with Ctrl+C. Tests: `npm test` (backend tests need the database).

## Settings
- backend/.env   : DATABASE_URL, JWT_SECRET, CORS_ORIGIN (= http://localhost:5173)
- frontend/.env  : VITE_API_URL (= http://localhost:3000/api), VITE_TMDB_API_KEY (pictures of persons)

## Frontend layers (src/)
- pages/, components/, context/, hooks/  Presentation layer (React + React Bootstrap)
- logic/                                  Business logic: internal models, mappers, formatting, services
- data/                                   Data access: fetch wrapper, backend API, TMDB
- The JSON contract (backend/src/dto.ts) is shared as TypeScript types: import from '@contract/dto'.
