import unittest
from unittest.mock import patch

from server import build_messages, extract_content, get_curriculum, validate_payload


class ServerTest(unittest.TestCase):
    def test_rejects_invalid_subject(self):
        with self.assertRaises(ValueError):
            validate_payload({"subject": "สังคมศึกษา"})

    def test_prompt_contains_every_selected_constraint(self):
        data = {
            "subject": "คณิตศาสตร์",
            "strand": "สาระ จำนวนและพีชคณิต",
            "standard": "ค 1.1",
            "indicator": "ค 1.1 ป.6/1",
            "thinking": "วิเคราะห์",
            "prompt": "ใช้สถานการณ์ซื้อของในตลาด",
        }
        messages = build_messages(data)
        prompt = messages[1]["content"]
        for value in data.values():
            self.assertIn(value, prompt)

    def test_rejects_empty_ai_response(self):
        with self.assertRaises(RuntimeError):
            extract_content({"choices": [{"message": {"content": ""}}]})

    def test_curriculum_loads_without_database_config(self):
        with patch.dict("os.environ", {}, clear=True):
            self.assertEqual(get_curriculum("ภาษาไทย")["year"], 2568)

    def test_extracts_structured_question(self):
        question = {
            "question": "2 + 2 เท่ากับเท่าใด",
            "choices": ["2", "3", "4", "5"],
            "answer": "ค",
            "explanation": "2 + 2 = 4",
            "alignment": "วัดการนำไปใช้",
        }
        result = {"choices": [{"message": {"content": __import__("json").dumps(question)}}]}
        self.assertEqual(extract_content(result), question)

    def test_rejects_incomplete_trapezoid_diagram(self):
        question = {
            "question": "จงหามุม D",
            "choices": ["70°", "80°", "90°", "100°"],
            "answer": "ง",
            "explanation": "ผลรวมมุมภายในเท่ากับ 360°",
            "alignment": "วัดการคำนวณมุม",
            "diagram": {
                "type": "trapezoid",
                "vertices": [{"label": "A", "angle": "65°"}],
            },
        }
        result = {"choices": [{"message": {"content": __import__("json").dumps(question)}}]}
        with self.assertRaises(RuntimeError):
            extract_content(result)


if __name__ == "__main__":
    unittest.main()
