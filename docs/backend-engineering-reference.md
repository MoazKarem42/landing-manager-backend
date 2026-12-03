# Backend Engineering Reference

> **Source of Truth:** Derived directly from the existing Node.js/Express/Mongoose codebase.  
> **Note:** Sections clearly distinguish **Observed Conventions** (what the codebase actually does today, including variations across modules) from **Recommendations** (optional improvements or cleanup notes).

---

## 1. Project Overview

- **Application Type:** RESTful API + Real-time WebSocket backend built with Node.js, Express 5, MongoDB (Mongoose 9), and Socket.IO 4.
- **Original Domain:** Multi-tenant Clinic Management System (`MedicalErb` / `clinics-erb`), evolved from an earlier e-commerce template (`"name": "full_backend-e-commerce"` in `package.json`, plus a few unused e-commerce leftover files).
- **Execution Modes:**
  - Standalone HTTP + Socket.IO server (`node ./server.js` / `nodemon ./server.js`).
  - Serverless-compatible export (`module.exports = app` in `server.js` and `vercel.json` routing all paths to `server.js`, with lazy DB connection middleware in `src/app.js`).

---

## 2. Technology Stack

Observed in `package.json`:

| Category | Package | Version | Observed Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime / Module System** | Node.js (CommonJS) | `"type": "commonjs"` | `require()` / `module.exports` across all files |
| **Web Framework** | `express` | `^5.2.1` | Routing, JSON/URL-encoded body parsing, global error handling |
| **Database ODM** | `mongoose` | `^9.9.2` | MongoDB schemas, models, queries, aggregations, indexes |
| **Authentication** | `jsonwebtoken` | `^9.0.3` | JWT signing (`src/utils/generate.token.js`) and verification |
| **Password / OTP Hashing** | `bcryptjs` | `^3.0.3` | Hashing & comparing passwords and password-reset OTPs |
| **Validation** | `express-validator` | `^7.3.2` | Declarative request `body`, `param`, `query` validation arrays |
| **Real-Time** | `socket.io` | `^4.8.3` | Authenticated WebSocket server attached to `http.Server` |
| **File Upload (Middleware)** | `multer` | `^2.2.0` | Multipart `form-data` parsing (`multer.diskStorage({})`) |
| **Cloud Storage** | `cloudinary` | `^2.10.0` | Server-side image upload, deletion, and client-side upload signatures |
| **Email** | `nodemailer` | `^9.0.5` | Gmail SMTP transport for password-reset OTP emails |
| **HTTP Client** | `axios` | `^1.20.0` | Outbound HTTP requests (used in `src/services/whatsapp.service.js`) |
| **In-Memory Caching** | `node-cache` | `^5.1.2` | TTL-based in-memory cache (`src/utils/cache.js`) |
| **Security / Middleware** | `helmet`, `cors`, `compression`, `morgan` | `^8.3.0`, `^2.8.6`, `^1.8.2`, `^1.12.0` | Security headers, CORS, gzip compression, dev HTTP request logging |
| **Environment** | `dotenv` | `^17.4.2` | Loads `.env` at startup in `server.js` and scripts |
| **Unused in `src/`** | `slugify` | `^1.6.9` | Present in `package.json`, no imports found in `src/` or `server.js` |
| **Dev Tooling** | `nodemon` | `^3.1.14` | `npm run dev` |

**Not Present in Project:** No automated testing framework (e.g., Jest/Mocha/Vitest), no linter/formatter config (ESLint/Prettier), and no Mongoose transactions (`startSession` / `withTransaction`).

---

## 3. Folder Structure

```text
backend/
├── .env                          # Environment variables (ignored by git)
├── .gitignore
├── package.json                  # Scripts: dev, start; CommonJS dependencies
├── package-lock.json
├── README.md
├── server.js                     # Entry point: dotenv, http.Server, Socket.IO, MongoDB connectDB()
├── vercel.json                   # Vercel serverless deployment config targeting server.js
└── src/
    ├── app.js                    # Express app, global middlewares, /health, DB guard, route mounts, 404 & error handlers
    ├── config/
    │   └── cloudinary.js         # Cloudinary v2 configuration
    ├── controller/               # Route handlers wrapped with asyncErrorWrapper
    ├── helpers/                  # Domain & shared helper functions (auth, pagination, feature helpers)
    ├── middlewares/              # authenticate, tenantScope, allowedTo, hasPermission, validator, error, upload
    ├── models/                   # Mongoose schemas & models
    ├── realtime/                 # Socket.IO setup (socket.js, socket.auth.js, index.js)
    ├── routes/                   # Express routers per resource
    ├── scripts/                  # Standalone DB migration & verification scripts
    ├── services/                 # Business logic & database operations
    ├── templates/
    │   └── emails/               # HTML email templates (reset-password.html)
    ├── utils/                    # AppError, http.status, constants, roles, cache, token, otp, sensitiveFields
    └── validators/               # express-validator rule arrays per feature
```

