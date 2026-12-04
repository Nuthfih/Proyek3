import base64
import os
import sys
import unittest
import cv2
import numpy as np
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app
from app.extractor import normalize_landmarks_wrist


class TestIsyaratKuAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ready")
        self.assertIn("models_loaded", data)
        self.assertIn("random_forest_letter", data["models_loaded"])
        self.assertIn("ffnn_letter", data["models_loaded"])
        self.assertIn("lstm_word", data["models_loaded"])

    def test_predict_letter_requires_input(self):
        res = self.client.post("/api/predict/letter", json={})
        self.assertEqual(res.status_code, 400)

    def test_predict_letter_rejects_wrong_feature_length(self):
        res = self.client.post("/api/predict/letter", json={"features": [0.1, 0.2, 0.3]})
        self.assertEqual(res.status_code, 400)

    def test_predict_letter_with_63_features(self):
        features = [0.0] * 63
        res = self.client.post(
            "/api/predict/letter",
            json={"features": features, "model_type": "random_forest", "threshold": 0.7},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["hand_detected"])
        self.assertIn(data["model_used"], ("random_forest", "heuristic"))

    def test_predict_letter_blank_image_no_hand(self):
        blank = np.zeros((120, 160, 3), dtype=np.uint8)
        ok, buf = cv2.imencode(".jpg", blank)
        self.assertTrue(ok)
        b64 = base64.b64encode(buf.tobytes()).decode("ascii")
        res = self.client.post(
            "/api/predict/letter",
            json={"image_base64": f"data:image/jpeg;base64,{b64}"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertFalse(data["hand_detected"])
        self.assertIsNone(data["label"])

    def test_predict_word_with_sequence(self):
        seq = [[0.0] * 63 for _ in range(5)]
        res = self.client.post("/api/predict/word", json={"sequence_features": seq})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn(data["model_used"], ("lstm", "heuristic"))

    def test_normalize_landmarks_wrist(self):
        pts = np.zeros((21, 3), dtype=np.float32)
        pts[0] = [0.5, 0.5, 0.0]
        pts[8] = [0.7, 0.1, -0.1]
        norm = normalize_landmarks_wrist(pts)
        self.assertEqual(norm.shape, (63,))
        self.assertTrue(np.allclose(norm[:3], [0.0, 0.0, 0.0]))
        self.assertLessEqual(float(np.max(np.abs(norm))), 1.0 + 1e-6)


if __name__ == "__main__":
    unittest.main()
