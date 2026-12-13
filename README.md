## Run the project
Run `npm install` followed by `npm run dev` from the project root to start the frontend and backend.

---

## Setup Instructions

### 1. Install Dependencies

Install backend and frontend dependencies:

```bash
cd edualert-backend
npm install
```

```bash
cd edualert-frontend
npm install
```

*(Optional)* If running both servers together from the project root, also run `npm install` in the root directory.

### 2. Configure Backend Environment Variables

Copy `.env.example` to `.env` inside `edualert-backend`:

- **Windows (PowerShell)**:
  ```powershell
  cd edualert-backend
  Copy-Item .env.example .env
  ```
- **macOS / Linux**:
  ```bash
  cd edualert-backend
  cp .env.example .env
  ```

Open `edualert-backend/.env` and set `MONGODB_URI` to the privately shared MongoDB Atlas connection string:

```env
PORT=5000
MONGODB_URI=<your-privately-shared-mongodb-atlas-uri>
CORS_ORIGIN=http://localhost:5173
```

> **Note for Teammates (MongoDB Atlas Network Access):** You need MongoDB Atlas Network Access permission (your current IP address must be allowlisted in the Atlas project) before the backend can connect to the database.

### 3. Start Backend and Frontend in Separate Terminals

**Terminal 1 — Backend (`edualert-backend`)**:
```bash
cd edualert-backend
npm run dev
```

**Terminal 2 — Frontend (`edualert-frontend`)**:
```bash
cd edualert-frontend
npm run dev
```

- Backend runs on `http://localhost:5000` (health check: `http://localhost:5000/api/health`).
- Frontend runs on `http://localhost:5173`.
