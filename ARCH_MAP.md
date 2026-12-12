# OrderFlow — Architecture Map

## Project Status
- **Phase:** Phase 2 — Backend Foundation, Configuration & Database Connection (Implemented & Verified)
- **Stack:** React.js (JavaScript), Tailwind CSS | Node.js, Express.js | MongoDB, Mongoose
- **Structure:** `backend/` initialized with ESM Express skeleton (`frontend/` pending)

## Planned Core Boundaries
- `backend/`: Express REST API (`routes` -> `middlewares` -> `controllers` -> `services` -> `models`), JWT auth, atomic MongoDB inventory updates, simulated payment state machine.
- `frontend/`: React SPA (`pages`, `components`, `context`, `services`, `utils`) communicating with `/api/v1` over HTTP/JSON.

## Change Log
- Phase 1 initialized: Defined OrderFlow's system architecture, MongoDB data model, REST API contract, atomic inventory strategy, and payment simulation flow without generating application code yet. Created `ARCH_MAP.md` and `LEARNING_LOG.md` to track project state and mentoring progress.
- Phase 2 completed: Scaffolded the JavaScript ESM `backend/` Express application with fail-fast environment config (`env.js`), Mongoose connection/shutdown lifecycle (`db.js`, `server.js`), centralized error handling (`AppError`, `asyncHandler`, `errorMiddleware`), and `GET /api/v1/health`. Installed backend npm dependencies and verified syntax checks plus live `200`/`404` HTTP responses against the Express app.
- Git initialized: Initialized an isolated `main` branch repository inside `OrderFlow/` with a root `.gitignore` blocking `.env` and `node_modules/` so secrets never enter version control. Staged and committed the Phase 1 documentation and Phase 2 backend foundation ready to push to a GitHub remote.
