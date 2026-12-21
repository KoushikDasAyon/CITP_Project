# Movie backend (CIT/P Subproject 2)

Express + TypeScript + node-postgres, built on the Subproject-1 database
(B2, C2, D1, D2 scripts). Step-by-step guide: see the chat answer.

    npm install
    copy .env.example .env     (then edit .env)
    run db/backend_setup.sql in pgAdmin
    npm test
    npm run dev
    open requests.http in VS Code (extension "REST Client")

Table and function names from Subproject 1 are listed in ONE file: src/repositories/schema.ts
