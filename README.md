<div align="center">

# 🏥 AI CURE

---

### Explainable Multi-Disease Health Screening Prototype

**Next.js 16 • Flask • XGBoost • SHAP • MongoDB Atlas**

![License](https://img.shields.io/badge/License-MIT-4b5563?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-0ea5e9?style=flat-square&logo=react&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776ab?style=flat-square&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1.3-111827?style=flat-square&logo=flask)
![XGBoost](https://img.shields.io/badge/XGBoost-3.2.0-059669?style=flat-square)
![SHAP](https://img.shields.io/badge/SHAP-0.51.0-7c3aed?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47a248?style=flat-square&logo=mongodb&logoColor=white)

*A full-stack health-screening prototype covering 6 conditions with SHAP explanations, per-assessment PDF reports, emergency-checked AI chat, and global hospital routing.*

[Architecture](#-architecture) • [ML & Scoring](#-ml-pipeline--hybrid-scoring) • [Install](#-installation) • [How to Use](#-how-to-use) • [Privacy & Security](#-privacy-security--limitations) • [Structure](#-project-structure)

</div>

---

## 📌 What It Does

- **6-Disease Screening:** Evaluates **Diabetes**, **Heart Disease**, **Hypertension**, **Kidney Disease**, **Liver Disease**, and **Obesity** using demographics, lifestyle fields, and 28+ symptom-duration inputs (`days`).
- **SHAP Explanations:** Translates `shap.TreeExplainer` attributions (`LinearExplainer` / `KernelExplainer` fallback) into plain-language factors.
- **2-Page A4 PDF Reports (`jsPDF`):** Exports each assessment's own patient name, age, gender, height, weight, BMI, risk tier, symptom durations, recommendations, and doctor discussion summary. Reports contain **no** physician names, signatures, lab measurements, or compliance badges, and are labeled `AI Generated – Pending Clinical Review`.
- **AI Health Copilot:** Answers follow-up questions grounded in the latest assessment via Google's Gemini API, with a deterministic regex check for life-threatening keywords executed before calling the LLM.
- **Global Hospital Locator:** Uses browser GPS (`navigator.geolocation`) or city/country search (`GET /api/hospitals` via Open-Meteo, Nominatim, and OpenStreetMap Overpass mirrors), classifies multispecialty vs. condition-specific centers, and renders **in-app road routing** via **Leaflet + OSRM** (`GET /api/route`) with no Google Maps API key required.

---

## 🏗️ Architecture

```text
+--------------------------------------------------+         +--------------------------------------------------------+
|   Frontend (Client) - Next.js 16 / React 19      |         |             Admin & Model Management                   |
|  +---------------------------+  +-------------+  |         |  +-----------------------+  +-----------------------+  |
|  | Next.js UI & Dashboard    |  | Next.js API |  |         |  | Retrain Pipeline      |  | Dataset & Registry    |  |
|  | (Assessment, Results,     |<>| Layer       |  |         |  | (train_model.py,      |  | (model_registry.py)   |  |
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

*Note: In the backend, `backend/ml/train_model.py` (XGBoost + Optuna + SMOTE) produces the deployed `*_model.pkl` and `*_meta.pkl` artifacts. `backend/ml/train_pipeline.py` is an older RandomForest baseline script kept in the repo and is not used by the live server.*

---

## 🤖 ML Pipeline & Hybrid Scoring

### How the Rule Engine and XGBoost Combine (`backend/ml/predictor.py`)

Predictions use a **hybrid weighted fusion** (`fuse(rule_risk, model_prob)`), so symptom duration dominates when strong clinical symptoms are reported while the ML model contributes more on ambiguous low-signal inputs:

| Rule Risk (`risk_engine.py`) | Final Score Formula | Fallback if Model Unavailable |
|---|---|---|
| `rule_risk >= 0.85` | `0.95 * rule_risk + 0.05 * model_prob` | `rule_risk` |
| `0.55 <= rule_risk < 0.85` | `0.85 * rule_risk + 0.15 * model_prob` | `rule_risk` |
| `rule_risk < 0.55` | `0.75 * rule_risk + 0.25 * model_prob` | `rule_risk` |

- **Output Risk Tiers:** `>= 0.85` High · `>= 0.55` Medium · `< 0.55` Low.
- **Why hybrid instead of pure ML?** Most users only know their symptoms, duration, and basic lifestyle—not lab values like `serum_creatinine`, `total_bilirubin`, or `oldpeak`. Pure ML models would rely heavily on defaults for missing clinical labs, so the weighted symptom-duration rule engine keeps results responsive to reported symptoms while XGBoost adjusts the score.
- **Production Trainer (`backend/ml/train_model.py`):** `XGBClassifier` (`xgboost==3.2.0`), hyperparameter tuning via `Optuna` (Stratified K-Fold CV optimizing **recall**), per-disease thresholds to limit false negatives, and `SMOTE` applied **only to `X_train`** after loading separate `*_train.csv` / `*_test.csv` splits.

### Verified Model Metrics (from `backend/ml/models/*_meta.pkl`)

> **Important note on `backend/metrics.json`:** `backend/metrics.json` is currently out of sync with the saved models (it lists older numbers such as `99.98%` kidney and `98.45%` liver). The table below reports the **actual metrics saved inside `*_meta.pkl`** by `train_model.py`:

| Disease | Train Acc | Test Acc | Recall | Precision | F1 | ROC-AUC | CV | Threshold |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Diabetes** | `75.45%` | `72.66%` | `89.60%` | `66.93%` | `76.62%` | `0.8197` | `78.76%` | `0.35` |
| **Heart Disease** | `79.41%` | `71.34%` | `81.80%` | `67.65%` | `74.05%` | `0.8021` | `72.52%` | `0.38` |
| **Hypertension** | `85.07%` | `85.12%` | `88.36%` | `82.98%` | `85.59%` | `0.9293` | `83.32%` | `0.40` |
| **Kidney Disease** | `73.19%` | `70.62%` | `80.08%` | `67.34%` | `73.16%` | `0.7910` | `67.32%` | `0.38` |
| **Liver Disease** | `76.50%` | `72.98%` | `82.64%` | `69.26%` | `75.36%` | `0.8150` | `71.97%` | `0.38` |
| **Obesity** (multiclass) | `85.31%` | `83.06%` | `83.06%` | `83.09%` | `83.07%` | `0.9843` | `82.79%` | `0.50` |

### Datasets (`backend/dataset/`)

- Each disease uses pre-split `*_train.csv` (**20,000 rows**) and `*_test.csv` (**5,000 rows**).
- **Duplicate check:** `0` exact duplicate rows in Heart, Hypertension, Kidney, Liver, and Obesity splits; **Diabetes** contains `1,208` duplicates in `Diabetes_train.csv` and `109` in `Diabetes_test.csv` (to be deduplicated before the next retrain).
- **Feature schemas:** Columns follow standard public benchmark schemas (BRFSS-style indicators for Diabetes, UCI Heart-style columns, ILPD-style Liver enzymes, CKD-style renal markers, and UCI Obesity lifestyle features), expanded/resampled to 20k/5k splits. Original upstream source URLs and preprocessing scripts are not yet tracked in this repo.

---

## 📦 Installation

### Prerequisites
- Python `3.10+`, Node.js `20+` (`npm`), MongoDB Atlas (or local MongoDB).

### 1. Clone the Repository

```bash
git clone https://github.com/dhiraj160/AI-Healthcare-System.git
cd AI-Healthcare-System/Ai-Healthcareproject-1
```

### 2. Backend (`http://127.0.0.1:5000`)

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create a local `backend/.env` file with your own database, auth, and AI configuration *(gitignored)*.

Run: `python app.py`

### 3. Frontend (`http://localhost:3000`)

```bash
cd ../frontend/frontend
npm install
```

Create a local `frontend/frontend/.env.local` file with your backend URL and AI configuration *(gitignored; see `.env.example`)*.

Run: `npm run dev` — open `http://localhost:3000`.

*Note: On Linux/Docker, `backend/DockerFile` uses a capital `F`; pass `-f backend/DockerFile` until renamed to `Dockerfile`.*

### 4. Key API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` *(Flask :5000)* | Checks backend, MongoDB & loaded ML model status |
| `POST` | `/auth/login` · `/auth/register` | JWT authentication (`bcrypt` password hashing) |
| `GET` | `/auth/google/callback` | Google OAuth 2.0 callback handler |
| `POST` | `/api/assessment` | Proxies 4-step intake to Flask ML + SHAP scoring engine |
| `POST` | `/api/chat` | Emergency-checked AI Health Copilot (`Gemini` API) |
| `GET` | `/api/hospitals` | Global nearby hospitals & multispecialty matching (`?lat=&lng=&location=&radiusKm=&disease=`) |
| `GET` | `/api/route` | In-app OSRM driving route polyline & turn-by-turn steps |

### 5. Quick Verification

```bash
# Confirm Flask backend is healthy
curl http://127.0.0.1:5000/health

# Confirm global hospital discovery works
curl "http://localhost:3000/api/hospitals?location=Dubai&radiusKm=10"

# Confirm frontend TypeScript compiles cleanly
cd Ai-Healthcareproject-1/frontend/frontend && npx tsc --noEmit
```

### 6. App Walkthrough

| Step | Page | What Happens |
|---|---|---|
| `1` | `/auth` | Sign in with email/password or Google OAuth (Turnstile optional) |
| `2` | `/assessment` | Enter editable patient name, age, height, weight, lifestyle & symptom durations |
| `3` | `/assessment/results` & `/dashboard` | View risk tier, SHAP drivers, download the 2-page A4 PDF & ask the AI Copilot |
| `4` | `/dashboard` → **Hospital Locator** | Detect GPS or search any city, filter multispecialty/condition care & view the road route inline |

---

## 🧑‍⚕️ How to Use

1. **Create an account or sign in (`/auth`)**
   - Register with email/password or use **Google Sign-In**. Complete your DOB, height, and weight once to pre-fill future assessments.
2. **Start a disease screening (`/assessment`)**
   - Fill out the 4-step wizard: **Profile** → **Lifestyle** → **Symptoms & Duration (days)** → **Review**.
   - **Patient Name, Age, Height, and Weight** are editable on every assessment — if you screen a different person, those exact values are saved with that report and printed in its PDF without overwriting your account profile.
3. **Understand your scores & download your PDF (`/assessment/results` & `/dashboard` → Clinical Reports & History)**
   - **Risk Score (`0%–100%`)**: higher = higher predicted risk (`Low`, `Medium`, or `High`).
   - **Health Score (`75.0%–99.4%`)**: dashboard summary derived inversely from Risk Score (`higher = lower risk`; `0.0%` only appears before your first completed assessment).
   - Click **Download Official Clinical PDF** to export the 2-page A4 report containing your actual screening inputs, risk tier, SHAP drivers, recommendations, and doctor discussion summary.
4. **Ask follow-up questions (`/dashboard` → AI Health Copilot)**
   - Ask plain-language questions about your latest assessment or report (e.g., *"What do my results mean?"*). Severe red-flag symptoms trigger an immediate emergency notice before calling the AI model.
5. **Locate nearby hospitals & view routes in-app (`/dashboard` → Hospital Locator)**
   - Click **Use My GPS** or search any city/country worldwide (e.g., `Mumbai`, `Dubai`, `London`).
   - Adjust the radius (`2 km` / `5 km` / `10 km` / `25 km`), switch map layers (`Roadmap` / `Satellite` / `Terrain`), and filter by **All Hospitals**, **Multispecialty (All 6)**, or a specific condition.
   - Click **Show Route** on any hospital card to draw the live road route and turn-by-turn street steps directly inside the map without leaving the app.

---

## 🔒 Privacy, Security & Limitations

- **What gets stored:** MongoDB Atlas stores user accounts (`bcrypt` hashed passwords), assessment/prediction records, and generated reports. The browser also caches dashboard history (`localStorage` / `sessionStorage`), which users can clear from **Clinical Reports & History** or browser storage. To delete server-side records, remove your user/report documents directly in MongoDB Atlas (a self-service account-deletion endpoint is not yet built).
- **Third-party data sharing:** AI Copilot messages and optional report context are sent to **Google's Gemini API** when live chat is enabled. Hospital lookup and routing send only coordinates or searched city text to **Open-Meteo**, **OpenStreetMap Overpass/Nominatim**, and **OSRM**.
- **Security controls:** Strict HTTP security headers & CSP (`next.config.mjs`), `PyJWT` + `bcrypt`, Cloudflare Turnstile support, sliding-window rate limiting on Next.js & Flask routes, coordinate/query bounds validation (`-90..90` / `-180..180`, 120-char query cap, 2000-char chat cap), text-only DOM tooltips in Leaflet (preventing OSM XSS), and bounded in-memory chat history (`OrderedDict`). Secrets live only in gitignored `.env` / `.env.local` files.
- **Emergency triage limits:** The chatbot checks a compiled regex list before calling Gemini (`112` general emergency in India/EU, `108` ambulance in many Indian states, `911` in US/Canada). **Keyword matching can miss real emergencies**—especially with typos, indirect phrasing, or non-English messages. Always call local emergency services directly if you think you have an emergency.
- **Known gaps & next steps:**
  - Automated unit/integration tests (risk engine, fusion weights, emergency triage regex) are not yet added.
  - `backend/metrics.json` needs regenerating from `*_meta.pkl` so API metrics match the deployed models.
  - Diabetes CSV splits contain duplicate rows across train/test that should be deduplicated before retraining.
  - Add a self-service account/data-deletion endpoint and document exact upstream dataset sources.

---

## 📁 Project Structure

```text
Ai-Healthcareproject-1/
├── backend/
│   ├── api/          # Flask routes (prediction, chatbot, report, dashboard, admin, monitoring)
│   ├── auth/         # Login, JWT, bcrypt, Google OAuth
│   ├── database/     # MongoDB Atlas connection
│   ├── dataset/      # Pre-split disease CSVs (20k train / 5k test)
│   ├── ml/           # train_model.py (XGBoost), risk_engine, predictor, SHAP, models/, services/
│   ├── nginx/        # Reverse proxy config & docker-compose.yml
│   └── utils/        # Validation, logging, rate limiting
├── frontend/frontend/
│   ├── app/          # Pages (/, /auth, /dashboard, /assessment) & API routes
│   ├── components/   # Dashboard, Copilot, Reports, Leaflet Hospital Map, Auth UI
│   └── lib/          # Health store, jsPDF generator, user profile, rate limiter, Turnstile
└── docs/
    └── architecture.png
```

---

## 📄 License

Licensed under the [MIT License](LICENSE).

---

## ⚠️ Medical Disclaimer

AI CURE provides **AI-assisted health screening information** based solely on user-supplied inputs. It is **not** a confirmed medical diagnosis, does not replace clinical examination or laboratory testing, and must not be used to delay care. In a medical emergency, contact local emergency services immediately (**India:** `112` / `108` · **EU:** `112` · **US/Canada:** `911`).
