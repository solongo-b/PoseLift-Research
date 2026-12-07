# PoseLift AI — Backend & GenAI (Checkpoint 2)

FastAPI + Gemini REST API + local TF-IDF retrieval. This is a research assistant, not an operational theft detection system. No video inference or individual criminal-intent prediction is implemented. The ML research files remain unchanged.

## 1. Windows PowerShell дээр ажиллуулах

Repository-ийн үндсэн хавтаснаас:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
```

`GEMINI_API_KEY`-д өөрийн API key оруулна: https://aistudio.google.com/apikey . `GEMINI_MODEL`-д өөрийн key-д ашиглах боломжтой Gemini model нэрийг тохируулна. Жишээний model нэр ажиллахгүй бол https://ai.google.dev/gemini-api/docs/models -оос болон өөрийн API key-ийн model жагсаалтаас шалгана. API key-г frontend эсвэл GitHub-д оруулахгүй.

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Swagger: http://127.0.0.1:8000/docs

## 2. API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend status, key configured, ML readiness |
| GET | `/api/models` | ML experiment configuration |
| GET | `/api/metrics` | Original comparison metrics from CSV |
| POST | `/api/retrieve` | Retrieved knowledge chunks, no Gemini key needed |
| POST | `/api/chat` | Gemini grounded answer and retrieved sources |
| GET | `/api/evaluation/questions` | 20 questions, no answer keys |
| POST | `/api/analyze` | Explicit 503 until actual ML inference is implemented |

POST `/api/chat` and `/api/retrieve` request:
```json
{"question":"STG-NF-ийн ROC-AUC хэд вэ?"}
```

`retrieved_sources` lists candidates passed to Gemini, not verified citations or proof of correctness. The assistant is for research knowledge questions only; do not submit videos or identifying customer information.

## 3. Checkpoint 2 — 20 test questions

Open a second terminal in `backend`.

```powershell
.\.venv\Scripts\python.exe evaluation/evaluate.py retrieve
.\.venv\Scripts\python.exe evaluation/evaluate.py generate
```

The second command calls the configured Gemini model 20 times and writes `evaluation/answers.csv`. API errors are captured. Open it in Excel or VS Code, compare `answer` to `expected`, and fill `correct` with `1` (fully correct) or `0` (incorrect, missing required facts, unsupported claim, or API error). Use `review_note` for rationale. Accept equivalent number formats and paraphrases. Check the answer itself, not just whether a source was retrieved. Save CSV as UTF-8. Do not grade an API error as correct.

```powershell
.\.venv\Scripts\python.exe evaluation/evaluate.py score
```

This produces `evaluation/summary.json`: correct/20 × 100, including API errors as incorrect. A fresh generation requires renaming or removing the old `answers.csv`. Keep reviewed results privately; remove sensitive content before any sharing. These 20 factual questions form an initial internal test, not an independent generalization benchmark. Retrieval hit@4 is separate from generated-answer accuracy. No live Gemini responses were generated during preparation of this package.

## 4. React integration example

Run the exported frontend locally (not directly inside a remote AI Studio preview). Use Vite environment variable `VITE_API_URL=http://127.0.0.1:8000`. Set backend `CORS_ORIGINS` to the actual frontend origin and restart if needed.

```js
export async function askPoseLift(question) {
  const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
  const response = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'API error');
  return data; // answer, model, retrieved_sources
}
```

## 5. Backend tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Tests cover health, actual CSV metrics, configuration, question count, retrieval, missing credentials, mocked chat and unavailable ML inference. The mock tests response wiring, not Gemini accuracy.

## 6. Remaining dependencies

- API key and an enabled model for real GenAI evaluation.
- Trained STG-NF checkpoint and matching inference config/pose preprocessing; serialized Isolation Forest estimator or training data.
- Exported frontend source for actual integration.
- Independent threshold validation and operational deployment evaluation are not complete.

Knowledge base uses the final ML_HANDOVER and final comparison CSV instead of older README/limitations claims that only mention synthetic Isolation Forest experiments. Raw datasets and individual scores are not required by this backend.

Suggested Git commit (from repository root): `git add backend .gitignore` then `git commit -m "Add PoseLift GenAI RAG and FastAPI backend"`. No remote commit has been made by ChatGPT.
