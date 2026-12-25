# 🏥 AI CURE
### AI-Powered Clinical Risk Screening, Explainable Intelligence & Healthcare Navigation Platform

<p align="center">

**An intelligent healthcare screening ecosystem combining machine learning, explainable AI, conversational intelligence, personalized health insights, and global healthcare discovery.**

</p>

---

## 01. Project Overview

**AI CURE** is a full-stack AI-powered healthcare screening and care-navigation platform designed to help individuals understand potential health risks, interpret assessment results, and discover relevant healthcare facilities.

The platform integrates a modern web application with a Python-based machine learning engine, explainable AI, conversational LLM capabilities, clinical report generation, and geospatial healthcare services.

It supports multi-disease screening across six chronic health conditions:

- Type 2 Diabetes
- Heart Disease
- Hypertension
- Chronic Kidney Disease
- Liver Disease
- Obesity

AI CURE combines patient demographics, lifestyle information, medical history, reported symptoms, and symptom duration to generate AI-assisted screening results.

Unlike traditional prediction applications that only return a classification, AI CURE is designed around an end-to-end patient journey:

**Patient Assessment → ML Inference → Risk Interpretation → Explainable Results → Clinical Report → AI Health Assistance → Healthcare Discovery**

The system is designed to provide understandable health-screening information rather than replace professional medical diagnosis.

### Core Engineering Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 |
| UI Framework | React 19 |
| Language | TypeScript |
| Styling | Existing frontend styling system |
| Backend | Python Flask |
| Machine Learning | scikit-learn |
| Explainable AI | SHAP |
| Conversational AI | Google Gemini API |
| Database | MongoDB Atlas |
| Authentication | JWT + Google OAuth |
| PDF Generation | jsPDF |
| Mapping | Leaflet |
| Geographic Data | OpenStreetMap |
| Geocoding | Nominatim + Open-Meteo |
| Routing | OSRM |
| API Communication | REST / JSON |

---

# 02. Platform Architecture

AI CURE follows a modular, layered architecture that separates presentation, application orchestration, machine learning, conversational intelligence, persistence, and external infrastructure.

## High-Level System Architecture

```mermaid
flowchart TB
    USER["Patient / User"]

    subgraph CLIENT["Presentation Layer — Next.js 16 / React 19"]
        UI["Patient Dashboard"]
        AUTH["Authentication UI"]
        ASSESS["Assessment Wizard"]
        RESULTS["Prediction Results"]
        COPILOT["AI Health Copilot"]
        MAP["Hospital Locator & Route Map"]
        REPORT["Clinical Report Interface"]
    end

    subgraph GATEWAY["Application & API Orchestration Layer"]
        NEXTAPI["Next.js Route Handlers"]
        VALIDATE["Request Validation"]
        AUTHMW["Authentication & Authorization"]
        LIMIT["Rate Limiting"]
    end

    subgraph SERVICES["Backend Application Services — Flask"]
        PRED["Prediction Service"]
        CHAT["Clinical Chat Service"]
        REPORTS["Report Persistence Service"]
        DASH["Dashboard Service"]
        MON["Monitoring Service"]
    end

    subgraph AI["Artificial Intelligence Layer"]
        ROUTER["Symptom Routing"]
        MODELS["Six Disease Models"]
        RISK["Risk Scoring Engine"]
        SHAP["SHAP Explainability"]
        GEMINI["Gemini LLM"]
        TRIAGE["Emergency Red-Flag Triage"]
    end

    subgraph DATA["Persistence Layer"]
        MONGO[("MongoDB Atlas")]
        STORE["Client Health Store"]
        PROFILE["Patient Profile"]
    end

    subgraph GEO["Geospatial Infrastructure"]
        GEOAPI["Geocoding"]
        OVERPASS["Overpass API"]
        NOM["Nominatim"]
        OSRM["OSRM Routing"]
    end

    subgraph OUTPUT["Output & Presentation Services"]
        PDF["jsPDF Report Generator"]
        CHARTS["Risk Visualization"]
        ROUTEMAP["Interactive Leaflet Map"]
    end

    USER --> UI
    USER --> AUTH
    USER --> ASSESS

    UI --> NEXTAPI
    AUTH --> NEXTAPI
    ASSESS --> VALIDATE
    VALIDATE --> NEXTAPI

    NEXTAPI --> AUTHMW
    AUTHMW --> LIMIT
    LIMIT --> SERVICES

    PRED --> ROUTER
    ROUTER --> MODELS
    MODELS --> RISK
    MODELS --> SHAP

    CHAT --> GEMINI
    CHAT --> TRIAGE

    SERVICES --> MONGO
    SERVICES --> DATA

    COPILOT --> CHAT
    RESULTS --> CHARTS
    REPORTS --> PDF
    MAP --> GEOAPI
    GEOAPI --> OVERPASS
    GEOAPI --> NOM
    MAP --> OSRM
    OSRM --> ROUTEMAP

    REPORT --> PDF
    STORE --> PROFILE
```