---

## 4. Architecture and Layer Responsibilities

The codebase follows a **Layered Modular Architecture** (`Route → Middleware → Validator → Controller → Service → Helper / Model`).

| Layer | Folder | Exact Responsibilities (Observed) |
| :--- | :--- | :--- |
| **Entry / Server** | `server.js` | Loads `dotenv`, creates `http.Server(app)`, initializes Socket.IO (`initSocket(httpServer)`), connects to MongoDB (`connectDB()`), starts listening if `require.main === module`, exports `app`, `httpServer`, `connectDB`. |
| **App Bootstrap** | `src/app.js` | Registers global security/utility middlewares, `/health` endpoint, lazy serverless DB check middleware, mounts all `/api/<resource>` routers, registers 404 fallback, and defines global Express error-handling middleware. |
| **Routes** | `src/routes/*.js` | Instantiates `express.Router()`, applies router-level auth/tenant/role middlewares (`router.use(...)`), maps HTTP methods/paths to middleware chains: `[allowedTo, upload, validator, validateMiddleware, controller]`. |
| **Validators** | `src/validators/*.js` | Exports arrays of `express-validator` chains (`body`, `param`, `query`) with custom error messages. Contains zero DB calls (with custom `.custom()` checks only on `req.body` fields). |
| **Middlewares** | `src/middlewares/*.js` | Cross-cutting request guards: JWT auth (`authenticate`), tenant isolation (`tenantScope`), RBAC (`allowedTo`), permission check (`hasPermission` — defined but unused), validation error collector (`validator.js`), async wrapper (`error.middleware.js`), multipart upload (`upload.middleware.js`). |
| **Controllers** | `src/controller/*.js` | Thin wrappers using `asyncErrorWrapper`. Extracts `req.body`, `req.query`, `req.params`, `req.clinicId`, `req.user`, or passes full `req` to services; sends `res.status(code).json(...)`. Contains almost no business logic (exception: `clinic.controller.js` checks cross-clinic access for non-superadmins). |
| **Services** | `src/services/*.js` | Core business logic, cross-model reference checks (`Promise.all`), DB queries/mutations, cache reads/invalidations, Cloudinary uploads, email/WhatsApp dispatch, notification triggers. Throws `appError.createError(...)` on domain/not-found/conflict failures. |
| **Helpers** | `src/helpers/*.js` | Reusable sub-routines shared across services (`pagination.js`, `auth.js`) or feature-specific query builders, `populate` helpers, calculations, and side effects (`notification.helper.js`, `appointment.helper.js`, etc.). |
| **Models** | `src/models/*.js` | Mongoose `Schema` definitions, validation messages, `timestamps: true`, and compound indexes (mostly prefixed with `clinicId`). |
| **Utils** | `src/utils/*.js` | Pure utilities & constants: `AppError` factory, HTTP status labels (`SUCCESS`, `FAIL`, `ERROR`), `roles`, `constants`, `generateToken`, `generateOTP`, `sensitiveFields`, `cache`. |
| **Realtime** | `src/realtime/*.js` | Socket.IO server initialization (`initSocket`), `getIO()`, JWT socket handshake auth (`socketAuthMiddleware`), branch & user room management. |

---

## 5. Request Lifecycle

Standard authenticated HTTP request flow:

```text
Client Request
  │
  ▼
src/app.js Global Middlewares
  ├─ helmet() → cors() → compression()
  ├─ express.json() → express.urlencoded({ extended: true }) → morgan("dev")
  ├─ GET /health (early return)
  └─ DB Readiness Guard (if mongoose.connection.readyState !== 1, calls connectDB())
  │
  ▼
Resource Router (e.g. app.use("/api/patients", patientRouter))
  ├─ router.use(authenticate)        → verifies Bearer JWT, loads User, sets req.user & req.clinicId
  ├─ router.use(tenantScope)         → sets req.clinicId, req.tenantFilter, req.query.clinicId, req.body.clinicId
  └─ Route-specific middleware chain:
       ├─ allowedTo(...roles)        → checks req.user.role (optional per route)
       ├─ upload.single("field")     → Multer diskStorage (only on file-upload endpoints)
       ├─ <action>Validator          → express-validator rule array
       ├─ validateMiddleware         → formats validationResult errors into 400 AppError
       └─ <action>Controller         → wrapped in asyncErrorWrapper
            │
            ▼
       Service Function
         ├─ Validates referenced entities (often in parallel via Promise.all)
         ├─ Runs Mongoose queries / mutations / helper functions
         ├─ Invalidates cache (deleteCachePattern) & triggers notifications (optional)
         └─ Returns entity or { items, meta }
            │
            ▼
       Controller formats JSON response:
         res.status(200 | 201).json({ status: SUCCESS, data, [meta], [message] })
            │
            ▼ (if any error thrown or passed to next(err))
Global Error Middleware in src/app.js (4 args: error, req, res, next)
  └─ Returns formatted JSON error response
```

