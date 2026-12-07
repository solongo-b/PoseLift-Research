import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from main import app
from ai_service import retrieve

class APITest(unittest.TestCase):
    def setUp(self): self.client=TestClient(app)
    def test_health(self): self.assertEqual(self.client.get('/api/health').json()['status'],'ok')
    def test_metrics(self): self.assertAlmostEqual(self.client.get('/api/metrics').json()['models'][0]['roc_auc'],.665784,places=5)
    def test_models(self): self.assertFalse(self.client.get('/api/models').json()['inference_ready'])
    def test_questions(self): self.assertEqual(len(self.client.get('/api/evaluation/questions').json()['questions']),20)
    def test_retrieval(self): self.assertIn('metrics',[x['id'] for x in retrieve('STG-NF ROC-AUC хэд вэ?')])
    def test_no_key(self):
        with patch.dict(os.environ,{'GEMINI_API_KEY':''}): self.assertEqual(self.client.post('/api/chat',json={'question':'PoseLift гэж юу вэ?'}).status_code,503)
    def test_chat_mock(self):
        with patch('main.ask',return_value={'answer':'Тест','model':'mock','retrieved_sources':[]}): self.assertEqual(self.client.post('/api/chat',json={'question':'test'}).json()['answer'],'Тест')
    def test_analyze_unavailable(self): self.assertEqual(self.client.post('/api/analyze').status_code,503)
if __name__=='__main__': unittest.main()