### Architectural Principles

The platform follows these engineering principles:

1. **Separation of Concerns:** UI, API orchestration, ML inference, and external services have separate responsibilities.
2. **Modular Architecture:** Disease models, explainability, chat, reporting, and geospatial functionality remain independently maintainable.
3. **Single Source of Truth:** Prediction results and risk classifications originate from the existing ML prediction pipeline.
4. **API-Driven Integration:** Frontend and backend communicate through defined REST interfaces.
5. **Data Integrity:** Historical assessments retain the patient information associated with the original assessment.
6. **Security by Design:** Authentication, validation, authorization, rate limiting, and secret isolation protect application boundaries.
7. **Graceful Degradation:** External geocoding, routing, or AI service failures should not unnecessarily break unrelated platform features.

---

# 03. Detailed Application Architecture

## A. Frontend Architecture

**Technology:** Next.js 16 + React 19 + TypeScript

The frontend provides the patient-facing application experience and coordinates communication between application services.

### Main frontend modules

| Module | Responsibility |
|---|---|
| Landing Page | Platform introduction and feature discovery |
| Authentication | Login, registration and Google sign-in |
| Patient Dashboard | Health overview and assessment history |
| Assessment Wizard | Multi-step patient screening |
| Results Interface | Disease prediction and risk visualization |
| Clinical Reports | Historical reports and PDF exports |
| AI Health Copilot | Report-aware conversational assistant |
| Hospital Locator | Healthcare facility discovery |
| Route Visualization | Interactive maps and road routing |

### Assessment Workflow

The assessment process is divided into four stages:

```mermaid
flowchart TD
    A["Patient Starts Assessment"]
    B["Step 1: Demographics & Profile"]
    C["Step 2: Lifestyle Information"]
    D["Step 3: Symptoms & Duration"]
    E["Step 4: Review & Confirmation"]
    F["Submit Assessment"]
    G["Display Screening Results"]

    A --> B --> C --> D --> E --> F --> G
```

The wizard collects structured information and sends it to the assessment API.

Patient inputs should be validated before entering the ML inference pipeline.

---

## B. Backend Architecture

**Technology:** Python Flask

The Flask backend provides the machine learning integration, patient data operations, chatbot services, report persistence, and monitoring functionality.

### Backend service organization

```text
backend/
│
├── app.py
├── config.py
│
├── api/
│   ├── prediction_routes.py
│   ├── chatbot_routes.py
│   ├── report_routes.py
│   ├── dashboard.py
│   └── monitoring_routes.py
│
├── auth/
│   ├── JWT authentication
│   └── Google OAuth
│
├── database/
│   ├── MongoDB connection
│   ├── Patient collections
│   └── Assessment collections
│
├── ml/
│   ├── models/
│   │   ├── diabetes.pkl
│   │   ├── heart.pkl
│   │   ├── hypertension.pkl
│   │   ├── kidney.pkl
│   │   ├── liver.pkl
│   │   └── obesity.pkl
│   │
│   ├── risk_engine/
│   ├── shap_explainer/
│   └── symptom_router/
│
└── utils/
    ├── rate_limiter.py
    └── validation.py
```

