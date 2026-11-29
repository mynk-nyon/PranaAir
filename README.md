# PranaAir

**Breathe Better. Live Healthier. Make Every Breath Count.**

AI-Powered Urban Air Quality & Environmental Intelligence Platform built for **PromptWars Virtual Challenge – 6**.

---

## 1. Project Overview

**PranaAir** is a full-stack environmental intelligence platform designed to help individuals, families, commuters, senior citizens, outdoor athletes, and communities across Indian cities navigate severe winter smog and chronic urban air pollution. Rather than stopping at raw AQI numbers or a generic chatbot, PranaAir connects **live environmental APIs**, **deterministic domain calculations**, and **grounded GenAI explanations** to deliver practical, personalized daily routines, indoor air optimization, and measurable carbon/fuel impact tracking.

## 2. Problem Statement

Across Indian metros and Tier-2 cities (such as Delhi NCR, Lucknow, Patna, Mumbai, Bengaluru, and Hyderabad), winter temperature inversions, vehicular exhaust, construction dust, and indoor combustion push fine particulate matter ($PM_{2.5}$) far above WHO and CPCB thresholds. Citizens struggle with three gaps:
1. Generic AQI widgets fail to explain *when* air is cleanest, *how* raw pollutant concentrations differ from AQI scales, or *what* a specific household should do at 7 AM vs 2 PM vs 9 PM.
2. Commuters often confuse **tailpipe emissions** with **personal inhalation exposure** (e.g., walking/cycling has zero tailpipe CO₂ yet causes high inhaled particulate dose during severe smog).
3. Indoor air exposure is often worsened by unguided window opening, indoor incense/combustion, or misleading claims about houseplants replacing HEPA filtration.

## 3. Chosen Vertical

**Urban Environmental Intelligence, Public Health Readiness & Sustainable Mobility (India Focus)**

## 4. Solution Approach

PranaAir unifies three mandatory pillars on top of verified real-time environmental feeds:

- **Pillar 1 — Low-Emission Daily Routines:** Pollution-aware scheduling (Morning / Afternoon / Evening), Metro vs car vs two-wheeler vs carpool comparisons, and trip-combining strategies.
- **Pillar 2 — Indoor Air Quality Optimization:** Midday ventilation windows tied to hourly $PM_{2.5}$ forecasts, HEPA CADR & placement guidance, zero-cost household dust/combustion reduction, and realistic evidence on indoor plants.
- **Pillar 3 — Sustainable Alternatives & Impact Justification:** Transparent, deterministic TypeScript + Python impact calculations quantifying weekly/monthly $CO_2$ avoided, petrol saved, and trips eliminated—with GenAI explaining the math without ever altering numerical outputs.

### Separation of Data, Deterministic Math, and GenAI

| Layer | Responsibility | Integrity Guarantee |
| :--- | :--- | :--- |
| **Live Environmental APIs** | Open-Meteo Air Quality & Geocoding APIs (`current` + `hourly` past/forecast) | Never silently substituted with mock AQI; missing pollutants stay `Unavailable`; observations clearly separated from forecasts. |
| **Deterministic Calculations** | CO₂ avoided (kg), fuel saved (L), INR fuel savings, commute comparisons, AQI scale classification | Reproducible mathematical formulas with documented India-relevant constants in both TypeScript and Python. |
| **GenAI (Gemini + Fallback)** | Personalized explanations, follow-up Q&A, narrative summaries of calculated impact | Receives verified readings + deterministic outputs in delimited context; validated via Pydantic structured JSON; falls back cleanly if unconfigured or timed out. |

## 5. Application Features