---

## 6. Feature Implementation Workflow

To implement a new resource/feature matching the exact existing conventions:

1. **Model (`src/models/<feature>.model.js`)**
   - Define `Schema` with `{ timestamps: true }`, field-level validation messages, `clinicId` if multi-tenant, and compound indexes.
2. **Validator (`src/validators/<feature>.validator.js`)**
   - Export `create<Feature>Validator`, `update<Feature>Validator`, `<feature>IdValidator` (and query/action validators as needed).
3. **Helper (`src/helpers/<feature>.helper.js`)** *(when needed)*
   - Extract `populate<Feature>(query)`, `build<Feature>Filter(query)`, or non-trivial domain calculations/side-effects.
4. **Service (`src/services/<feature>.service.js`)**
   - Implement `<action><Feature>Service` functions; validate references, apply tenant filter, paginate with `getPagination`/`buildMeta`, throw `appError.createError(FAIL, ..., statusCode)`.
5. **Controller (`src/controller/<feature>.controller.js`)**
   - Wrap each `<action><Feature>Controller` in `asyncErrorWrapper`, delegate to service, return `{ status: SUCCESS, data, ... }`.
6. **Routes (`src/routes/<feature>.routes.js` or `.route.js`)**
   - Mount `authenticate` (and `tenantScope` if tenant-scoped), chain `allowedTo`, `upload` (if multipart), validator + `validateMiddleware`, and controller.
7. **App Registration (`src/app.js`)**
   - Import router and mount under `/api/<plural-resource>`.

---

## 7. Routes Conventions

### Observed Patterns
- File naming varies slightly between `.routes.js` (e.g., `user.routes.js`, `patient.routes.js`, `appointment.routes.js`, `doctor.routes.js`) and `.route.js` (e.g., `auth.route.js`, `expense.route.js`, `invoice.route.js`, `payment.route.js`, `service.route.js`, `upload.route.js`).
- Mounted in `src/app.js` using plural kebab-case URL paths:
  - `/api/users`, `/api/auth`, `/api/doctors`, `/api/clinics`, `/api/branches`, `/api/patients`, `/api/appointments`, `/api/prescriptions`, `/api/medical-records`, `/api/services`, `/api/invoices`, `/api/payments`, `/api/expenses`, `/api/dashboard`, `/api/reminders`, `/api/uploads`, `/api/notifications`.
- Router-level middlewares are applied at the top of the router file before route definitions:
  ```js
  router.use(authenticate);
  router.use(tenantScope);
  // Optional router-wide role restriction (e.g., user.routes.js, dashboard.route.js):
  router.use(allowedTo(ADMIN, SUPERADMIN));
  ```
- Standard RESTful paths use `router.route("/")` and `router.route("/:id")` with `.get()`, `.post()`, `.patch()`, `.delete()` (note: **`PATCH`** is consistently used for updates and state transitions, not `PUT`).
- Static sub-routes (like `/due`, `/summary`, `/unread-count`, `/read-all`) are explicitly registered **before** `/:id` to avoid Express param shadowing (see `reminder.routes.js`, `expense.route.js`).
- Sub-action endpoints follow `/:id/<action>` (e.g., `/:id/deactivate`, `/:id/reactivate`, `/:id/change-password`, `/:id/status`, `/:id/whatsapp`, `/:id/statement`, `/:id/restore`).

### Recommendations (Non-Observed / Optional)
- Standardize new route filenames to one suffix (e.g., `<feature>.routes.js`, which 10 of 17 routers already use).

---

## 8. Controllers Conventions

