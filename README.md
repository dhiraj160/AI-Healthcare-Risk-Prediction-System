<div align="center">

# 🏥 AI CURE

---

### Explainable Multi-Disease Health Screening & Care Navigation Platform

**Full-Stack Clinical Decision Support — Next.js 16 • Flask • XGBoost • SHAP**

![License](https://img.shields.io/badge/License-MIT-4b5563?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-0ea5e9?style=flat-square&logo=react&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776ab?style=flat-square&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1.3-111827?style=flat-square&logo=flask)
![XGBoost](https://img.shields.io/badge/XGBoost-3.2.0-059669?style=flat-square)
![SHAP](https://img.shields.io/badge/SHAP-0.51.0-7c3aed?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47a248?style=flat-square&logo=mongodb&logoColor=white)

*Making early health-risk screening understandable, transparent, and honest — combining 6 trained disease models, plain-language SHAP explanations, patient-first PDF reports, emergency-aware AI chat, and global GPS hospital routing.*

[Architecture](#-system-architecture) • [Features](#-what-ai-cure-actually-does) • [ML Pipeline](#-machine-learning--scoring-pipeline) • [Ethical AI](#-ethical-ai--transparency-standards) • [Security](#-security--privacy-engineering) • [Setup](#-local-setup) • [Structure](#-project-structure)

</div>

---

## 💡 Why I Built AI CURE

Most student and demo healthcare apps stop at a single "you have X% risk" number, invent fake biomarkers, or wrap a hardcoded prompt around an LLM. **AI CURE** was built to fix that gap honestly:

- **One source of truth:** ML predictions come strictly from the Flask backend (`V4_SCORING_ENGINE`). The PDF generator, dashboard cards, and AI Copilot read that exact output—they never recalculate or invent scores.
- **Built for normal patients, not just ML engineers:** Technical SHAP attributions are translated into plain language so a patient can understand *which symptoms and durations* influenced their screening result.
- **No fake medical theater:** Every report is clearly marked **`AI Generated – Pending Clinical Review`**—no fictional doctors, no fake license numbers, no fabricated ISO/HIPAA certification badges, and no made-up lab readings.
- **Global from day one:** The hospital locator works anywhere in the world (India, UAE, USA, UK, etc.) using real browser GPS or city search, with real road routing rendered inside the app.

---

## 🏗️ System Architecture

```text
+--------------------------------------------------+         +--------------------------------------------------------+
|   Frontend (Client) - Next.js 16 / React 19      |         |             Admin & Model Management                   |
|  +---------------------------+  +-------------+  |         |  +-----------------------+  +-----------------------+  |
|  | Next.js UI & Dashboard    |  | Next.js API |  |         |  | Retrain Pipeline      |  | Dataset & Registry    |  |
|  | (Assessment, Results,     |<>| Layer       |  |         |  | (train_pipeline.py,   |  | (model_registry.py)   |  |
|  |  PDF Export, AI Copilot,  |  | /assessment |  |         |  |  hyperparameter tuner)|  |                       |  |
|  |  Leaflet Hospital Map)    |  | /chat       |  |         |  +-----------+-----------+  +-----------+-----------+  |
|  +-------------+-------------+  | /hospitals  |  |         +--------------|--------------------------|--------------+
|                | User Actions   | /route      |  |                        | Save / Update Model      | Update Dataset
|                v                +------+------+  |                        v (dashed)                 v (dashed)
|  +---------------------------+         |         |         +--------------------------------------------------------+
|  | User Input & GPS          |---------+         |         |                     Data Storage                       |
|  | (Demographics, Symptoms & |                   |         |  +-----------------------+  +-----------------------+  |
|  |  Duration, Lifestyle,     |                   |         |  | Serialized Models     |  | Health Datasets       |  |
|  |  Browser Geolocation)     |                   |         |  | (6x *_model.pkl &     |  | (6 Disease CSVs +     |  |
|  +---------------------------+                   |         |  |  *_meta.pkl)          |  |  symptoms_dataset.csv)|  |
+--------+-------------------------+---------------+         |  +-----------+-----------+  +-----------+-----------+  |
         ^ Display Results         | REST API Call           +--------------|--------------------------|--------------+
         | (Risk, SHAP, PDF, Map)  | (HTTPS)                                | Load Models              | Training Data
         |                         v                                        v                          v
+--------+-----------------------------------------+         +--------------------------------------------------------+
|          Backend (Server) - Flask (:5000)        |         |       Machine Learning Layer (V4_SCORING_ENGINE)       |
|  +--------------------------------------------+  |         |  +-----------------+   +-------------+   +----------+  |
|  | Flask Blueprints                           |  |  Return |  | 6 Disease       |-->| Hybrid Risk |-->| SHAP     |  |
|  | (prediction, chatbot, report, auth, admin) |<-----------+  | Classifiers     |   | Engine      |   | Explainer|  |
|  +---------------------+----------------------+  | Results |  | (Diabetes,      |   | (Low / Mod  |   | (Feature |  |
|                        v                         |         |  |  Heart, Hyper-  |   |  / High)    |   |  Drivers)|  |
|  +--------------------------------------------+  |         |  |  tension, Kidney|   +------+------+   +----------+  |
|  | Validation, Rate Limiter & JWT / OAuth     |  |         |  |  Liver, Obesity)|          |                        |
|  +---------------------+----------------------+  |         |  +-----------------+          v                        |
|                        v                         |         |  +--------------------------------------------------+  |
|  +--------------------------------------------+  |         |  | Clinical Services                                |  |
|  | Symptom Router & Mapper                    |  |         |  | (Recommendations, Reports, AI Copilot)           |  |
|  | (symptom_router.py, symptom_mapper.py)     |  |         |  +------------------------+-------------------------+  |
|  +---------------------+----------------------+  |         +---------------------------|----------------------------+
|                        v                         |                                     | Store Results & History
|  +--------------------------------------------+  |                                     v
|  | Feature Processor                          |  |         +--------------------------------------------------------+
|  | (Encoding, Scaling, Validation)            |  |         |      Database (MongoDB Atlas - healthcare_ai)          |
|  +---------------------+----------------------+  |         |  +--------------------------------------------------+  |
|                        v                         |         |  | MongoDB Collections                              |  |
|  +--------------------------------------------+  |  Send   |  | (Users, Prediction History, Clinical Reports,    |  |
|  | Model Loader (Preloaded 6 .pkl Models)     |----------->|  |  System Logs)                                    |  |
|  +--------------------------------------------+  | Features|  +--------------------------------------------------+  |
+--------------------------------------------------+         +--------------------------------------------------------+

+--------------------------------------------------+
|                  External APIs                   |
|  +-------------+   +--------------------------+  |
|  | Gemini LLM  |   | OpenStreetMap Overpass,  |  |
|  | (Copilot)   |   | Nominatim, Open-Meteo &  |  |
|  +-------------+   | OSRM (Global Hospitals & |  |
|                    | In-App Road Routing)     |  |
|                    +--------------------------+  |
+--------------------------------------------------+
         ^  API Requests / Responses  ^
         +----------------------------+ (Connected to Next.js API Layer)
```

*Figure 1. Architecture of the AI CURE Multi-Disease Risk Prediction & Care Navigation System*

### How Data Moves Through the App

1. **Assessment → Prediction → Report → PDF**
   - Patient completes the 4-step wizard at `/assessment` (**Profile** → **Lifestyle** → **Symptoms & Duration in days** → **Review**).
   - `POST /api/assessment` sends the payload to the Flask backend (`backend/api/prediction_routes.py`).
   - `symptom_router.py`, `symptom_mapper.py`, and `feature_processor.py` turn raw inputs into validated feature vectors.
   - `model_loader.py` serves the 6 preloaded `.pkl` models to `predictor.py`, which runs inference alongside `risk_engine.py` and `shap_explainer.py`.
   - `recordAssessmentCompletion()` (`lib/health-store.ts`) saves **that specific assessment's** `patientName`, `patientAge`, `patientGender`, `patientHeightCm`, `patientWeightKg`, symptoms, scores, and SHAP drivers—so testing a different patient's age/height/weight never gets overwritten by the registered profile.
   - Both `/assessment/results` and Dashboard **Clinical Reports & History** display those exact values and export a **2-page A4 PDF** (`lib/pdf-report-generator.ts`).

2. **Global Hospital Discovery → In-App Road Routing**
   - `HospitalLocatorView` reads high-accuracy browser GPS (`navigator.geolocation`) or any searched city/country.
   - `GET /api/hospitals` geocodes via **Open-Meteo** (with **Nominatim** fallback), pulls up to **400** nearby hospitals, medical centers, and clinics across multiple **OpenStreetMap Overpass** mirrors + Nominatim bounded search, deduplicates by proximity, sorts by exact Haversine distance, and classifies **Multispecialty Centers** (all 6 diseases) vs condition-specific hospitals.
   - Clicking **Show Route** calls `GET /api/route` (**OSRM**), drawing the road-following polyline and turn-by-turn street instructions directly inside the **Leaflet** map—no forced redirect to Google Maps.

3. **Emergency-First AI Health Copilot**
   - Messages first pass through a compiled red-flag regex triage filter (`backend/api/chatbot_routes.py`) covering chest pain, heart attack, shortness of breath, stroke signs, severe bleeding, anaphylaxis, coughing blood, blue lips, and self-harm.
   - If triggered, the assistant immediately returns an emergency action alert directing the user to local emergency services (`911 / 112 / Local ER`) instead of calling the LLM.
   - Otherwise, the assistant answers using the Gemini API grounded in the patient's latest assessment context without overriding ML risk scores.

---

## ✨ What AI CURE Actually Does

| Module | Highlights |
|---|---|
| 🩺 **6-Disease Screening** | Screens **Diabetes**, **Heart Disease**, **Hypertension**, **Kidney Disease**, **Liver Disease**, and **Obesity** across 28+ symptom-duration inputs, lifestyle factors, and demographics. |
| 🔍 **Plain-Language SHAP** | Uses thread-safe cached `TreeExplainer` (`tree_path_dependent`) with `LinearExplainer` / `KernelExplainer` fallbacks, mapped into readable patient factors. |
| 📄 **2-Page Clinical PDF** | Clean navy/teal A4 report via `jsPDF`: Patient Info (`Name`, `Age/Gender`, `Height`, `Weight`, `BMI`), Assessment Summary, Disease Risk Bars, Patient Overview, Recommendations, Doctor Discussion Summary, Model Info, and Medical Disclaimer. |
| 💬 **AI Health Copilot** | Conversational assistant aware of the patient's latest screening report, with emergency red-flag triage and bounded thread-safe session memory. |
| 📍 **Global Hospital Locator** | Key-free global search & GPS detection, multispecialty + per-disease badges, Roadmap / Satellite / Terrain Leaflet layers, and live OSRM turn-by-turn road routing inline. |
| 🧾 **Health History & Passport** | Tracks historical assessments separately (each keeps its own patient name, age, height, weight, and risk output) and supports Google OAuth + profile completion. |

---

## 🤖 Machine Learning & Scoring Pipeline

### Models, Libraries & Training Techniques

- **Primary Classifier:** **XGBoost (`xgboost==3.2.0`, `XGBClassifier`)** trained per disease in `backend/ml/train_model.py`.
- **Secondary Baseline Pipeline:** **RandomForest (`RandomForestClassifier`)** in `backend/ml/train_pipeline.py`.
- **Hyperparameter Optimization:** **Optuna (`optuna==4.8.0`)** tuned on **Stratified K-Fold Cross-Validation** optimizing **recall** (`ml/hyperparameter_tuner.py`) to prioritize catching potential risk cases.
- **Class Imbalance Handling:** **SMOTE (`imblearn.over_sampling.SMOTE`)** enabled for binary disease datasets (`diabetes`, `heart`, `kidney`, `liver`, `hypertension`).
- **Per-Disease Decision Thresholds:** Lowered thresholds tuned for screening sensitivity rather than naive `0.50` cutoffs (`diabetes: 0.35`, `heart: 0.38`, `kidney: 0.38`, `liver: 0.38`, `hypertension: 0.40`, `obesity: 0.50` multiclass).
- **Hybrid Symptom-Duration Risk Engine (`V4_SCORING_ENGINE`):** Weighted rule engine (`ml/risk_engine.py`) with sigmoid normalization combining symptom presence and duration in days.
- **Ensemble Support:** `ml/ensemble_engine.py` supports soft voting, weighted voting, and max-confidence inference strategies.
- **Explainability:** **SHAP (`shap==0.51.0`)** with locked lazy explainer caching (`ml/shap_explainer.py`).

### Honest Recorded Model Accuracies (`backend/metrics.json`)

> We publish the **actual** metrics produced by our repository's `metrics.json`—including weaker models—rather than cherry-picking or inflating numbers.

| Condition | Recorded Accuracy | Task Type | SMOTE | Configured Threshold |
|---|---:|---|---|---:|
| **Kidney Disease** | `99.98%` | Binary | Yes | `0.38` |
| **Liver Disease** | `98.45%` | Binary | Yes | `0.38` |
| **Hypertension** | `85.70%` | Binary | Yes | `0.40` |
| **Diabetes** | `71.34%` | Binary | Yes | `0.35` |
| **Heart Disease** | `67.50%` | Binary | Yes | `0.38` |
| **Obesity** | `67.45%` | Multiclass | No | `0.50` |

*Note: High benchmark accuracy on curated CSV datasets (e.g., Kidney/Liver) does **not** guarantee equivalent real-world clinical accuracy. Screening results must always be verified by a qualified clinician and laboratory tests.*

---

## ⚖️ Ethical AI & Transparency Standards

Healthcare AI carries real responsibility. These guardrails are enforced directly in the codebase:

1. **No Fabricated Clinical Claims:** Removed fictional physician names, fake NPI/board IDs, fake digital signatures, and unverified regulatory/compliance badges (e.g., ISO-13485, HIPAA Zero-Knowledge claims).
2. **Clear Status Labeling:** Reports explicitly carry the status **`AI Generated – Pending Clinical Review`** and state when prediction data is unavailable instead of defaulting to "Low Risk".
3. **No Invented Biomarkers:** Lab measurements (eGFR, HbA1c, SpO2, hs-CRP, blood pressure) are never fabricated as observed vitals; only patient-provided inputs and actual model outputs appear.
4. **Risk ≠ Diagnosis:** UI, reports, and Copilot prompts clearly distinguish *predicted screening risk* from a *confirmed medical diagnosis* and avoid prescribing medications, supplements, or rigid treatment plans.
5. **Emergency Safety First:** Hardcoded deterministic red-flag triage executes *before* any LLM call for life-threatening symptom keywords.
6. **Honest Limitations:** Moderate accuracies on Heart (`67.5%`) and Obesity (`67.45%`) are openly documented so users understand model uncertainty.

---

## 🛡️ Security & Privacy Engineering

| Area | Control Implemented | Source |
|---|---|---|
| **Authentication** | `bcrypt==5.0.0` password hashing, `PyJWT==2.11.0` tokens, Google OAuth flow, and Cloudflare Turnstile verification | `backend/auth/`, `frontend/frontend/lib/turnstile.ts` |
| **HTTP Security Headers** | `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy: geolocation=(self)`, HSTS, `Cross-Origin-Opener-Policy: same-origin` | `frontend/frontend/next.config.mjs` |
| **XSS Protection** | External OpenStreetMap facility names are rendered via text-only DOM `<span>` nodes (`textContent`) inside Leaflet tooltips instead of HTML strings | `components/dashboard/hospital-route-map.tsx` |
| **Input Bounds** | Strict coordinate validation (`lat -90..90`, `lng -180..180`) on `/api/route`, 120-char query cap on `/api/hospitals`, 2000-char caps on chatbot message/context | `app/api/route/route.ts`, `app/api/hospitals/route.ts`, `backend/api/chatbot_routes.py` |
| **Rate Limiting** | Sliding-window IP rate limiters on both Next.js routes (`30 req/min` hospitals, `60 req/min` routing) and Flask endpoints | `lib/rate-limiter.ts`, `backend/utils/rate_limiter.py` |
| **Memory Safety** | Thread-safe bounded `OrderedDict` session store (`MAX_CACHED_USERS = 1000`, `MAX_HISTORY_MESSAGES = 20`) in chatbot backend | `backend/api/chatbot_routes.py` |
| **Secret Isolation** | `.env`, `backend/.env`, `frontend/frontend/.env.local`, `.venv/`, `node_modules/`, `.next/`, and runtime logs are excluded via `.gitignore`; **no Google Maps API key is required or stored** | `.gitignore`, `frontend/frontend/.gitignore` |
| **Dependency Health** | Production frontend audit verified clean (`npm audit --omit=dev` → `0` vulnerabilities) | `frontend/frontend/package.json` |

---

## 🛠️ Tech Stack

- **Frontend:** Next.js `16.5.3` (App Router), React `19`, TypeScript `5.7.3`, Tailwind CSS `4.2.0`, Motion `12.42.2`, Lucide Icons, Leaflet, jsPDF `4.2.1`, html2canvas `1.4.1`, QRCode `1.5.4`
- **Backend:** Python `3.10+`, Flask `3.1.3`, Flask-CORS `6.0.2`, Gunicorn `25.1.0`, PyMongo `4.16.0`, dnspython `2.8.0`, PyJWT `2.11.0`, bcrypt `5.0.0`, ReportLab `4.4.10`, python-dotenv `1.2.2`
- **ML & Data:** XGBoost `3.2.0`, scikit-learn `1.8.0`, Optuna `4.8.0`, SHAP `0.51.0`, imbalanced-learn (SMOTE), pandas `3.0.1`, numpy `2.4.2`, joblib `1.5.3`, matplotlib `3.10.8`, seaborn `0.13.2`
- **Database:** MongoDB Atlas (`healthcare_ai`)
- **External APIs:** Google Gemini API (Copilot), Open-Meteo Geocoding, OpenStreetMap Overpass & Nominatim, OSRM Routing (all map/routing services are API-key-free)
- **Deployment Config:** Docker (`backend/DockerFile`), Nginx reverse proxy (`backend/nginx/nginx.conf`, `docker-compose.yml`)

---

## 🚀 Local Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 20+** and `npm`
- **MongoDB Atlas** URI (or local MongoDB instance)

### 1. Backend Setup (`http://127.0.0.1:5000`)

```powershell
cd Ai-Healthcareproject-1/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `Ai-Healthcareproject-1/backend/.env` (**never commit this file**):

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/healthcare_ai?retryWrites=true&w=majority
JWT_SECRET_KEY=<your-strong-random-secret>
GEMINI_API_KEY=<your-gemini-api-key>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://127.0.0.1:5000/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

Start the Flask server:

```powershell
python app.py
```

### 2. Frontend Setup (`http://localhost:3000`)

```powershell
cd Ai-Healthcareproject-1/frontend/frontend
npm install
```

Create `Ai-Healthcareproject-1/frontend/frontend/.env.local` (refer to `.env.example`):

```env
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:5000
GEMINI_API_KEY=<your-gemini-api-key>
```

Start the Next.js dev server:

```powershell
npm run dev
```

### 3. Application Routes

| Route | Description |
|---|---|
| `/` | Landing page & platform overview |
| `/auth` | Sign in, register & Google OAuth |
| `/dashboard` | Health Score, Risk Overview, Hospital Locator, Clinical Reports & History, AI Copilot |
| `/assessment` | 4-step clinical intake wizard (editable patient name, age, height, weight) |
| `/assessment/results` | Prediction breakdown, SHAP explanations & 2-page PDF download |
| `/privacy` / `/terms` | Privacy & Terms documentation |

---

## 📁 Project Structure

```text
Ai-Healthcare (3)/
├── README.md
├── docs/
│   └── architecture.png
└── Ai-Healthcareproject-1/
    ├── .gitignore
    │
    ├── backend/
    │   ├── .dockerignore
    │   ├── .env                         # (gitignored)
    │   ├── DockerFile
    │   ├── app.py
    │   ├── config.py
    │   ├── metrics.json
    │   ├── requirements.txt
    │   ├── setup_env.ps1
    │   │
    │   ├── api/
    │   │   ├── __init__.py
    │   │   ├── admin_routes.py
    │   │   ├── chatbot_routes.py
    │   │   ├── dashboard.py
    │   │   ├── monitoring_routes.py
    │   │   ├── prediction_routes.py
    │   │   └── report_routes.py
    │   │
    │   ├── auth/
    │   │   ├── auth_routes.py
    │   │   └── auth_utils.py
    │   │
    │   ├── database/
    │   │   └── database.py
    │   │
    │   ├── dataset/
    │   │   ├── Diabetes_train.csv / Diabetes_test.csv
    │   │   ├── Heart_train.csv / Heart_test.csv
    │   │   ├── Hypertension_train.csv / Hypertension_test.csv
    │   │   ├── Kidney_train.csv / Kidney_test.csv
    │   │   ├── Liver_train.csv / Liver_test.csv
    │   │   ├── Obesity_train.csv / Obesity_test.csv
    │   │   └── symptoms_dataset.csv
    │   │
    │   ├── logs/
    │   │   └── ai_healthcare.log        # (gitignored)
    │   │
    │   ├── ml/
    │   │   ├── __init__.py
    │   │   ├── ensemble_engine.py
    │   │   ├── experiment_tracker.py
    │   │   ├── feature_processor.py
    │   │   ├── generate_metrics.py
    │   │   ├── hyperparameter_tuner.py
    │   │   ├── model_loader.py
    │   │   ├── model_monitor.py
    │   │   ├── model_registry.py
    │   │   ├── predictor.py
    │   │   ├── risk_engine.py
    │   │   ├── shap_explainer.py
    │   │   ├── symptom_analyzer.py
    │   │   ├── symptom_mapper.py
    │   │   ├── symptom_router.py
    │   │   ├── train_model.py
    │   │   ├── train_pipeline.py
    │   │   ├── logs/
    │   │   │   └── ai_healthcare.log
    │   │   ├── models/
    │   │   │   ├── diabetes_model.pkl / diabetes_meta.pkl / diabetes_confusion.png / diabetes_features.png
    │   │   │   ├── heart_model.pkl / heart_meta.pkl / heart_confusion.png / heart_features.png
    │   │   │   ├── hypertension_model.pkl / hypertension_meta.pkl / hypertension_confusion.png / hypertension_features.png
    │   │   │   ├── kidney_model.pkl / kidney_meta.pkl / kidney_confusion.png / kidney_features.png
    │   │   │   ├── liver_model.pkl / liver_meta.pkl / liver_confusion.png / liver_features.png
    │   │   │   └── obesity_model.pkl / obesity_meta.pkl / obesity_confusion.png / obesity_features.png
    │   │   └── services/
    │   │       ├── __init__.py
    │   │       ├── cache_service.py
    │   │       ├── chatbot_service.py
    │   │       ├── dashboard_service.py
    │   │       ├── doctor_referral_service.py
    │   │       ├── health_analytics_service.py
    │   │       ├── medical_report.py
    │   │       ├── medical_report_service.py
    │   │       ├── monitoring_service.py
    │   │       ├── prediction_service.py
    │   │       ├── recommendation_service.py
    │   │       ├── report_service.py
    │   │       └── timeline_service.py
    │   │
    │   ├── nginx/
    │   │   ├── docker-compose.yml
    │   │   └── nginx.conf
    │   │
    │   └── utils/
    │       ├── __init__.py
    │       ├── logger.py
    │       ├── rate_limiter.py
    │       └── validators.py
    │
    └── frontend/frontend/
        ├── .env.example
        ├── .env.local                   # (gitignored)
        ├── .gitignore
        ├── AGENTS.md
        ├── components.json
        ├── next-env.d.ts
        ├── next.config.mjs
        ├── package.json
        ├── package-lock.json
        ├── pnpm-lock.yaml
        ├── postcss.config.mjs
        ├── skills-lock.json
        ├── tsconfig.json
        ├── tsconfig.tsbuildinfo
        ├── full.png / hero.png / s1.png / s2.png / s3.png
        │
        ├── app/
        │   ├── globals.css
        │   ├── layout.tsx
        │   ├── page.tsx
        │   ├── auth/page.tsx
        │   ├── dashboard/page.tsx
        │   ├── privacy/page.tsx
        │   ├── terms/page.tsx
        │   ├── assessment/
        │   │   ├── page.tsx
        │   │   └── results/page.tsx
        │   └── api/
        │       ├── assessment/route.ts
        │       ├── backend-status/route.ts
        │       ├── chat/route.ts
        │       ├── hospitals/route.ts
        │       ├── route/route.ts
        │       └── auth/
        │           ├── login/route.ts
        │           ├── logout/route.ts
        │           └── profile/route.ts
        │
        ├── components/
        │   ├── agentation-provider.tsx
        │   ├── ai-copilot.tsx
        │   ├── animated-counter.tsx
        │   ├── assessment-preview.tsx
        │   ├── command-palette.tsx
        │   ├── cta-section.tsx
        │   ├── feature-grid.tsx
        │   ├── health-core.tsx
        │   ├── hero-section.tsx
        │   ├── insights-row.tsx
        │   ├── passport-timeline.tsx
        │   ├── primitives.tsx
        │   ├── radial-gauge.tsx
        │   ├── shap-showcase.tsx
        │   ├── site-footer.tsx
        │   ├── site-header.tsx
        │   ├── trust-center.tsx
        │   ├── understanding-flow.tsx
        │   ├── auth/
        │   │   ├── ai-engine-visual.tsx
        │   │   ├── auth-panel.tsx
        │   │   └── turnstile-widget.tsx
        │   ├── dashboard/
        │   │   ├── ai-health-copilot-view.tsx
        │   │   ├── clinical-reports-view.tsx
        │   │   ├── dashboard-header.tsx
        │   │   ├── dashboard-sidebar.tsx
        │   │   ├── disease-prediction-view.tsx
        │   │   ├── expanded-card-modal.tsx
        │   │   ├── glass-card-3d.tsx
        │   │   ├── health-risk-overview.tsx
        │   │   ├── health-tip.tsx
        │   │   ├── health-trends-chart.tsx
        │   │   ├── hospital-locator-view.tsx
        │   │   ├── hospital-route-map.tsx
        │   │   ├── metric-cards.tsx
        │   │   ├── profile-completion-modal.tsx
        │   │   ├── profile-passport-view.tsx
        │   │   ├── quick-actions.tsx
        │   │   └── recent-reports.tsx
        │   └── ui/
        │       └── button.tsx
        │
        ├── lib/
        │   ├── api-client.ts
        │   ├── health-store.ts
        │   ├── motion.ts
        │   ├── pdf-report-generator.ts
        │   ├── rate-limiter.ts
        │   ├── turnstile.ts
        │   ├── user-profile.ts
        │   └── utils.ts
        │
        └── public/
            ├── apple-icon.png
            ├── earth-glow.png
            ├── icon.svg
            ├── icon-dark-32x32.png
            ├── icon-light-32x32.png
            ├── placeholder.jpg
            ├── placeholder.svg
            ├── placeholder-logo.png
            ├── placeholder-logo.svg
            └── placeholder-user.jpg
```

---

## ⚠️ Medical Disclaimer

This software provides **AI-assisted health screening and informational decision support** based solely on user-supplied inputs. It is **not** a confirmed medical diagnosis, does not replace clinical examination or laboratory testing, and must not be used to delay emergency care. In a medical emergency, contact your local emergency services immediately.
