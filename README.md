# AI CURE — AI Healthcare Screening Platform

AI-assisted multi-disease health screening platform built with **Next.js (App Router)** and a **Flask ML Backend** for 6-disease risk assessment, SHAP explainability, patient-friendly clinical PDF reports, an AI Health Copilot, and a global GPS hospital locator with in-app road routing.

---

## Key Features

- **6-Disease ML Risk Screening:** Evaluates risk for **Diabetes**, **Heart Disease**, **Hypertension**, **Kidney Disease**, **Liver Disease**, and **Obesity** using symptom, duration, lifestyle, and demographic inputs.
- **SHAP Explainability:** Highlights key contributing factors in patient-friendly language.
- **Clinical PDF Health Reports:** Two-page A4 patient-focused PDF reports (with disease risk visualization, patient assessment summary, recommendations, and doctor consultation summary) generated client-side via `jsPDF`.
- **AI Health Copilot:** Interactive health assistant grounded in the patient's latest assessment and reports.
- **Global Hospital Locator & In-App Routing:** Uses browser GPS (`navigator.geolocation`) or global city/country search (Open-Meteo, Nominatim, Overpass) to find nearby multispecialty & condition-matched hospitals, with live **Leaflet + OSRM** turn-by-turn road routing directly inside the app.
- **Authentication & Health Passport:** JWT-based auth with Google OAuth support and patient profile management.

---

## Tech Stack

- **Frontend:** Next.js 16 (React 19, TypeScript), Tailwind CSS v4, Motion, Leaflet, jsPDF, Lucide Icons
- **Backend:** Python, Flask, scikit-learn, SHAP, PyMongo (MongoDB Atlas)
- **External APIs (Key-Free for Maps):** OpenStreetMap Overpass, Nominatim, Open-Meteo Geocoding, OSRM Routing

---

## Project Structure

```text
Ai-Healthcareproject-1/
├── backend/
│   ├── app.py                 # Flask entry point
│   ├── config.py              # Environment configuration
│   ├── api/                   # Prediction, chatbot, report & dashboard routes
│   ├── auth/                  # Auth & Google OAuth routes
│   ├── database/              # MongoDB connection & models
│   ├── ml/                    # Trained models, SHAP explainer & scoring engine
│   └── requirements.txt
└── frontend/frontend/
    ├── app/                   # Next.js pages & API route handlers
    ├── components/            # Dashboard, assessment, auth & map components
    ├── lib/                   # Health store, PDF generator, profile & rate limiter
    └── package.json
```

---

## Local Setup

### 1. Backend (`Flask`)

```powershell
cd Ai-Healthcareproject-1/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `Ai-Healthcareproject-1/backend/.env` (never commit `.env` files):

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/healthcare_ai?retryWrites=true&w=majority
JWT_SECRET_KEY=<your-strong-random-secret>
GEMINI_API_KEY=<your-gemini-api-key>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://127.0.0.1:5000/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

Start the backend:

```powershell
python app.py
```

Backend runs on `http://127.0.0.1:5000`.

### 2. Frontend (`Next.js`)

```powershell
cd Ai-Healthcareproject-1/frontend/frontend
npm install
```

Create `Ai-Healthcareproject-1/frontend/frontend/.env.local` using `.env.example` as a reference:

```env
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:5000
GEMINI_API_KEY=<your-gemini-api-key>
```

Start the frontend:

```powershell
npm run dev
```

Frontend runs on `http://localhost:3000`.

---

## Medical Disclaimer

AI CURE is an informational health-screening and decision-support tool. It is **not** a confirmed medical diagnosis and does not replace evaluation by a qualified healthcare professional.