### Observed Patterns
- Folder name is singular: `src/controller/` (file naming: `<feature>.controller.js`).
- Every controller handler is wrapped in `asyncErrorWrapper` imported from `../middlewares/error.middleware`.
- Every controller function ends with `Controller` (e.g., `createPatientController`, `getAllPatientsController`, `getPatientByIdController`, `updatePatientController`, `deletePatientController`).
- Controllers do **not** contain `try/catch` blocks; thrown errors propagate automatically to `app.js` global error middleware via `asyncErrorWrapper`.
- **Two controller-to-service argument conventions exist across the codebase:**
  1. **Passing the full `req` object** for mutations that need `req.file`, `req.user`, `req.clinicId`, and `req.body` (used in `patient`, `appointment`, `clinic`, `expense`, `invoice`, `payment`):
     ```js
     const patient = await createPatientService(req);
     const patient = await updatePatientService(req.params.id, req);
     ```
  2. **Passing extracted payloads** (`{ ...req.body, clinicId: req.clinicId }` or `(req.params.id, req.clinicId, req.body)`) (used in `user`, `branch`, `doctor`, `service`, `prescription`, `reminder`, `auth`):
     ```js
     const branch = await createBranchService({ ...req.body, clinicId: req.clinicId });
     const branch = await updateBranchService(req.params.id, req.clinicId, req.body);
     ```
- **List endpoints** consistently merge `req.query` with `req.clinicId`:
  ```js
  const { patients, meta } = await getAllPatientsService({
    ...req.query,
    clinicId: req.clinicId,
  });
  ```
- **Superadmin `clinicId` variation:** `user.controller.js` defines a local `resolveClinicId(req)` helper returning `null` for `superadmin` so superadmins can manage users across clinics, whereas most other controllers pass `req.clinicId` directly (relying on `tenantScope` setting `req.clinicId` from `x-clinic-id` / query / body for superadmin).
- **Status codes:** `201` for `POST` creation, `200` for `GET`, `PATCH`, `DELETE`.

---

## 9. Services Conventions

### Observed Patterns
- Folder: `src/services/` (file naming: `<feature>.service.js`).
- Function naming: `<action><Feature>Service` (e.g., `createAppointmentService`, `getAllAppointmentsService`).
- Business rule violations, missing records, and conflicts throw `appError.createError(FAIL, "<message>", <statusCode>)`:
  - `404` when a resource or referenced foreign key (`Patient`, `Branch`, `Doctor`, etc.) is not found.
  - `409` on duplicate unique fields (email, nationalId, licenseNumber, clinic name/taxNumber).
  - `400` on invalid business state (e.g., `startTime >= endTime`, invoice already paid, payment exceeds remaining amount).
- **Parallel validation:** Creation and update services frequently validate multiple foreign keys concurrently with `Promise.all([...])` using `.select("_id").lean()` for lightweight existence checks.
- **Populated return on create/update:** Services either call `await newDoc.populate([...])` after `.save()`, chain `.populate(...)` on `findOneAndUpdate(..., { new: true, runValidators: true })`, or re-fetch via `get<Feature>ByIdService(...)`.
- **Dashboard cache invalidation:** Write services (`patient`, `appointment`, `invoice`, `payment`, `expense`) call `deleteCachePattern("dashboard:")` after mutations.
- **Notifications:** Event-producing services (`appointment`, `invoice`, `payment`) call `await createNotification(...)` from `src/helpers/notification.helper.js`, which persists a `Notification` and emits a Socket.IO event without failing the main operation if Socket.IO errors.
- **Delete semantics vary by resource (documented per model):**
  - Hard delete (`findOneAndDelete`): `user`, `patient`, `branch`, `expense`, `payment`, `invoice`, `prescription`.
  - Soft delete via `isActive: false`: `clinic`, `doctor`, `service`.
  - Soft delete via `isDeleted: true, deletedAt: new Date()` (+ restore endpoint): `medical-records`.
  - Status-based cancellation (`status: "cancelled"`): `appointment`, `reminder`.

---

## 10. Models and Database Conventions

### Observed Patterns
- Connection configured in `server.js` via `mongoose.connect(process.env.DB_URL, { maxPoolSize: 50, minPoolSize: 10, serverSelectionTimeoutMS: 5000, socketTimeoutMS: 45000 })`.
- `src/app.js` includes a per-request DB readiness check (`if (mongoose.connection.readyState !== 1)`) calling `connectDB()` from `server.js` — designed for serverless environments (Vercel) where module state may cold-start.
- Schema imports use destructuring: `const { Schema, model } = require("mongoose");`.
- Every schema enables `{ timestamps: true }`.
- **Multi-tenancy:** Tenant-scoped schemas include:
  ```js
  clinicId: {
    type: Schema.Types.ObjectId,
    ref: "Clinic",
    required: [true, "Clinic Is Required"],
  }
  ```
  (Exception in `user.model.js`: `clinicId` is conditionally required via `function () { return this.role !== "superadmin"; }`).