This represents the logical organization of the supplied architecture; retain the actual filenames and structure present in the repository.

---

# 04. Multi-Disease Machine Learning Architecture

AI CURE integrates six disease-specific machine learning models through a unified prediction workflow.

### Supported screening categories

| Disease Model | Screening Category |
|---|---|
| Diabetes Model | Diabetes risk |
| Heart Model | Heart disease risk |
| Hypertension Model | Hypertension risk |
| Kidney Model | Kidney disease risk |
| Liver Model | Liver disease risk |
| Obesity Model | Obesity risk |

### ML Inference Pipeline

```mermaid
flowchart TD
    A["Patient Assessment Input"]
    B["Input Validation"]
    C["Feature Processing"]
    D["Symptom Routing"]
    E["Disease Model Selection"]
    F["Preloaded ML Model"]
    G["Prediction Output"]
    H["Risk Classification"]
    I["SHAP Explanation"]
    J["Patient-Friendly Result"]
    K["Assessment Persistence"]

    A --> B --> C --> D --> E --> F
    F --> G
    G --> H
    G --> I
    H --> J
    I --> J
    J --> K
```

### Prediction responsibilities

**1. Input Validation**

Validates required assessment fields, acceptable values, and feature compatibility.

**2. Feature Processing**

Transforms patient-provided information into the feature representation expected by the corresponding model.

**3. Symptom Routing**

Maps relevant symptom information to the appropriate disease assessment pathway.

**4. Model Inference**

Executes the relevant preloaded scikit-learn model.

**5. Risk Interpretation**

Uses the existing risk engine to produce the configured risk classification.

**6. Explainability**

Uses SHAP feature attributions to identify influential model inputs.

**7. Result Formatting**

Converts technical prediction outputs into structured information suitable for the dashboard and clinical report.

### Prediction Output Contract

The following is a conceptual response structure. The actual implementation must retain its existing API field names and data contract.

```json
{
  "assessment_id": "assessment_id",
  "status": "success",
  "predictions": [
    {
      "disease": "Diabetes",
      "prediction": "positive",
      "risk_level": "high",
      "model_score": 0.87,
      "explanations": [],
      "recommendations": []
    }
  ],
  "model_information": {
    "name": "Diabetes Model",
    "version": "available_model_version"
  }
}
```

A raw model score must not automatically be interpreted as a calibrated probability.

The report and dashboard must use the same prediction output and risk classification.

---

# 05. Explainable AI Architecture

AI CURE incorporates SHAP to make machine learning predictions more interpretable.

Rather than displaying only a risk classification, the platform can identify which model inputs contributed to a prediction.

### Explainability workflow

```mermaid
flowchart LR
    A["Trained ML Model"]
    B["Patient Feature Vector"]
    C["SHAP Explainer"]
    D["Feature Attribution Values"]
    E["Feature Mapping Layer"]
    F["Plain-English Explanation"]
    G["Patient Report / Dashboard"]

    A --> C
    B --> C
    C --> D --> E --> F --> G
```

### Patient-friendly explanation layer

Technical feature names should be mapped into understandable descriptions.

For example:

| Technical Input | Patient-Friendly Description |
|---|---|
| Frequent Urination | Reported frequent urination |
| Excessive Thirst | Reported excessive thirst |
| Symptom Duration | How long symptoms have been present |
| BMI | Body mass index based on entered measurements |
| Lifestyle Features | Reported lifestyle information |

Important distinction:

SHAP describes how features influence a particular model output. It does not establish medical causation or prove that a patient has a condition.

---

# 06. AI Health Copilot Architecture

The AI Health Copilot uses Gemini to provide conversational health information grounded in the patient's available assessment and report data.

### Architecture

```mermaid
flowchart TD
    USER["Patient Message"]
    UI["Copilot Interface"]
    API["POST /api/chat"]
    AUTH["User Authentication"]
    CONTEXT["Patient Context Retrieval"]
    REPORT["Latest Assessment & Reports"]
    SAFETY["Emergency Red-Flag Checks"]
    PROMPT["Context-Aware Prompt Construction"]
    LLM["Gemini API"]
    RESPONSE["Response Validation"]
    OUTPUT["Patient-Friendly Response"]

    USER --> UI --> API
    API --> AUTH
    AUTH --> CONTEXT
    CONTEXT --> REPORT
    CONTEXT --> SAFETY
    REPORT --> PROMPT
    SAFETY --> PROMPT
    PROMPT --> LLM
    LLM --> RESPONSE --> OUTPUT
```