- **Live Air Quality Dashboard:** Curated Indian cities (Delhi, Lucknow, Mumbai, Bengaluru, Hyderabad, Kolkata, Chennai, Pune, Ahmedabad, Jaipur, Patna, Chandigarh), live Indian locality search via Open-Meteo Geocoding, browser geolocation with explicit permission, US EPA AQI + European EAQI scales, 6 pollutants ($PM_{2.5}$, $PM_{10}$, $NO_2$, $O_3$, $SO_2$, $CO$) benchmarked against WHO 2021 & CPCB NAAQS, Recharts hourly observation-vs-forecast trend chart, and 3-day outlook.
- **Household & Lifestyle Personalization:** Supports Daily Commuter, Working Parent, Family with Young Children, Senior Citizen, Outdoor Athlete, Student, and General Household profiles without collecting sensitive medical/PII data.
- **AI-Powered Daily Action Planner:** Morning, Afternoon, and Evening recommendations—each listing recommended action, reason, supporting verified data, expected benefit, and limitations/uncertainty.
- **Smart Commute & Low-Emission Advisor:** Interactive one-way distance slider comparing Metro Rail, AC/Electric Bus, Carpool, Remote/Hybrid, Walk/Cycle, Solo Two-Wheeler, and Solo Petrol Car with explicit distinction between tailpipe emissions and personal inhalation exposure.
- **Indoor Air Quality Guide:** Personalized ventilation windows, HEPA H13 CADR sizing & sleep scheduling, zero-cost kitchen exhaust / wet-mopping practices, and honest scientific context on houseplants.
- **Interactive Sustainability & Impact Tracker:** Deterministic TypeScript calculator with interactive sliders, Recharts breakdown chart, documented assumptions table, and optional AI narrative explanation.
- **Grounded GenAI Environmental Assistant:** Server-side Google Gemini integration (`google-genai`) with structured JSON outputs, prompt-injection safeguards, rate limiting, and `DeterministicRecommendationProvider` fallback.
- **One-Click Evaluator Sample Scenarios:** Working Parent (Delhi NCR), Senior Citizen (Mumbai), Daily Commuter (Bengaluru), Outdoor Athlete (Hyderabad), and Family Household (Lucknow)—each loading its profile and fetching **live** Open-Meteo readings.

## 6. Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Recharts, Lucide React, Zod, Vitest + React Testing Library.
- **Backend:** Python 3.14, FastAPI, Pydantic v2, Pydantic Settings, HTTPX, Uvicorn, Pytest.
- **GenAI:** Google Gemini API (`google-genai` SDK) + `AIProvider` abstraction + `DeterministicRecommendationProvider` fallback.
- **Environmental Data:** Open-Meteo Air Quality API (CAMS Global/Regional atmospheric model) & Open-Meteo Geocoding API (`countryCode=IN`).

## 7. System Architecture

```mermaid
flowchart LR
    User["User Browser<br/>Next.js 16 + TypeScript + Tailwind"] -->|"City / Locality / GPS / Profile"| API["FastAPI Backend<br/>CORS + Security Headers + Rate Limiter"]

    subgraph Environmental["Environmental Data Layer"]
        AQProvider["AirQualityProvider Interface"]
        OpenMeteo["OpenMeteoAirQualityProvider<br/>(Live Fetch + TTL Cache + Validation)"]
        Geo["Open-Meteo Geocoding (India)"]
        AQProvider --> OpenMeteo
    end

    subgraph Deterministic["Deterministic Intelligence Layer"]
        AQIStd["AQI Standards Classifier<br/>(US EPA AQI, EAQI, WHO/CPCB Benchmarks)"]
        RecEng["Daily Planner, Commute &<br/>Indoor Recommendation Engine"]
        SustCalc["Sustainability Impact Calculator<br/>(Python & TypeScript Parity)"]
    end

    subgraph GenAI["GenAI Provider Abstraction"]
        Prompt["Prompt-Injection-Resistant Builder<br/>(&lt;VERIFIED_CONTEXT&gt; + &lt;USER_QUESTION&gt;)"]
        AIInterface["AIProvider Interface"]
        Gemini["GeminiProvider<br/>(Server-side Key + Structured JSON)"]
        Fallback["DeterministicRecommendationProvider<br/>(Automatic Validated Fallback)"]
        AIInterface --> Gemini
        AIInterface --> Fallback
    end

    API --> AQProvider
    API --> Geo
    OpenMeteo --> AQIStd
    AQIStd --> RecEng
    API --> SustCalc
    API --> Prompt
    Prompt --> AIInterface
    OpenMeteo -->|"Verified Readings + Timestamps"| Prompt
    SustCalc -->|"Immutable Metrics"| Prompt
```

