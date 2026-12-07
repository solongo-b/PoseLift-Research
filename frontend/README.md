# Sentinel AI / PoseLift MVP — original UI integration

This frontend preserves the original smart-guard-ai React pages and navigation. No standalone chatbot page or replacement dashboard. The default API mode uses the Vite dev proxy to the existing FastAPI at http://127.0.0.1:8000. The empty API URL in Settings means use this proxy; a custom absolute URL uses direct requests (configure backend CORS for that frontend origin).

## Local run
From the cloned PoseLift repository, extract the update ZIP at its root. It replaces frontend files and backend/main.py, and adds backend/tests/test_explain.py. Existing .env, evaluation outputs, knowledge base and ML files are untouched. If you have locally edited main.py, merge the added DemoExplanationRequest and /api/explain route instead of overwriting.

Terminal 1 (backend): `cd backend`, then `.\.venv\Scripts\python.exe -m uvicorn main:app --reload`.
Terminal 2 (frontend): `cd frontend`, then `npm install` and `npm run dev`. Open http://localhost:3000.

- Settings: check `/api/health`.
- Reports: reads `/api/metrics` with real offline study metrics. Other charts are demo alerts.
- Incident details: choose any demo event, click **GenAI тайлбар авах**. `POST /api/explain` accepts `{ "mode": "demo", "score": 0.89 }`. It calls the existing Gemini/RAG service for an interpretation of the synthetic score and its limitations, not video analysis. The original `/api/chat` and evaluation script remain unchanged.
- All camera feeds, QR, alert scores, events and reviews are simulated. Reviews are in memory and not persisted. No ML model or phone camera streaming has been integrated. Do not present these as real detections.
- Frontend production build not tested here; run `npm run build` locally. This proxy is for local development; deployment needs an API base URL and appropriate CORS or a same-origin proxy.