### Core capabilities

- Conversational health information.
- Context-aware report explanations.
- Patient assessment follow-up questions.
- Symptom-related educational information.
- Plain-language interpretation of screening results.
- Emergency red-flag recognition and escalation guidance.

### Separation of responsibilities

| Component | Responsibility |
|---|---|
| ML Models | Disease-risk prediction |
| Risk Engine | Existing risk classification |
| SHAP | Model feature attribution |
| Gemini | Conversational explanation |
| Emergency Triage | Red-flag identification |
| Patient Context | Relevant assessment and report retrieval |

Gemini must not independently generate or modify the ML prediction score, risk classification, or clinical diagnosis.

The Gemini API key must remain server-side and must never be exposed through `NEXT_PUBLIC_*` environment variables or browser-delivered JavaScript.

---

# 07. Clinical PDF Report Architecture

AI CURE generates two-page, patient-friendly clinical screening reports using jsPDF.

**Implementation:** `frontend/frontend/lib/pdf-report-generator.ts`

### Report Generation Workflow

```mermaid
flowchart TD
    A["Completed Assessment"]
    B["Stored Assessment Record"]
    C["Retrieve Patient Information"]
    D["Retrieve ML Predictions"]
    E["Retrieve SHAP Explanations"]
    F["Retrieve Recommendations"]
    G["Report Data Mapping"]
    H["PDF Layout Engine"]
    I["Page 1: Screening Results"]
    J["Page 2: Explanation & Next Steps"]
    K["Download Clinical PDF"]

    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    C --> G
    D --> G
    E --> G
    F --> G
    G --> H
    H --> I
    H --> J
    I --> K
    J --> K
```

### Page 1 — Patient Screening Results

- AI CURE branding.
- Patient information.
- Assessment summary.
- Predicted disease and risk classification.
- Disease-risk visualization.
- Patient assessment overview.
- Important factors influencing the assessment.

### Page 2 — Explanation & Care Navigation

- Patient-friendly prediction explanation.
- Personalized recommendations.
- Summary for healthcare professionals.
- Model and report information.
- Assessment date and generation timestamp.
- Medical disclaimer.

### Data Integrity Requirements

- Preserve historical patient details for every assessment.
- Never substitute current profile values for historical assessment values.
- Use actual ML prediction outputs.
- Do not fabricate biomarkers or clinical measurements.
- Do not generate fictional doctor signatures or certifications.
- Handle missing prediction and explanation data safely.
- Keep prediction details consistent across both pages.

---

# 08. Global Healthcare Discovery & Routing Architecture

AI CURE includes a geospatial healthcare discovery system designed to locate nearby medical facilities.

### Geographic service components

| Component | Purpose |
|---|---|
| Browser GPS | Retrieves user-approved coordinates |
| Open-Meteo Geocoding | Location search |
| Nominatim | Address and place resolution |
| Overpass API | OpenStreetMap healthcare facility discovery |
| Haversine Calculation | Geographic distance calculation |
| OSRM | Road-based route calculation |
| Leaflet | Interactive map rendering |

### Hospital Discovery Workflow

```mermaid
flowchart TD
    A["User Opens Hospital Locator"]
    B{"Location Input"}
    C["Browser GPS"]
    D["City / Country Search"]
    E["Geocoding Service"]
    F["Hospital Discovery API"]
    G["Overpass / Nominatim"]
    H["Facility Deduplication"]
    I["Condition Capability Classification"]
    J["Distance Calculation"]
    K["Rank Nearby Facilities"]
    L["Display Hospital Results"]

    A --> B
    B --> C
    B --> D
    D --> E
    C --> F
    E --> F
    F --> G --> H --> I --> J --> K --> L
```

