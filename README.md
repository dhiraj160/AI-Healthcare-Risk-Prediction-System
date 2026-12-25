# 🏥 AI CURE — Clinical Risk Screening & Care Navigation Platform

**AI CURE** is a full-stack health-screening platform pairing a **Next.js 16 (React 19 + TypeScript)** frontend with a **Flask + scikit-learn + SHAP** backend. It takes patient demographics, lifestyle signals, and symptom durations, runs multi-disease risk inference across **6 chronic conditions**, explains predictions with **SHAP feature attributions**, generates **2-page patient-friendly PDF screening reports**, grounds an **AI Health Copilot** in the patient's actual report data, and locates **nearest condition-matched & multispecialty hospitals worldwide** with live in-app road routing.

---

## ✨ Core Capabilities

- 🧠 **6-Disease ML Risk Pipeline:** Preloaded models for **Diabetes**, **Heart Disease**, **Hypertension**, **Kidney Disease**, **Liver Disease**, and **Obesity** (`backend/ml/models/*.pkl`) with unified risk scoring and symptom routing.
- 🔍 **SHAP Explainability:** Maps model feature contributions into plain-English clinical factors so patients understand *what* drove their screening score without raw ML jargon.
- 📄 **2-Page Clinical PDF Reports (`jsPDF`):** Client-side A4 PDF generator (`lib/pdf-report-generator.ts`) preserving per-assessment patient name, age, gender, height, weight, BMI, predicted condition, risk visualization bars, reported symptom durations, recommendations, doctor summary, and medical disclaimer.
- 💬 **Report-Aware AI Health Copilot:** Conversational assistant (`POST /api/chat`) that reads the patient's latest assessment & stored reports to answer follow-up questions and includes emergency red-flag triage.
- 📍 **Global GPS Hospital Locator & In-App OSRM Routing:**
  - Works worldwide via browser GPS (`navigator.geolocation`) or any searched city/country (`GET /api/hospitals`).
  - Queries **OpenStreetMap Overpass** (multi-mirror fallback, 400-element scan) + **Nominatim** + **Open-Meteo Geocoding**, deduplicates by proximity, and sorts by exact Haversine distance.
  - Classifies **Multispecialty Hospitals** (treating all 6 conditions) alongside condition-specific centers.
  - Renders an interactive **Leaflet** map (`Roadmap` / `Satellite` / `Terrain`) and **OSRM** road-following route polylines + turn-by-turn street steps (`GET /api/route`) directly inside the dashboard—no external redirect required.
- 🔐 **Auth, Health Passport & Security Hardening:** JWT auth + Google OAuth flow, Cloudflare Turnstile support, per-route rate limiting, strict HTTP security headers, and `.env` isolation.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    U["👤 Patient Browser<br/>(Next.js 16 + React 19)"] -->|"Step 1-4 Assessment"| API_A["/api/assessment<br/>(Next.js Route)"]
    U -->|"Copilot Chat"| API_C["/api/chat<br/>(Next.js Route)"]
    U -->|"GPS / City Query"| API_H["/api/hospitals<br/>(Rate-Limited)"]
    U -->|"Route Request"| API_R["/api/route<br/>(Bounds-Checked)"]

    API_A -->|"POST /api/predict"| FLASK["🐍 Flask ML Engine<br/>(app.py :5000)"]
    FLASK --> ML["🤖 6 scikit-learn Models<br/>+ SHAP + Risk Engine"]
    FLASK --> MONGO[("🍃 MongoDB Atlas<br/>healthcare_ai")]

    API_C -->|"LLM Inference"| GEMINI["✨ Gemini API"]
    API_H -->|"Geocode + POIs"| OSM["🗺️ Open-Meteo / Nominatim<br/>+ Overpass Mirrors"]
    API_R -->|"Driving Geometry & Steps"| OSRM["🛣️ OSRM Router"]

    U -->|"Client-Side Persist"| STORE["💾 Health Store<br/>+ User Profile"]
    STORE -->|"Export A4 Report"| PDF["📄 jsPDF 2-Page<br/>Clinical Report"]