- **Validation messages** are defined inline on Mongoose schema fields (e.g., `required: [true, "Patient Name Is Required"]`, `enum: { values: [...], message: "{VALUE} Is Not A Valid ..." }`).
- **Indexes:** Declared explicitly via `<schema>.index(...)` at the bottom of model files, almost always leading with `clinicId: 1` for tenant-scoped query performance (e.g., `patientSchema.index({ clinicId: 1, nationalId: 1 }, { unique: true, sparse: true })`).
- **Sensitive fields:** `user.model.js` uses `select: false` on `password` and `passwordResetCode`. Services/controllers also use `sensitiveFields(userDoc, token)` (`src/utils/sensitive.fields.js`) to strip `password` and `__v`.
- **Transactions:** No `mongoose.startSession()` or multi-document ACID transactions are used anywhere in the project.

---

## 11. Validation Patterns

### Observed Patterns
- Library: `express-validator` (`body`, `param`, `query`).
- Files live in `src/validators/<feature>.validator.js` and export named arrays:
  - `create<Feature>Validator`
  - `update<Feature>Validator`
  - `<feature>IdValidator`
  - Action-specific validators (e.g., `loginValidator`, `dashboardQueryValidator`, `updateReminderStatusValidator`).
- **Execution pipeline:** Validators are placed right before `validateMiddleware` (`src/middlewares/validator.js`) in the route chain:
  ```js
  .post(createPatientValidator, validateMiddleware, createPatientController)
  ```
- `src/middlewares/validator.js` collects `validationResult(req)`, joins all `e.msg` strings with `", "`, and forwards `appError.createError(FAIL, message, 400)` to `next()`.
- Common validator conventions:
  - ID params: `param("id").isMongoId().withMessage("Invalid <Entity> Id")`.
  - Optional fields allowing empty strings/nulls: `.optional({ checkFalsy: true })`.
  - Email regex: `.matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)`.
  - Enum checks: `.isIn(ENUM_ARRAY)` or `.isIn(Object.values(ROLES))`.
  - Conditional validation: `.if((value, { req }) => req.user?.role !== "superadmin")`.
  - Cross-field validation: `body().custom((value, { req }) => { ... })` (e.g., `changeUserPasswordValidator` requiring either `password` or `newPassword`).

---

## 12. Middleware Patterns

All middlewares reside in `src/middlewares/`:

| File | Export | Purpose |
| :--- | :--- | :--- |
| `authenticate.js` | `authenticate` | Extracts `Bearer <token>` from `Authorization` header, verifies with `JWT_SECRET_KEY`, queries `User.findById(decodedToken._id)`, rejects missing (`401`) or deactivated (`!user.isActive`, `403`) users, attaches `req.user` and `req.clinicId`. |
| `tenantScope.middleware.js` | `tenantScope` | Runs after `authenticate`. Enforces `clinicId` isolation: sets `req.clinicId`, `req.tenantFilter = { clinicId }`, overwrites `req.query.clinicId`, and auto-injects `req.body.clinicId` on `POST`/`PUT`/`PATCH`. For `superadmin` without a `clinicId`, reads optional `x-clinic-id` header, `req.query.clinicId`, or `req.body.clinicId`. |
| `allowed.middleare.js` *(note typo in filename)* | `allowedTo(...roles)` | Factory returning middleware checking `roles.includes(req.user.role)`; calls `next(appError)` with `403` if denied. |
| `hasPermission.js` | `hasPermission(perm)` | Defined (`role === ADMIN || permissions.includes(perm)`), currently **not imported/used** in any route, and `userSchema` has no `permissions` field. |
| `validator.js` | default fn | Runs `validationResult(req)` and forwards `400` `AppError` with `FAIL` status if errors exist. |
| `error.middleware.js` | default fn (`asyncErrorWrapper`) | `(fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)`. |
| `upload.middleware.js` | `upload` | `multer({ storage: multer.diskStorage({}) })` for temporary disk parsing prior to Cloudinary upload. |
| `verify.token.middleware.js` | `verifyTokenMiddleware` | **Orphaned/broken leftover:** imports non-existent `../models/users.model` and checks `user.active`; unused anywhere. |

---

## 13. Authentication and Authorization

### Authentication Flow
- **JWT Generation (`src/utils/generate.token.js`):**
  - Payload: `{ _id: user._id, role: user.role, clinicId: user.clinicId }`.
  - Secret: `process.env.JWT_SECRET_KEY`.
  - Expiry: `process.env.JWT_EXPIRES_IN || "7d"`.