### Facility classification

The system distinguishes:

- General hospitals.
- Multispecialty hospitals.
- Condition-specific healthcare facilities.
- Clinics and medical centres.

Hospital capability labels must be based on available facility information and should not imply verified treatment availability unless confirmed.

### In-App Road Routing

```mermaid
flowchart LR
    A["User Selects Hospital"]
    B["Route API"]
    C["OSRM Routing Engine"]
    D["Road Geometry"]
    E["Turn-by-Turn Instructions"]
    F["Leaflet Route Map"]

    A --> B --> C
    C --> D
    C --> E
    D --> F
    E --> F
```

The map supports:

- Roadmap view.
- Satellite view.
- Terrain view.
- Hospital markers.
- Route polylines.
- Street-level directions.
- Route distance and estimated travel time when returned by the routing service.

The application should communicate when GPS, geocoding, or routing services are unavailable.

---

# 09. Data Architecture & Persistence

AI CURE uses MongoDB Atlas for persistent application data and client-side health storage for the assessment workflow described in the current implementation.

### Logical data domains

```mermaid
flowchart TB
    APP["AI CURE Application"]

    subgraph DATA["Data Management Layer"]
        USERS["User Profiles"]
        PATIENT["Patient Information"]
        ASSESS["Assessment Records"]
        PRED["Prediction Results"]
        REPORT["Clinical Report Records"]
        CHAT["Copilot Conversation Context"]
    end

    DB[("MongoDB Atlas")]
    CLIENT["Client Health Store"]

    APP --> USERS
    APP --> PATIENT
    APP --> ASSESS
    APP --> PRED
    APP --> REPORT
    APP --> CHAT

    USERS --> DB
    PATIENT --> DB
    ASSESS --> DB
    PRED --> DB
    REPORT --> DB
    CHAT --> DB

    ASSESS --> CLIENT
    PRED --> CLIENT
```

### Data management principles

1. Preserve assessment history.
2. Associate each assessment with its authenticated user.
3. Preserve the measurements recorded at assessment time.
4. Restrict patient data to authorized users.
5. Validate ownership before retrieving historical reports.
6. Avoid unnecessary exposure of personal health information.
7. Maintain consistent report and prediction references.

---

# 10. Security Architecture

AI CURE uses multiple security layers to protect application endpoints, user sessions, and patient data.

### Security layers

| Layer | Security Mechanism | Implementation |
|---|---|---|
| Authentication | JWT | Backend authentication |
| Identity | Google OAuth | OAuth integration |
| Bot Protection | Cloudflare Turnstile | Authentication flows |
| API Security | Request validation | Next.js and Flask APIs |
| Rate Limiting | Sliding-window limiter | API middleware/utilities |
| Browser Security | CSP and HTTP headers | `next.config.mjs` |
| XSS Protection | Safe text rendering | Leaflet marker tooltips |
| Geospatial Validation | Coordinate bounds checking | Route API |
| Secret Management | Environment variables | Server-side configuration |
| Data Access | User authorization | Backend services |

### Security Architecture Diagram

```mermaid
flowchart TD
    USER["Client Request"]
    HTTPS["HTTPS / Security Headers"]
    AUTH["Authentication"]
    JWT["JWT Validation"]
    AUTHZ["Authorization & Ownership Check"]
    VALIDATE["Input Validation"]
    RATE["Rate Limiting"]
    API["Protected Application API"]
    SERVICE["Application Service"]
    DB[("Protected Database")]

    USER --> HTTPS
    HTTPS --> AUTH
    AUTH --> JWT
    JWT --> AUTHZ
    AUTHZ --> VALIDATE
    VALIDATE --> RATE
    RATE --> API
    API --> SERVICE
    SERVICE --> DB
```

### Security considerations

- Never expose API secrets to client-side code.
- Enforce authorization on sensitive report and assessment endpoints.
- Validate external service responses.
- Restrict cross-origin access to trusted origins.
- Use secure cookies and appropriate JWT expiration policies.
- Avoid logging patient-sensitive information.
- Apply retention and deletion policies appropriate to stored health information.
- Treat external hospital and geocoding data as untrusted input.

