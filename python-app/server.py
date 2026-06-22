import json
import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).parent
CURRICULUM = json.loads((ROOT / "curriculum.json").read_text(encoding="utf-8"))
SUBJECTS = set(CURRICULUM)
THINKING_LEVELS = {"เข้าใจ", "นำไปใช้", "วิเคราะห์", "ประเมินค่า", "สร้างสรรค์"}


def validate_payload(data):
    if not isinstance(data, dict) or data.get("subject") not in SUBJECTS:
        raise ValueError("กรุณาเลือกวิชาให้ถูกต้อง")
    if data.get("thinking") not in THINKING_LEVELS:
        raise ValueError("กรุณาเลือกระดับการคิด")
    if not isinstance(data.get("prompt"), str) or not data["prompt"].strip():
        raise ValueError("กรุณาระบุคำสั่งเพิ่มเติม")
    if len(data["prompt"]) > 1000:
        raise ValueError("คำสั่งเพิ่มเติมต้องไม่เกิน 1,000 ตัวอักษร")
    for key in ("strandId", "standardId", "indicatorId"):
        if not isinstance(data.get(key), int) or data[key] <= 0:
            raise ValueError("กรุณาเลือกข้อมูลหลักสูตรให้ครบ")
    return data


def build_messages(data):
    system = (
        "คุณเป็นผู้เชี่ยวชาญการออกข้อสอบ O-NET ชั้นประถมศึกษาปีที่ 6 "
        "สร้างข้อสอบปรนัย 4 ตัวเลือก 1 คำตอบ จำนวน 1 ข้อ ใช้ภาษาชัดเจนเหมาะกับวัย "
        "คำตอบลวงต้องสมเหตุผล และต้องมีเฉลยพร้อมคำอธิบายสั้น ๆ ห้ามออกนอกขอบเขตที่กำหนด "
        "ใช้ภาษาเดียวกับวิชาที่เลือกและห้ามปนภาษาอื่น "
        'ตอบเป็น JSON เท่านั้นตามรูปแบบนี้: {"question":"โจทย์",'
        '"choices":["ตัวเลือก ก","ตัวเลือก ข","ตัวเลือก ค","ตัวเลือก ง"],'
        '"answer":"ก","explanation":"คำอธิบายเฉลย",'
        '"alignment":"เหตุผลที่สอดคล้องกับตัวชี้วัดและระดับการคิด",'
        '"diagram":null}'
    )
    user = f"""ออกข้อสอบตามเงื่อนไขต่อไปนี้
วิชา: {data['subject']}
สาระ: {data['strand']}
มาตรฐานการเรียนรู้: {data['standard']}
ตัวชี้วัด: {data['indicator']}
ระดับการคิด/พฤติกรรม: {data['thinking']}
คำสั่งเพิ่มเติม: {data['prompt']}

ตอบเป็น JSON ตามรูปแบบที่กำหนด โดย choices เรียงตรงกับ ก ข ค ง และ answer ต้องเป็น ก ข ค หรือ ง
ถ้าคำสั่งขอรูปสี่เหลี่ยมคางหมู ให้ diagram เป็น
{{"type":"trapezoid","vertices":[{{"label":"A","angle":"65°"}},{{"label":"B","angle":"115°"}},{{"label":"C","angle":"80°"}},{{"label":"D","angle":"?"}}]}}
โดยค่ามุมต้องตรงกับโจทย์ ถ้าไม่ต้องใช้รูปให้ diagram เป็น null"""
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def get_curriculum(subject):
    try:
        return CURRICULUM[subject]
    except KeyError as error:
        raise ValueError("ไม่พบวิชาที่เลือก") from error


def resolve_selection(data):
    curriculum = get_curriculum(data["subject"])
    strand = next((x for x in curriculum["strands"] if x["id"] == data["strandId"]), None)
    standard = next((x for x in strand["standards"] if x["id"] == data["standardId"]), None) if strand else None
    indicator = next((x for x in standard["indicators"] if x["id"] == data["indicatorId"]), None) if standard else None
    if not all((strand, standard, indicator)):
        raise ValueError("ข้อมูลหลักสูตรไม่สัมพันธ์กัน กรุณาเลือกใหม่")
    return {
        "subject": data["subject"],
        "strand": strand["name"],
        "standard": standard["name"],
        "indicator": indicator["name"],
        "thinking": data["thinking"],
        "prompt": data["prompt"].strip(),
    }