## 8. Environmental Data Integrations

- **Primary Provider:** `https://air-quality-api.open-meteo.com/v1/air-quality`
  - Retrieves `current` and `hourly` series (`past_days=1`, `forecast_days=3`) for `pm2_5`, `pm10`, `nitrogen_dioxide`, `ozone`, `sulphur_dioxide`, `carbon_monoxide`, `us_aqi`, and `european_aqi`.
  - Strict Pydantic validation rejects malformed upstream responses (`HTTP 502`) and handles timeouts (`HTTP 504`) and rate limits (`HTTP 429`) transparently without substituting mock readings.
  - IPv4-preferred `httpx.AsyncHTTPTransport` (`FORCE_IPV4=true`) prevents dual-stack IPv6 stall timeouts in IPv4-only environments.
- **Locality Geocoding:** `https://geocoding-api.open-meteo.com/v1/search` filtered by `countryCode=IN`, merged with curated Indian city presets.

## 9. GenAI Architecture

- **`AIProvider` (`backend/app/ai/base.py`):** Abstract interface shared by `GeminiProvider` and `DeterministicRecommendationProvider`.
- **`GeminiProvider` (`backend/app/ai/gemini_provider.py`):** Uses server-side `GEMINI_API_KEY`, `system_instruction` rules, `response_mime_type="application/json"`, `response_schema=AssistantStructuredOutput`, and `asyncio.wait_for` request timeout.
- **`DeterministicRecommendationProvider` (`backend/app/ai/deterministic_provider.py`):** Activated automatically when `GEMINI_API_KEY` is unset, or if Gemini times out, errors, or fails schema validation. Always returns the same validated `AssistantStructuredOutput` structure grounded in live readings.

## 10. Recommendation Logic

- Severity bands are derived from US EPA AQI / $PM_{2.5}$ thresholds (`low`, `moderate`, `sensitive`, `unhealthy`, `very_unhealthy`, `hazardous`).
- **Daily Planner** inspects hourly forecasts for Morning (06–11h), Afternoon (12–16h), and Evening (17–22h) windows and adapts exercise, commuting, ventilation, and purifier instructions to the active `HouseholdProfile`.
- **Smart Commute Advisor** scores modes on both per-passenger-km $CO_2$ and enclosure/exertion inhalation exposure, explaining why open-air active travel can raise lung dose during severe smog despite zero tailpipe emissions.
- **Indoor Air Guide** adjusts ventilation and purifier recommendations to purifier ownership and emphasizes zero-cost source elimination (wet mopping, kitchen exhaust, avoiding incense/dhoop) while clarifying that houseplants cannot replace HEPA filtration.

## 11. Impact Calculation Methodology

Implemented identically in `frontend/src/lib/sustainability.ts` and `backend/app/services/sustainability_service.py`:

- **Petrol passenger car:** `0.171 kg CO₂/km` (`14 km/L`, `₹102/L` petrol benchmark)
- **Commuter two-wheeler:** `0.045 kg CO₂/km` (`48 km/L`)
- **Urban Metro rail:** `0.028 kg CO₂/passenger-km`
- **India electricity grid (purifier Eco/Sleep mode stepping down 25W):** `0.71 kg CO₂/kWh`
- **Weekly → Monthly multiplier:** `4.33 weeks/month`

Avoided emissions = $\sum (\text{distance shifted} \times (\text{baseline EF} - \text{alternative EF}))$. Reduced indoor incense/biomass hours are tracked as behavioral actions for health exposure rather than speculative carbon credits.

## 12. Security Considerations