- **Auth Endpoints (`src/routes/auth.route.js`):**
  - `POST /api/auth/login` — verifies email via `checkUserByEmail` (`+password +passwordResetCode`), checks `isActive`, compares password with `bcryptjs`, updates `lastLogin`, returns `sensitiveFields(loggedUser, token)`.
  - `GET /api/auth/me` — protected by `authenticate`, returns `sensitiveFields(req.user)`.
  - `POST /api/auth/forget-password` — generates 6-digit OTP (`generateOTP()`), hashes it with `bcryptjs` (`SALT_ROUNDS`), sets 10-minute expiration, sends HTML email via `nodemailer` (`sendOTPEmail`).
  - `POST /api/auth/verify-otp` — verifies hashed OTP and expiry, sets `resetCodeVerified = true`.
  - `POST /api/auth/reset-password` — requires `resetCodeVerified`, hashes new password, clears reset fields, sets `passwordChangedAt`.
  - `PATCH /api/auth/change-password` — protected by `authenticate`, verifies `currentPassword`, updates `password` and `passwordChangedAt`.
- **Socket.IO Authentication (`src/realtime/socket.auth.js`):**
  - Extracts token from `socket.handshake.auth?.token`, `headers.authorization`, or `query.token` (strips `Bearer ` prefix).
  - Verifies JWT, loads active `User` (`.select("-password").lean()`), sets `socket.userId`, `socket.branchId`, `socket.clinicId`, `socket.user`.

### Authorization Model
- **Roles (`src/utils/roles.js`):** `admin`, `doctor`, `receptionist`, `accountant`, `nurse`, `superadmin`.
- **Route-level RBAC:** `allowedTo(...ROLES)` applied either at router level (`router.use(allowedTo(...))`) or per HTTP method on a route.
- **Multi-Tenant Isolation:** `tenantScope` ensures non-superadmin users can only read/write within their own `req.user.clinicId`. `clinic.routes.js` intentionally omits `tenantScope` and checks clinic ownership in `clinic.controller.js` because `Clinic` is the tenant root entity.

---

## 14. API Response Structure

Defined using status strings from `src/utils/http.status.js`: `SUCCESS = "success"`, `FAIL = "fail"`, `ERROR = "error"`.

### Success Responses
1. **Single resource / object (`200` or `201`):**
   ```json
   {
     "status": "success",
     "data": { ... }
   }
   ```
2. **Paginated list (`200`):**
   ```json
   {
     "status": "success",
     "data": [ ... ],
     "meta": {
       "page": 1,
       "limit": 10,
       "total": 42,
       "totalPages": 5
     }
   }
   ```
3. **Action / Delete with message (`200`):**
   ```json
   {
     "status": "success",
     "message": "Patient deleted successfully"
   }
   ```
   *(Some endpoints include both `"message"` and `"data"`, e.g. `deleteAppointmentController`, `deactivateUserController`, `markOneAsReadController`.)*

### Error Responses
Produced by the global error handler in `src/app.js` (and `/health` DB guard):
```json
{
  "status": 400,
  "message": "Patient Name Is Required",
  "statusText": "fail",
  "data": null
}
```
- **404 Not Found (`src/app.js` unmatched routes):**
  ```json
  {
    "status": "error",
    "message": "This Route Not Found"
  }
  ```

---

## 15. Error Handling

1. **Error Factory (`src/utils/app.error.js`):**
   ```js
   class AppError extends Error {
     constructor(status, message, statusCode) {
       super(message);
       this.statusText = status; // "fail" (4xx) or "error" (5xx)
       this.statusCode = statusCode;
     }
   }
   exports.createError = (status, message, statusCode) => new AppError(status, message, statusCode);
   ```
2. **Async Propagation (`src/middlewares/error.middleware.js`):**
   - Every async controller uses `asyncErrorWrapper(async (req, res) => { ... })`.
   - Services `throw appError.createError(...)`; middlewares call `next(appError.createError(...))`.
3. **Global Error Handler (`src/app.js`):**
   - Logs error with `console.error(error)`.
   - Handles Mongoose `error.name === "ValidationError"` → `400`.
   - Handles MongoDB duplicate key `error.code === 11000` → `409` (note: currently formats message as `` `${field} already exists010` ``).
   - Handles `error.name === "MulterError"` → `400` (with a custom hint for `LIMIT_UNEXPECTED_FILE`).
   - Fallback → `error.statusCode || 500` with `statusText: error.statusText || ERROR`, `data: null`.

---

## 16. Common Database Operations

1. **Pagination (`src/helpers/pagination.js`):**
   - `getPagination(query)`: defaults `page = 1`, `limit = 10` (clamped between `1` and `100`), computes `skip = (page - 1) * limit`.
   - `buildMeta({ page, limit, total })`: returns `{ page, limit, total, totalPages: Math.ceil(total / limit) }`.
