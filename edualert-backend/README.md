# EduAlert Backend

Independent REST API backend for **EduAlert — University Student Early Warning & Support System**, built with Node.js, Express 5, and MongoDB/Mongoose.

---

## Tech Stack

- **Runtime**: Node.js (CommonJS)
- **Framework**: Express (`^5.3.0`)
- **Database**: MongoDB with Mongoose (`^9.13.4`)
- **Configuration**: `dotenv`, `cors`

---

## Local Setup

1. Navigate to the backend directory:
   ```bash
   cd edualert-backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your environment file from `.env.example`:
   - **Windows (PowerShell)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - **macOS / Linux**:
     ```bash
     cp .env.example .env
     ```

4. Open `.env` and add the privately shared MongoDB Atlas connection string to `MONGODB_URI` (or configure a local MongoDB URI). Teammates using MongoDB Atlas must also have **MongoDB Atlas Network Access** permission (IP allowlist access) for the cluster.

5. *(Optional, only on a fresh empty database)* Seed the 12 official university support departments:
   ```bash
   npm run seed:departments
   ```

6. Start the server (and start `edualert-frontend` with `npm run dev` in a separate terminal):
   - **Production**:
     ```bash
     npm start
     ```
   - **Development (auto-reload with nodemon)**:
     ```bash
     npm run dev
     ```

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | HTTP port the Express server listens on |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `production`, etc.) |
| `MONGODB_URI` | **Yes** | — | Privately shared MongoDB Atlas connection string (or local MongoDB URI) |
| `CORS_ORIGIN` | No | `*` | Allowed CORS origin(s), e.g. `http://localhost:5173` |

---

## Seed Command

```bash
npm run seed:departments
```

Executes `node utils/seedDepartments.js`, idempotently upserting the 12 official EduAlert departments (`DEPT-ADM`, `DEPT-REG`, `DEPT-EXM`, `DEPT-FIN`, `DEPT-SCH`, `DEPT-ADV`, `DEPT-CWC`, `DEPT-SAG`, `DEPT-TPC`, `DEPT-LIB`, `DEPT-ITL`, `DEPT-HTF`).

---

## Response & Error Conventions

- **Success**:
  ```json
  {
    "status": "success",
    "data": { ... }
  }
  ```
- **Error**:
  ```json
  {
    "status": "error",
    "message": "Descriptive error message"
  }
  ```
- **HTTP Status Codes**:
  - `200 OK`: Successful read or update
  - `201 Created`: Successful resource creation
  - `400 Bad Request`: Validation error, invalid query parameter, malformed ID, or invalid date
  - `404 Not Found`: Missing resource or unmatched route
  - `409 Conflict`: Duplicate unique field (`studentId`, `email`, `requestId`, `appointmentId`, `referralId`, `interventionId`)
  - `500 Internal Server Error`: Unexpected server error

---

## API Endpoints

### Health Check

- **`GET /api/health`**
  - Returns service status, environment, database connectivity (`connected` / `disconnected`), and timestamp.

---

### Admin Dashboard & Departments (`/api/v1/admin`)

- **`GET /api/v1/admin/dashboard`**
  - Returns `totalStudents`, `totalRequests`, `earlyWarningsCount` (`Active` + `Acknowledged`), `pendingAppointments`, `pendingRequests`, `inProgressRequests`, `resolvedRequests`, `requestStatusDistribution`, `monthlyRequestTrends` (aggregated from `SupportRequest.createdAt`), and `recentActivity` (across requests, appointments, early warnings, referrals, and interventions).
  - Query params (optional): `months` (`1–60`), `activityLimit` (`1–50`, default `10`).

- **`GET /api/v1/admin/departments`**
  - Returns all seeded departments with `totalRequests`, `pendingRequests`, `inProgressRequests`, and `resolvedRequests` per department.
  - Query params (optional): `sortBy` (`departmentId`, `name`, `totalRequests`, `pendingRequests`, `inProgressRequests`, `resolvedRequests`; default `name`), `order` (`asc`, `desc`; default `asc`).

---

### Student Management (`/api/v1/admin/students`)

- **`GET /api/v1/admin/students`**
  - Search by `name`, `studentId`, or `departmentId` (`search`).
  - Filter by `departmentId` and `riskLevel` (`Low`, `Medium`, `High`).
  - Risk calculation: `High` if `attendancePercentage < 60` or `marksPercentage < 40`; `Medium` if `attendancePercentage < 75` or `marksPercentage < 60`; otherwise `Low`.
  - Pagination: `page` (default `1`), `limit` (`1–100`, default `10`).
  - Returns `studentId`, `name`, `course`, `semester`, `departmentId`, `attendancePercentage`, `marksPercentage`, `supportRequestCount`, and `riskLevel`.

- **`GET /api/v1/admin/students/:id`**
  - Resolves `:id` by MongoDB `ObjectId` or `studentId`.
  - Returns `student`, `department`, `academicDetails`, `supportRequests`, `appointments`, `teacherReferrals`, `earlyWarnings`, and `interventions`.

- **`POST /api/v1/admin/students`**
  - Creates a student (`studentId`, `name`, `email`, `course`, `semester`, `departmentId`, optional `attendancePercentage` default `100`, optional `marksPercentage` default `0`).

- **`PATCH /api/v1/admin/students/:id`**
  - Updates student and academic details with validation (`studentId`, `name`, `email`, `course`, `semester`, `departmentId`, `attendancePercentage`, `marksPercentage`).

