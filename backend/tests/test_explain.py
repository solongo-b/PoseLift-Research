import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from main import app
from ai_service import AIUnavailable

class ExplainTest(unittest.TestCase):
    def setUp(self): self.client = TestClient(app)
    def test_demo_explanation(self):
        with patch('main.ask', return_value={'answer':'Демо тайлбар','model':'mock','retrieved_sources':[]}) as ask:
            r = self.client.post('/api/explain', json={'mode':'demo','score':0.89})
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()['mode'], 'demo')
            self.assertFalse(r.json()['inference_ready'])
            self.assertIn('89.0%', ask.call_args.args[0])
    def test_real_mode_rejected(self):
        self.assertEqual(self.client.post('/api/explain',json={'mode':'real','score':.89}).status_code,422)
    def test_invalid_score_rejected(self):
        self.assertEqual(self.client.post('/api/explain',json={'mode':'demo','score':1.1}).status_code,422)
    def test_upstream_error(self):
        with patch('main.ask', side_effect=AIUnavailable('Gemini HTTP 429')):
            self.assertEqual(self.client.post('/api/explain',json={'mode':'demo','score':.5}).status_code,503)