def extract_content(result):
    try:
        content = json.loads(result["choices"][0]["message"]["content"])
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as error:
        raise RuntimeError("DeepSeek ตอบกลับไม่สมบูรณ์ กรุณาลองใหม่") from error
    text_fields = ("question", "explanation", "alignment")
    if (
        not isinstance(content, dict)
        or any(not isinstance(content.get(key), str) or not content[key].strip() for key in text_fields)
        or not isinstance(content.get("choices"), list)
        or len(content["choices"]) != 4
        or any(not isinstance(choice, str) or not choice.strip() for choice in content["choices"])
        or content.get("answer") not in ("ก", "ข", "ค", "ง")
    ):
        raise RuntimeError("DeepSeek ส่งรูปแบบข้อสอบไม่ถูกต้อง กรุณาลองใหม่")
    diagram = content.get("diagram")
    if diagram is not None:
        if (
            not isinstance(diagram, dict)
            or diagram.get("type") != "trapezoid"
            or not isinstance(diagram.get("vertices"), list)
            or len(diagram["vertices"]) != 4
            or any(
                not isinstance(vertex, dict)
                or vertex.get("label") != label
                or not isinstance(vertex.get("angle"), str)
                or not vertex["angle"].strip()
                or len(vertex["angle"]) > 12
                for vertex, label in zip(diagram["vertices"], ("A", "B", "C", "D"))
            )
        ):
            raise RuntimeError("DeepSeek ส่งข้อมูลรูปประกอบไม่ถูกต้อง กรุณาลองใหม่")
    return content


def generate_question(data):
    key = os.environ.get("DEEPSEEK_API_KEY")
    if not key:
        raise RuntimeError("ยังไม่ได้ตั้งค่า DEEPSEEK_API_KEY")
    body = json.dumps(
        {
            # Source: https://api-docs.deepseek.com/
            # "model": "deepseek-v4-flash",
            "model": "deepseek-v4-pro",
            "messages": build_messages(resolve_selection(validate_payload(data))),
            # V4 defaults to thinking mode; disable it so max_tokens is reserved for the final answer.
            # Source: https://api-docs.deepseek.com/guides/thinking_mode
            "thinking": {"type": "disabled"},
            # Source: https://api-docs.deepseek.com/guides/json_mode/
            "response_format": {"type": "json_object"},
            "temperature": 0.4,
            "max_tokens": 1200,
            "stream": False,
        },
        ensure_ascii=False,
    ).encode()
    request = urllib.request.Request(
        "https://api.deepseek.com/chat/completions",
        data=body,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.load(response)
        return extract_content(result)
    except (urllib.error.URLError, json.JSONDecodeError) as error:
        raise RuntimeError("DeepSeek ตอบกลับไม่สำเร็จ กรุณาลองใหม่") from error


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.security_headers()
        self.end_headers()
        self.wfile.write(body)

    def security_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:",
        )

    def serve_file(self, filename, content_type):
        body = (ROOT / filename).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.security_headers()
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        try:
            if parsed.path in ("/", "/index.html"):
                return self.serve_file("index.html", "text/html; charset=utf-8")
            if parsed.path == "/app.js":
                return self.serve_file("app.js", "text/javascript; charset=utf-8")
            if parsed.path == "/api/curriculum":
                subject = parse_qs(parsed.query).get("subject", [""])[0]
                return self.send_json(200, get_curriculum(subject))
            self.send_json(404, {"error": "ไม่พบหน้าที่เรียก"})
        except (ValueError, LookupError) as error:
            self.send_json(400, {"error": str(error)})
        except Exception:
            self.send_json(500, {"error": "ไม่สามารถโหลดข้อมูลได้"})

    def do_POST(self):
        if self.path != "/api/generate":
            return self.send_json(404, {"error": "ไม่พบหน้าที่เรียก"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0 or length > 16_384:
                raise ValueError("ข้อมูลคำขอมีขนาดไม่ถูกต้อง")
            data = json.loads(self.rfile.read(length))
            self.send_json(200, {"question": generate_question(data)})
        except (ValueError, json.JSONDecodeError) as error:
            self.send_json(400, {"error": str(error)})
        except RuntimeError as error:
            self.send_json(502, {"error": str(error)})
        except Exception:
            self.send_json(500, {"error": "เกิดข้อผิดพลาดภายในระบบ"})

    def log_message(self, format, *args):
        print(f"{self.address_string()} - {format % args}")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"O-NET AI Demo: http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