Security features should be described as implemented only after verifying their configuration and behaviour in the repository.

---

# 11. API Architecture

AI CURE exposes application endpoints through Next.js route handlers and the Flask backend.

The following table describes the logical endpoint responsibilities. Confirm exact HTTP methods and paths against the implementation.

| Endpoint | Responsibility |
|---|---|
| `/api/assessment` | Assessment orchestration |
| `/api/predict` | ML prediction integration |
| `/api/chat` | AI Health Copilot |
| `/api/hospitals` | Hospital discovery |
| `/api/route` | Road route calculation |
| `/api/reports` | Report persistence |
| `/api/dashboard` | Dashboard information |
| `/api/monitoring` | System and model monitoring |

### API design principles

- Structured JSON request and response bodies.
- Input validation.
- Authentication and authorization for protected operations.
- Consistent error responses.
- Rate limiting where appropriate.
- Request correlation identifiers for debugging.
- Avoid exposing internal stack traces to clients.

---

# 12. Repository Structure

```text
Ai-Healthcareproject-1/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   │
│   ├── api/
│   │   ├── prediction_routes.py
│   │   ├── chatbot_routes.py
│   │   ├── report_routes.py
│   │   ├── dashboard.py
│   │   └── monitoring_routes.py
│   │
│   ├── auth/
│   ├── database/
│   ├── ml/
│   │   ├── models/
│   │   ├── risk_engine/
│   │   ├── shap_explainer/
│   │   └── symptom_router/
│   │
│   ├── utils/
│   └── requirements.txt
│
├── frontend/
│   └── frontend/
│       ├── app/
│       │   ├── page.tsx
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── assessment/
│       │   └── api/
│       │
│       ├── components/
│       │   └── dashboard/
│       │
│       ├── lib/
│       │   ├── health-store.ts
│       │   ├── pdf-report-generator.ts
│       │   ├── user-profile.ts
│       │   └── rate-limiter.ts
│       │
│       ├── public/
│       ├── package.json
│       └── next.config.mjs
│
├── .gitignore
└── README.md
```

This is a logical representation of the current repository. Additional existing modules should remain documented rather than being removed from the project structure.

---

# 13. Local Development Setup

## Prerequisites

- Python 3.10+
- Node.js 20+
- npm
- MongoDB Atlas or compatible MongoDB deployment
- Gemini API access for Copilot functionality

### Step 1: Backend Setup

```powershell
cd Ai-Healthcareproject-1/backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Create `backend/.env`:

```env
MONGO_URI=your_mongodb_connection_string

JWT_SECRET_KEY=your_secure_random_secret

GEMINI_API_KEY=your_gemini_api_key

GOOGLE_CLIENT_ID=your_google_client_id

GOOGLE_CLIENT_SECRET=your_google_client_secret

GOOGLE_REDIRECT_URI=http://127.0.0.1:5000/auth/google/callback

FRONTEND_URL=http://localhost:3000
```

Start the backend:

```powershell
python app.py
```

### Step 2: Frontend Setup

```powershell
cd Ai-Healthcareproject-1/frontend/frontend

npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:5000
```

Only place variables prefixed with `NEXT_PUBLIC_` here when they are intentionally safe for browser exposure.

Keep Gemini API credentials and all other secrets on the server.

Start the frontend:

```powershell
npm run dev
```

Open:

```text
http://localhost:3000
```

---

# 14. Quality Assurance & Reliability

The platform should be validated across its major application boundaries.

### Machine Learning Testing

- Model loading and initialization.
- Feature schema compatibility.
- Valid and invalid input handling.
- Prediction consistency.
- Risk classification consistency.
- SHAP output availability.
- Missing-feature handling.

### Application Testing

- Authentication and authorization.
- Assessment submission.
- Historical assessment retrieval.
- Patient data isolation.
- Report generation.
- Copilot context retrieval.
- Hospital discovery.
- Route calculation.

### PDF Testing

- Correct patient information.
- Correct predicted disease.
- Correct risk category.
- Correct assessment date.
- No fabricated values.
- No missing report sections.
- No text overflow.
- Correct page numbering.

### External Service Resilience

- Gemini API timeout and quota failures.
- MongoDB connection interruptions.
- Overpass mirror failures.
- Geocoding failures.
- OSRM routing failures.
- Browser GPS permission denial.

The application should display understandable error states rather than failing silently.

---

# 15. Scalability & Future Architecture Roadmap

The current architecture can evolve into a more scalable healthcare intelligence platform.

The following are proposed improvements, not claims that these capabilities are already implemented.

| Area | Proposed Evolution |
|---|---|
| Backend | Domain-oriented service modules |
| API | Versioned API contracts |
| ML | Model registry and version tracking |
| Inference | Dedicated prediction workers |
| Data | Explicit assessment schema versioning |
| Background Jobs | Asynchronous report processing |
| Observability | Centralized structured logging and tracing |
| Security | Secret manager and stronger audit controls |
| Deployment | Docker-based reproducible environments |
| CI/CD | Automated testing and deployment pipelines |
| Monitoring | Model drift and inference monitoring |
| Performance | Caching and optimized external service requests |

### Future Enterprise Deployment Architecture

```mermaid
flowchart TB
    USER["Users"]
    EDGE["CDN / Edge Security"]
    LB["Application Load Balancer"]

    subgraph APP["Application Tier"]
        WEB["Next.js Web Application"]
        API["Backend API"]
    end

    subgraph DOMAIN["Domain Services"]
        ASSESS["Assessment Service"]
        ML["ML Inference Service"]
        COPILOT["AI Copilot Service"]
        REPORT["Report Service"]
        GEO["Geospatial Service"]
    end

    subgraph ASYNC["Asynchronous Processing"]
        QUEUE["Task Queue"]
        WORKER["Background Workers"]
    end

    subgraph DATA["Data & Storage"]
        DB[("MongoDB")]
        CACHE[("Optional Redis Cache")]
        FILES["Optional Report Object Storage"]
    end

    subgraph EXTERNAL["External AI & Geographic Services"]
        GEMINI["Gemini API"]
        MAP["OSM / Overpass / Nominatim"]
        ROUTER["OSRM"]
    end

    USER --> EDGE --> LB
    LB --> WEB
    WEB --> API

    API --> ASSESS
    API --> ML
    API --> COPILOT
    API --> REPORT
    API --> GEO

    ASSESS --> DB
    ML --> DB
    COPILOT --> GEMINI
    COPILOT --> DB
    GEO --> MAP
    GEO --> ROUTER

    REPORT --> QUEUE
    QUEUE --> WORKER
    WORKER --> FILES

    API --> CACHE
```

This architecture is a future deployment direction. It should not be represented as the current deployed infrastructure unless those components are actually configured.

---

# 16. Application Routes

| Route | Description |
|---|---|
| `/` | Platform landing page |
| `/auth` | Login, registration and Google sign-in |
| `/dashboard` | Patient dashboard |
| `/assessment` | Multi-step screening workflow |
| `/assessment/results` | Prediction results and explanations |

The application also provides API routes for assessment, conversational assistance, hospital discovery, routing, and related services.

---

# 17. Medical Disclaimer

AI CURE provides AI-assisted health screening and informational decision support based on patient-supplied information.

The platform is not a confirmed medical diagnostic system and does not replace professional medical evaluation, laboratory testing, or treatment by a qualified healthcare professional.

Risk classifications and model outputs should be interpreted as screening information rather than confirmed clinical diagnoses.

In an emergency, users should contact their local emergency services immediately.

---

# 18. Project Vision

AI CURE aims to bridge the gap between machine learning-based health screening and understandable, actionable healthcare information.

By integrating disease-risk prediction, explainable AI, report-aware conversational assistance, and global healthcare discovery into one platform, it creates a connected patient experience.

**From screening to understanding. From understanding to informed healthcare navigation.**

---

<p align="center">

### AI CURE
**Intelligent Screening. Explainable Insights. Connected Healthcare.**

*AI-assisted healthcare information and care navigation.*

</p>