2. **Parallel Query + Count:**
   ```js
   const [items, total] = await Promise.all([
     Model.find(filter).populate(...).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
     Model.countDocuments(filter),
   ]);
   ```
3. **Tenant-Scoped Single Record Operations:**
   - `Model.findOne({ _id: id, clinicId })`
   - `Model.findOneAndUpdate({ _id: id, clinicId }, data, { new: true, runValidators: true })`
   - `Model.findOneAndDelete({ _id: id, clinicId })`
4. **Search & Filtering:**
   - Exact equality filters for IDs/enums/booleans (`query.branch`, `query.status`, `query.isActive === "true"`).
   - Case-insensitive regex search on text fields (`{ $regex: query.search, $options: "i" }`), or `$or` across multiple fields; `appointment.service.js` escapes regex metacharacters and resolves matching related `Patient`/`Doctor` IDs first.
   - Date filtering uses UTC day boundaries (`Date.UTC(year, month, day, 0, 0, 0, 0)` to `23:59:59.999`).
5. **Sorting:**
   - Typically `{ createdAt: -1 }`, or domain-specific `{ date: 1, startTime: 1 }` / `{ visitDate: -1, createdAt: -1 }`.
6. **Population & Lean:**
   - Read queries (`find`, `findOne`) consistently use `.lean()` and project only needed populated fields (e.g., `.populate("branch", "name phone address")`).
   - Complex resources define dedicated `populate<Feature>(query)` helpers in `src/helpers/<feature>.helper.js`.
7. **Aggregations:**
   - Used in `dashboard.service.js`, `expense.service.js`, and `payment.helper.js` (`$match`, `$lookup`, `$unwind`, `$group`, `$sum`). Note: `mongoose.Types.ObjectId` must be explicitly constructed in `$match` inside `.aggregate()` because Mongoose does not auto-cast aggregation pipelines.

---

## 17. Naming and Coding Style

### Observed Conventions
- **Module System:** CommonJS (`require` / `module.exports`). Never ES modules (`import`/`export`).
- **Async Style:** `async/await` everywhere; `Promise.all(...)` for independent DB reads/validations.
- **File Naming:**
  - Models, helpers, validators, services, controllers: kebab-case with dot-separated layer suffix (`medical-records.service.js`, `tenantScope.middleware.js` — mostly kebab-case, occasional camelCase like `tenantScope` or `hasPermission`).
  - Routes: `<feature>.routes.js` or `<feature>.route.js`.
  - Utils: dot-separated lowercase (`app.error.js`, `http.status.js`, `generate.token.js`, `sensitive.fields.js`).
- **Function Naming:**
  - camelCase verbs + layer suffix: `createPatientController`, `createPatientService`.
  - Arrow functions (`const fn = async (...) => { ... }`) in controllers, services, and middlewares; `function` declarations occasionally in helpers/utils (`getPagination`, `sensitiveFields`, `calculateEndTime`).
- **Section Comments:** Banner comments using `//================== SECTION NAME` in controllers, services, validators, and `app.js`.
- **Exports:** Named object exports at the bottom of controllers, services, validators, and helpers (`module.exports = { ... }`); default single export for models, routers, and single-function utils/middlewares.
- **Defensive Copying:** Services copy `const data = { ...req.body }` before mutating/sanitizing fields and strip protected fields (`delete data.password`, `delete data.clinicId`, `delete data.isDeleted`).

---

## 18. Real Code Examples with Original File Paths

### Example 1: Router Registration & Middleware Chain (`src/routes/patient.routes.js`)
```js
const express = require("express");
const { createPatientValidator, updatePatientValidator, patientIdValidator } = require("../validators/patient.validator");
const { createPatientController, getAllPatientsController, getPatientByIdController, updatePatientController, deletePatientController } = require("../controller/patient.controller");
const upload = require("../middlewares/upload.middleware");
const validateMiddleware = require("../middlewares/validator");
const authenticate = require("../middlewares/authenticate");
const tenantScope = require("../middlewares/tenantScope.middleware");
const allowedTo = require("../middlewares/allowed.middleare");
const { ADMIN, RECEPTIONIST, DOCTOR, SUPERADMIN } = require("../utils/roles");

const router = express.Router();
router.use(authenticate);
router.use(tenantScope);

router
  .route("/")
  .post(
    allowedTo(ADMIN, RECEPTIONIST, DOCTOR, SUPERADMIN),
    upload.single("photo"),
    createPatientValidator,
    validateMiddleware,
    createPatientController,
  )
  .get(getAllPatientsController);
```