---

### Support Requests (`/api/v1/admin/requests`)

- **`GET /api/v1/admin/requests`**
  - Search by `requestId`, `studentName`, or `studentId` (`search`).
  - Filter by `status` (`Pending`, `In Progress`, `Resolved`), `priority` (`Normal`, `High`, `Urgent`), `departmentId`, and `category`.
  - Sort by `sortBy` (`createdAt`, `updatedAt`, `status`, `priority`; default `createdAt`) and `order`/`sortOrder` (`asc`, `desc`; default `desc`).
  - Pagination: `page`, `limit`. Populates `student` and `department`.

- **`GET /api/v1/admin/requests/:id`**
  - Resolves `:id` by MongoDB `ObjectId` or `requestId`.
  - Returns `request`, `student`, `department`, `interventions`, and `history`.

- **`POST /api/v1/admin/requests`**
  - Resolves `studentId` against `Student` and validates explicitly supplied `departmentId` against `Department` (no auto-routing). Auto-generates `requestId` if omitted.

- **`PATCH /api/v1/admin/requests/:id`**
  - Updates `status`, `priority`, `departmentId`, `assignedTo`, and/or `resolutionNote` with enum and reference validation.

---

### Appointments (`/api/v1/admin/appointments`)

- **`GET /api/v1/admin/appointments`**
  - Search by `appointmentId`, `studentName`, or `studentId` (`search`).
  - Filter by `status` (`Pending`, `Approved`, `Completed`, `Rejected`, `Cancelled`) and `date` (`YYYY-MM-DD` or ISO date, matching `preferredDate` or `scheduledAt`).
  - Sort by `sortBy` (`preferredDate`, `createdAt`; default `createdAt`) and `order`/`sortOrder` (`asc`, `desc`; default `desc`).
  - Pagination: `page`, `limit`. Populates `student`.

- **`GET /api/v1/admin/appointments/:id`**
  - Resolves `:id` by MongoDB `ObjectId` or `appointmentId`. Returns `appointment` and `student`.

- **`POST /api/v1/admin/appointments`**
  - Resolves `studentId` against `Student`, validates `reason` and `preferredDate`, and auto-generates `appointmentId` if omitted.

- **`PATCH /api/v1/admin/appointments/:id`**
  - Updates `status`, `counsellorName`, `scheduledAt`, and/or `adminNote` with date and status validation.

---

### Teacher Referrals (`/api/v1/admin/referrals`)

- **`GET /api/v1/admin/referrals`**
  - Search by `referralId`, `studentName`, `studentId`, or `teacherName` (`search`).
  - Filter by `status` (`Pending`, `Under Review`, `Resolved`, `Dismissed`) and `departmentId`.
  - Sort by `sortBy` (`createdAt`, `updatedAt`, `status`, `teacherName`; default `createdAt`) and `order`/`sortOrder` (`asc`, `desc`; default `desc`).
  - Pagination: `page`, `limit`. Populates `student` and `department`.

- **`GET /api/v1/admin/referrals/:id`**
  - Resolves `:id` by MongoDB `ObjectId` or `referralId`. Returns `referral`, `student`, and `department`.

- **`POST /api/v1/admin/referrals`**
  - Validates `studentId`, `teacherName`, `departmentId`, `reason`, and optional `status`, resolving `student` and `department` from existing records. Auto-generates `referralId` if omitted.

- **`PATCH /api/v1/admin/referrals/:id`**
  - Updates `status` and/or explicitly supplied valid `departmentId`. Rejects empty or unsupported updates.

---

### Early Warnings & Interventions (`/api/v1/admin/early-warnings`)

- **`GET /api/v1/admin/early-warnings`**
  - Search by `studentId` or `studentName` (`search`).
  - Filter by `riskLevel` (`Low`, `Medium`, `High`), `status` (`Active`, `Acknowledged`, `Resolved`, `Dismissed`), and `departmentId`.
  - Sort by `sortBy` (`createdAt`, `updatedAt`, `riskLevel`, `status`; default `createdAt`) and `order`/`sortOrder` (`asc`, `desc`; default `desc`).
  - Pagination: `page`, `limit`. Populates `student` and `department`.

- **`GET /api/v1/admin/early-warnings/:id`**
  - Resolves `:id` by MongoDB `ObjectId` or `warningId`.
  - Returns `earlyWarning`, `student`, `department`, and linked `interventions`.

- **`PATCH /api/v1/admin/early-warnings/:id`**
  - Updates `status` (`Active`, `Acknowledged`, `Resolved`, `Dismissed`).

- **`POST /api/v1/admin/early-warnings/:id/interventions`**
  - Creates an intervention linked to the warning (`actionTaken` required; optional `notes`, `assignedTo`, `followUpDate`). Derives `warningId`, `studentId`, and `departmentId` strictly from the warning record.

- **`GET /api/v1/admin/early-warnings/:id/interventions`**
  - Returns all interventions linked to the warning.

---

### Notifications (`/api/v1/admin/notifications`)

- **`GET /api/v1/admin/notifications`**
  - Filter by `targetRole` (`All`, `Student`, `University Admin`, `Department`, `Teacher`).
  - Sorted newest-first (`createdAt: -1`) with pagination (`page`, `limit`).

- **`POST /api/v1/admin/notifications`**
  - Creates a notification with required `title` and `message`, and optional `targetRole` (defaults to `All`).