```

---

## 🔄 End-to-End Workflows

### 1. Disease Assessment → Report → PDF Flow
1. Patient completes the 4-step wizard at `/assessment` (**Profile** → **Lifestyle** → **Symptoms & Duration** → **Review**).
2. `POST /api/assessment` forwards the structured payload to the Flask ML backend (`flask-ml-engine`).
3. The backend runs the relevant disease model(s), computes risk score, risk tier (`Low` / `Moderate` / `High`), and SHAP explanations.
4. `recordAssessmentCompletion()` (`lib/health-store.ts`) saves the assessment's exact `patientName`, `patientAge`, `patientGender`, `patientHeightCm`, `patientWeightKg`, symptoms, predictions, and recommendations—keeping each historical assessment's own measurements intact even if the user tests different ages/heights/weights.
5. Both `/assessment/results` and Dashboard **Clinical Reports & History** render the record and export the 2-page PDF via `downloadClinicalReportPdf()`.

### 2. Global Hospital Discovery & In-App Routing Flow
1. On load, `HospitalLocatorView` requests high-accuracy browser GPS (`navigator.geolocation`) or accepts any global city/country search.
2. `GET /api/hospitals` resolves coordinates, fetches up to 400 nearby hospitals/clinics/medical centers across Overpass mirrors + Nominatim, classifies multispecialty & disease capabilities, and returns the nearest facilities sorted by Haversine distance.
3. Clicking **Show Route** on any hospital card calls `GET /api/route`, which fetches real road geometry and street-by-street instructions from OSRM and draws the route directly on the embedded Leaflet map.

---

## 🛡️ Security Controls Built In

| Layer | Control Implemented | Location |
|---|---|---|
| **HTTP Headers** | Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy: geolocation=(self)`, HSTS, COOP | `frontend/frontend/next.config.mjs` |
| **XSS Prevention** | Text-only DOM `<span>` tooltips in Leaflet markers (prevents HTML/script injection from third-party OSM facility names) | `components/dashboard/hospital-route-map.tsx` |
| **Input Validation** | Latitude (`-90..90`) & longitude (`-180..180`) bounds check on `/api/route`; 120-char cap on `/api/hospitals` location queries | `app/api/route/route.ts`, `app/api/hospitals/route.ts` |
| **Rate Limiting** | Sliding-window IP rate limiter on Next.js API routes (`30 req/min` hospitals, `60 req/min` routing) + Flask limiter | `lib/rate-limiter.ts`, `backend/utils/rate_limiter.py` |
| **Secrets Hygiene** | `.gitignore` blocks `.env`, `backend/.env`, `frontend/frontend/.env.local`, `.venv/`, `node_modules/`, `.next/`, and runtime logs | `.gitignore`, `frontend/frontend/.gitignore` |

---

## 📁 Repository Layout

```text
Ai-Healthcareproject-1/
├── backend/
│   ├── app.py                        # Flask app entry, model preload & blueprint registration
│   ├── config.py                     # Environment & OAuth configuration
│   ├── api/
│   │   ├── prediction_routes.py      # /api ML prediction endpoints
│   │   ├── chatbot_routes.py         # Clinical AI assistant & emergency triage
│   │   ├── report_routes.py          # Report persistence endpoints
│   │   ├── dashboard.py              # Dashboard summary endpoints
│   │   └── monitoring_routes.py      # Health & model monitoring
│   ├── auth/                         # JWT & Google OAuth handlers
│   ├── database/                     # MongoDB Atlas connection & collections
│   ├── ml/                           # Models (.pkl), risk_engine, shap_explainer, symptom_router
│   └── requirements.txt
└── frontend/frontend/
    ├── app/
    │   ├── page.tsx                  # Landing page
    │   ├── auth/page.tsx             # Login / Register / Google Sign-In
    │   ├── dashboard/page.tsx        # Main patient workspace
    │   ├── assessment/               # 4-step assessment wizard & /results
    │   └── api/                      # assessment, chat, hospitals, route, auth, backend-status
    ├── components/dashboard/         # HospitalLocatorView, HospitalRouteMap, ClinicalReportsView, Copilot
    ├── lib/                          # health-store, pdf-report-generator, user-profile, rate-limiter
    └── package.json
```

---

## 🚀 Local Development Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 20+** & `npm`
- **MongoDB Atlas** cluster URI (or local MongoDB)

### 1. Start the Flask Backend (`:5000`)

```powershell
cd Ai-Healthcareproject-1/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `Ai-Healthcareproject-1/backend/.env`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/healthcare_ai?retryWrites=true&w=majority
JWT_SECRET_KEY=<your-strong-random-secret>
GEMINI_API_KEY=<your-gemini-api-key>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://127.0.0.1:5000/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

Run the backend:

```powershell
python app.py
```

### 2. Start the Next.js Frontend (`:3000`)

```powershell
cd Ai-Healthcareproject-1/frontend/frontend
npm install
```

Create `Ai-Healthcareproject-1/frontend/frontend/.env.local` (see `.env.example`):

```env
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:5000
GEMINI_API_KEY=<your-gemini-api-key>
```

Run the frontend:

```powershell
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## 🩺 Key Application Routes

| URL | Purpose |
|---|---|
| `/` | Landing page & platform overview |
| `/auth` | Sign in / Sign up / Google OAuth |
| `/dashboard` | Health Score, Risk Overview, Hospital Locator, Clinical Reports & History, AI Copilot |
| `/assessment` | 4-step clinical & lifestyle screening wizard |
| `/assessment/results` | Prediction breakdown, SHAP drivers & instant PDF export |

---

## ⚠️ Medical Disclaimer

AI CURE provides **AI-assisted health screening and informational decision support** based on patient-supplied inputs. It is **not** a confirmed medical diagnosis and does not replace evaluation, testing, or treatment by a licensed healthcare professional. In a medical emergency, contact local emergency services immediately.