- **Server-Side Secrets:** `GEMINI_API_KEY` is wrapped in Pydantic `SecretStr` and read strictly on the backend; never bundled into `NEXT_PUBLIC_*` variables or exposed in `/api/status` or logs.
- **Input & Output Validation:** FastAPI + Pydantic v2 on backend; Zod runtime response schemas + strict TypeScript on frontend.
- **Rate Limiting:** Sliding-window per-IP rate limiter (`AI_RATE_LIMIT_PER_MINUTE`, default 20/min) protects `/api/ai/*` endpoints (`HTTP 429` with `Retry-After`).
- **Prompt Injection Defense:** User prompts are sanitized (control characters removed, common override markers filtered, max length enforced) and placed inside `<USER_QUESTION>` separate from `SYSTEM_INSTRUCTION` and `<VERIFIED_CONTEXT>`.
- **Security Headers & Safe Rendering:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`, and React auto-escaped rendering (no `dangerouslySetInnerHTML`).

## 13. Installation Instructions

Prerequisites: Python 3.12+ (tested on 3.14.4) with existing `.venv`, and Node.js 20+ (tested on v24.18.0) with npm.

```bash
# 1. Install backend dependencies inside the existing .venv
.venv/bin/pip install -r backend/requirements.txt

# 2. Install frontend dependencies inside frontend/node_modules
cd frontend
npm install
cd ..
```

## 14. Environment Variable Setup

Copy `.env.example` to `.env` (for backend) and optionally `frontend/.env.local` (for frontend):

```bash
cp .env.example .env
```

Key variables:
- `GEMINI_API_KEY`: Optional Google Gemini API key (server-side only). Leave blank to run in `deterministic_fallback` mode.
- `GEMINI_MODEL`: Defaults to `gemini-2.5-flash`.
- `NEXT_PUBLIC_API_BASE_URL`: Defaults to `http://localhost:8000`.

## 15. Local Development Instructions

Run backend and frontend in separate terminals from the `PranaAir` project root:

**Backend (FastAPI on port 8000):**
```bash
PYTHONPATH=backend .venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend (Next.js on port 3000):**
```bash
cd frontend
npm run dev
```

Open `http://localhost:3000` in your browser.

## 16. Testing Instructions

```bash
# Backend Pytest suite (environmental validation, recommendations, sustainability math, AI fallback, security)
.venv/bin/pytest -v tests

# Frontend unit & component tests (Vitest + Testing Library)
cd frontend && npm test

# Frontend TypeScript check, ESLint, and production build
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

## 17. Assumptions and Limitations

- **Modelled vs Regulatory Station Data:** Open-Meteo provides CAMS global/regional atmospheric model estimates at grid resolution (~10–40 km). Hyper-local roadside intersections, construction sites, or biomass burning can exceed grid-modelled hourly averages.
- **Index Standards:** Open-Meteo supplies **US EPA AQI** and **European AQI (EAQI)** directly; instantaneous hourly concentrations are benchmarked against 24-hour WHO 2021 / India CPCB NAAQS thresholds rather than falsely labeled as 24-hour regulatory CPCB NAQI averages.
- **Emission Factors:** Transport and grid factors represent conservative Indian urban averages; actual vehicle efficiency, AC load, and regional metro renewable mix vary by city.
- **In-Memory Cache & Rate Limiter:** Backend TTL cache and sliding-window rate limiter are process-local; multi-worker cloud deployments should pair with Redis if horizontal scaling requires shared rate-limit state.

## 18. Deployment Instructions

- **Netlify (All-in-One Standalone Deployment — Recommended for Single-Host):**
  - `netlify.toml` is preconfigured at the repository root (`base = "frontend"`, `command = "npm run build"`, `publish = ".next"`).
  - When `NEXT_PUBLIC_API_BASE_URL` is unset, the frontend automatically uses same-origin Next.js App Router Route Handlers (`frontend/src/app/api/*`) backed by `frontend/src/server/*` on Netlify Functions—so the full app works on Netlify alone with zero external backend required.
  - Optional: add `GEMINI_API_KEY` in Netlify Site Settings → Environment Variables to enable server-side Google Gemini responses.
- **Split Deployment (FastAPI + Frontend):**
  - **Backend (Google Cloud Run / Render):** Containerize or run `backend/` with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, setting `GEMINI_API_KEY` and `CORS_ORIGINS`.
  - **Frontend (Netlify / Vercel):** Set `NEXT_PUBLIC_API_BASE_URL` to your deployed FastAPI HTTPS URL.
