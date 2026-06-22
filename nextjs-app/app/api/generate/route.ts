import curriculum from "@/data/curriculum.json";
import {
  buildMessages,
  InputError,
  parseGenerateRequest,
  parseQuestionContent,
  resolveSelection,
  type CurriculumMap,
} from "@/lib/exam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 16_384) return Response.json({ error: "ข้อมูลคำขอมีขนาดใหญ่เกินไป" }, { status: 413 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "ข้อมูล JSON ไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const data = resolveSelection(parseGenerateRequest(input), curriculum as CurriculumMap);
    const key = process.env.DEEPSEEK_API_KEY;
    if (!key) return Response.json({ error: "ยังไม่ได้ตั้งค่า DEEPSEEK_API_KEY" }, { status: 500 });

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "deepseek-v4-flash",
        messages: buildMessages(data),
        thinking: { type: "disabled" },
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_tokens: 1200,
        stream: false,
      }),
      signal: AbortSignal.timeout(55_000),
    });
    if (!response.ok) throw new Error("DeepSeek request failed");
    const result = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = result.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("DeepSeek response missing content");
    return Response.json({ question: parseQuestionContent(content) });
  } catch (error) {
    if (error instanceof InputError) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ error: "DeepSeek ตอบกลับไม่สำเร็จ กรุณาลองใหม่" }, { status: 502 });
  }
}
