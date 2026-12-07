import csv
import json
import os
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from ai_service import ask, retrieve, knowledge, AIUnavailable

ROOT = Path(__file__).resolve().parent.parent
app = FastAPI(title='PoseLift AI API', version='0.1.0')
app.add_middleware(CORSMiddleware, allow_origins=os.getenv('CORS_ORIGINS','http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000').split(','), allow_methods=['GET','POST'], allow_headers=['Content-Type'])
class Question(BaseModel):
    question: str = Field(min_length=1,max_length=2000)

@app.get('/api/health')
def health():
    key = os.getenv('GEMINI_API_KEY','').strip()
    return {'status':'ok','knowledge_documents':len(knowledge()[0]),'gemini_key_configured':bool(key and key != 'YOUR_API_KEY'),'ml_inference_ready':False}

@app.get('/api/models')
def models():
    config = json.loads((ROOT/'experiments/baseline/experiment_config.json').read_text(encoding='utf-8-sig'))
    return {'configuration':config,'inference_ready':False,'note':'Trained weights are not included.'}

@app.get('/api/metrics')
def metrics():
    with (ROOT/'results/evaluation/poselift_two_model_comparison.csv').open(encoding='utf-8-sig',newline='') as f:
        data = [{'model':r['Model'],'dataset':r['Dataset'],'frames':int(r['Frames']),'roc_auc':float(r['ROC_AUC']),'pr_auc_normal':float(r['PR_AUC_Normal'])} for r in csv.DictReader(f)]
    return {'positive_class':'Normal','evaluation':'offline academic; original scoring pipeline','models':data}

@app.post('/api/retrieve')
def search(body:Question):
    return {'sources':retrieve(body.question)}

@app.post('/api/chat')
def chat(body:Question):
    try:
        return ask(body.question)
    except AIUnavailable as exc:
        raise HTTPException(status_code=503,detail=str(exc)) from None

@app.get('/api/evaluation/questions')
def questions():
    path = ROOT/'backend/evaluation/questions.json'
    return {'questions':[{'id':q['id'],'question':q['question']} for q in json.loads(path.read_text(encoding='utf-8'))]}

@app.post('/api/analyze')
def analyze():
    raise HTTPException(503, 'ML inference unavailable: trained weights and matching preprocessing are required.')


class DemoExplanationRequest(BaseModel):
    mode: Literal['demo']
    score: float = Field(ge=0, le=1)

@app.post('/api/explain')
def explain(body: DemoExplanationRequest):
    # Only synthetic examples are accepted until an inference pipeline is connected.
    question = (f'Энэ нь зөвхөн зохиомол UI demo жишээ: {body.score:.1%} гэсэн '
                'жишээ anomaly score дэлгэцэд харагдаж байна. Бодит загварын үр дүн биш. '
                'Мэдлэгийн сангийн safety, limitations, anomaly score мэдээлэлд тулгуурлан '
                'анхааруулгыг хэрхэн ойлгохыг Монгол хэлээр 2-3 өгүүлбэрээр тайлбарла. '
                'Оноог хулгайн магадлал гэж тайлбарлахгүй, хүний үйлдэл болон санааг '
                'таамаглахгүй, бичлэг шинжилсэн гэж бүү хэл. ML inference холбогдоогүйг дурд.')
    try:
        result = ask(question)
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from None
    return {**result, 'mode': 'demo', 'inference_ready': False}
