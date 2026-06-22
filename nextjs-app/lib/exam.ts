export const thinkingLevels = ["เข้าใจ", "นำไปใช้", "วิเคราะห์", "ประเมินค่า", "สร้างสรรค์"] as const;

export type ThinkingLevel = (typeof thinkingLevels)[number];
export type Vertex = { label: "A" | "B" | "C" | "D"; angle: string };
export type Diagram = { type: "trapezoid"; vertices: Vertex[] };
export type ExamQuestion = {
  question: string;
  choices: string[];
  answer: "ก" | "ข" | "ค" | "ง";
  explanation: string;
  alignment: string;
  diagram: Diagram | null;
};

export type Indicator = { id: number; name: string };
export type Standard = { id: number; name: string; indicators: Indicator[] };
export type Strand = { id: number; name: string; standards: Standard[] };
export type Curriculum = { year: number; strands: Strand[] };
export type CurriculumMap = Record<string, Curriculum>;
export type GenerateRequest = {
  subject: string;
  strandId: number;
  standardId: number;
  indicatorId: number;
  thinking: ThinkingLevel;
  prompt: string;
};
export type ResolvedSelection = {
  subject: string;
  strand: string;
  standard: string;
  indicator: string;
  thinking: ThinkingLevel;
  prompt: string;
};

export class InputError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseGenerateRequest(value: unknown): GenerateRequest {
  if (!isRecord(value)) throw new InputError("ข้อมูลคำขอไม่ถูกต้อง");
  const { subject, strandId, standardId, indicatorId, thinking, prompt } = value;
  if (typeof subject !== "string" || !subject) throw new InputError("กรุณาเลือกวิชา");
  if (!thinkingLevels.includes(thinking as ThinkingLevel)) throw new InputError("กรุณาเลือกระดับการคิด");
  if (typeof prompt !== "string" || !prompt.trim()) throw new InputError("กรุณาระบุคำสั่งเพิ่มเติม");
  if (prompt.length > 1000) throw new InputError("คำสั่งเพิ่มเติมต้องไม่เกิน 1,000 ตัวอักษร");
  for (const id of [strandId, standardId, indicatorId]) {
    if (!Number.isInteger(id) || (id as number) <= 0) throw new InputError("กรุณาเลือกข้อมูลหลักสูตรให้ครบ");
  }
  return {
    subject,
    strandId: strandId as number,
    standardId: standardId as number,
    indicatorId: indicatorId as number,
    thinking: thinking as ThinkingLevel,
    prompt: prompt.trim(),
  };
}

export function resolveSelection(data: GenerateRequest, curriculum: CurriculumMap): ResolvedSelection {
  const subject = curriculum[data.subject];
  const strand = subject?.strands.find((item) => item.id === data.strandId);
  const standard = strand?.standards.find((item) => item.id === data.standardId);
  const indicator = standard?.indicators.find((item) => item.id === data.indicatorId);
  if (!subject || !strand || !standard || !indicator) {
    throw new InputError("ข้อมูลหลักสูตรไม่สัมพันธ์กัน กรุณาเลือกใหม่");
  }
  return {
    subject: data.subject,
    strand: strand.name,
    standard: standard.name,
    indicator: indicator.name,
    thinking: data.thinking,
    prompt: data.prompt,
  };
}

export function buildMessages(data: ResolvedSelection) {
  const system =
    "คุณเป็นผู้เชี่ยวชาญการออกข้อสอบ O-NET ชั้นประถมศึกษาปีที่ 6 " +
    "สร้างข้อสอบปรนัย 4 ตัวเลือก 1 คำตอบ จำนวน 1 ข้อ ใช้ภาษาชัดเจนเหมาะกับวัย " +
    "คำตอบลวงต้องสมเหตุผล มีเฉลยพร้อมคำอธิบายสั้น ๆ ห้ามออกนอกขอบเขตที่กำหนด " +
    "ใช้ภาษาเดียวกับวิชาที่เลือกและห้ามปนภาษาอื่น " +
    'ตอบเป็น JSON เท่านั้นตามรูปแบบนี้: {"question":"โจทย์","choices":["ตัวเลือก ก","ตัวเลือก ข","ตัวเลือก ค","ตัวเลือก ง"],' +
    '"answer":"ก","explanation":"คำอธิบายเฉลย","alignment":"เหตุผลที่สอดคล้องกับตัวชี้วัดและระดับการคิด","diagram":null}';
  const user = `ออกข้อสอบตามเงื่อนไขต่อไปนี้
วิชา: ${data.subject}
สาระ: ${data.strand}
มาตรฐานการเรียนรู้: ${data.standard}
ตัวชี้วัด: ${data.indicator}
ระดับการคิด/พฤติกรรม: ${data.thinking}
คำสั่งเพิ่มเติม: ${data.prompt}

ตอบเป็น JSON ตามรูปแบบที่กำหนด โดย choices เรียงตรงกับ ก ข ค ง และ answer ต้องเป็น ก ข ค หรือ ง
ถ้าคำสั่งขอรูปสี่เหลี่ยมคางหมู ให้ diagram เป็น
{"type":"trapezoid","vertices":[{"label":"A","angle":"65°"},{"label":"B","angle":"?"},{"label":"C","angle":"80°"},{"label":"D","angle":"100°"}]}
มุมที่โจทย์ถามต้องใช้ "?" เท่านั้นและต้องมีเพียง 1 จุด ห้ามใส่ค่าคำตอบลงในรูป ค่ามุมอื่นต้องตรงกับโจทย์
ถ้าไม่ต้องใช้รูปให้ diagram เป็น null`;
  return [{ role: "system", content: system }, { role: "user", content: user }];
}

export function parseQuestionContent(raw: string): ExamQuestion {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("DeepSeek ตอบกลับไม่สมบูรณ์");
  }
  if (!isRecord(value)) throw new Error("DeepSeek ส่งรูปแบบข้อสอบไม่ถูกต้อง");
  const { question, choices, answer, explanation, alignment, diagram = null } = value;
  const texts = [question, explanation, alignment];
  if (
    texts.some((text) => typeof text !== "string" || !text.trim()) ||
    !Array.isArray(choices) ||
    choices.length !== 4 ||
    choices.some((choice) => typeof choice !== "string" || !choice.trim()) ||
    !["ก", "ข", "ค", "ง"].includes(answer as string)
  ) {
    throw new Error("DeepSeek ส่งรูปแบบข้อสอบไม่ถูกต้อง");
  }
  if (diagram !== null) {
    if (!isRecord(diagram) || diagram.type !== "trapezoid" || !Array.isArray(diagram.vertices) || diagram.vertices.length !== 4) {
      throw new Error("DeepSeek ส่งข้อมูลรูปประกอบไม่ถูกต้อง");
    }
    for (const [index, vertex] of diagram.vertices.entries()) {
      if (
        !isRecord(vertex) ||
        vertex.label !== ["A", "B", "C", "D"][index] ||
        typeof vertex.angle !== "string" ||
        !vertex.angle.trim() ||
        vertex.angle.length > 12
      ) {
        throw new Error("DeepSeek ส่งข้อมูลรูปประกอบไม่ถูกต้อง");
      }
    }
    if (diagram.vertices.filter((vertex) => vertex.angle.trim() === "?").length !== 1) {
      throw new Error("DeepSeek ส่งข้อมูลรูปประกอบไม่ถูกต้อง");
    }
  }
  return value as ExamQuestion;
}