### Example 2: Thin Async Controller (`src/controller/patient.controller.js`)
```js
const asyncErrorWrapper = require("../middlewares/error.middleware");
const { createPatientService, getAllPatientsService } = require("../services/patient.service");
const { SUCCESS } = require("../utils/http.status");

const createPatientController = asyncErrorWrapper(async (req, res) => {
  const patient = await createPatientService(req);
  return res.status(201).json({ status: SUCCESS, data: patient });
});

const getAllPatientsController = asyncErrorWrapper(async (req, res) => {
  const { patients, meta } = await getAllPatientsService({
    ...req.query,
    clinicId: req.clinicId,
  });
  return res.status(200).json({ status: SUCCESS, data: patients, meta });
});
```

### Example 3: Service with Parallel Checks, AppError, and Pagination (`src/services/patient.service.js`)
```js
const [branchExists, existingPatient] = await Promise.all([
  Branch.findById(data.branch).select("_id").lean(),
  data.nationalId
    ? Patient.findOne({ nationalId: data.nationalId, clinicId: data.clinicId }).select("_id").lean()
    : Promise.resolve(null),
]);

if (!branchExists) {
  throw appError.createError(FAIL, "Branch not found", 404);
}
if (existingPatient) {
  throw appError.createError(FAIL, "Patient with this national ID already exists", 409);
}
```

### Example 4: Mongoose Schema with Compound Tenant Indexes (`src/models/patient.model.js`)
```js
const { Schema, model } = require("mongoose");

const patientSchema = new Schema(
  {
    clinicId: { type: Schema.Types.ObjectId, ref: "Clinic", required: [true, "Clinic Is Required"] },
    name: { type: String, required: [true, "Patient Name Is Required"], minLength: [2, "Name Must Be 2 Char At least"], trim: true },
    // ...
  },
  { timestamps: true },
);

patientSchema.index({ clinicId: 1, nationalId: 1 }, { unique: true, sparse: true });
patientSchema.index({ clinicId: 1, branch: 1, createdAt: -1 });

const Patient = model("Patient", patientSchema);
module.exports = Patient;
```

### Example 5: Validator Array (`src/validators/dashboard.validator.js`)
```js
const { query } = require("express-validator");

const dashboardQueryValidator = [
  query("month").optional().isInt({ min: 1, max: 12 }).withMessage("Month Must Be Between 1 And 12"),
  query("year").optional().isInt({ min: 2000, max: 2100 }).withMessage("Invalid Year"),
  query("branch").optional().isMongoId().withMessage("Invalid Branch Id"),
];

module.exports = { dashboardQueryValidator };
```

---

## 19. Rules for Future AI Agents

1. **Preserve CommonJS & Layering:** Always use `require`/`module.exports` and follow `Route → Validator → validateMiddleware → Controller → Service → Model/Helper`. Never put database queries in routes or validators, and never put HTTP response formatting (`res.json`) inside services.
2. **Use `asyncErrorWrapper` + `appError.createError`:** Never write manual `try/catch` blocks inside controllers just to forward errors; wrap controllers with `asyncErrorWrapper` (`src/middlewares/error.middleware.js`) and throw `appError.createError(FAIL, message, statusCode)` from services.
3. **Match API Response Envelopes:** Always return `{ status: SUCCESS, data }` (plus `meta` for paginated lists, and `message` where appropriate) using constants from `src/utils/http.status.js`.
4. **Always Validate Request Inputs Declaratively:** Every endpoint taking `body`, `param`, or `query` inputs must have an `express-validator` array in `src/validators/` paired with `validateMiddleware` (`src/middlewares/validator.js`).
5. **Respect Pagination & Projection Helpers:** Use `getPagination` and `buildMeta` from `src/helpers/pagination.js` for all list endpoints, use `.lean()` on read-only queries, and explicitly select populated fields.
6. **Protect Sensitive Fields:** Never return `password` or `__v` on user objects; use `sensitiveFields` (`src/utils/sensitive.fields.js`) and `select: false` on secret schema fields.
7. **Keep Tenant/Auth Middlewares Consistent:** If multi-tenancy is active, always apply `authenticate` before `tenantScope` at the top of the router and include the tenant key in all queries and compound indexes.
8. **Use `PATCH` for Updates:** Match the project convention of `PATCH /:id` for partial updates and `PATCH /:id/<action>` for state transitions.
9. **Register Static Routes Before `/:id`:** Always declare fixed paths (e.g., `/summary`, `/due`, `/me`) before `/:id` routes.
10. **Do Not Silently Change Architectural Patterns:** Follow these observed conventions unless explicitly asked to refactor.
