import type { ExamQuestion } from "@/lib/exam";
import { TrapezoidDiagram } from "./TrapezoidDiagram";

type Status = "idle" | "loading" | "success" | "error";
const labels = ["ก", "ข", "ค", "ง"];
const statusStyle: Record<Status, string> = {
  idle: "bg-slate-100 text-slate-600",
  loading: "bg-amber-100 text-amber-800",
  success: "bg-emerald-100 text-emerald-800",
  error: "bg-red-100 text-red-800",
};
const statusText: Record<Status, string> = {
  idle: "รอสร้าง",
  loading: "กำลังประมวลผล",
  success: "สร้างสำเร็จ",
  error: "ไม่สำเร็จ",
};

export function ExamResult({ question, status }: { question: ExamQuestion | null; status: Status }) {
  const answerIndex = question ? labels.indexOf(question.answer) : -1;
  return (
    <section className="min-h-[540px] border border-slate-200 bg-white shadow-sm" aria-live="polite">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-bold">ข้อสอบที่สร้าง</h2>
          <p className="mt-0.5 text-xs text-slate-500">DeepSeek V4 Flash</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[status]}`}>{statusText[status]}</span>
      </div>
      {!question ? (
        <div className="grid min-h-[450px] place-items-center px-8 text-center">
          <div>
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-slate-100 text-2xl">✦</div>
            <h3 className="font-semibold">{status === "loading" ? "กำลังสร้างข้อสอบ" : "ยังไม่มีข้อสอบ"}</h3>
            <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
              {status === "loading" ? "DeepSeek กำลังประมวลผล กรุณารอสักครู่" : "เลือกเงื่อนไขให้ครบ แล้วกด “สร้างข้อสอบด้วย AI”"}
            </p>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          <section className="px-5 py-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-700">โจทย์</h3>
            <p className="whitespace-pre-wrap text-base font-medium leading-7">{question.question}</p>
          </section>
          {question.diagram && (
            <section className="bg-slate-50 px-5 py-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">รูปประกอบ</h3>
              <TrapezoidDiagram diagram={question.diagram} />
            </section>
          )}
          <section className="px-5 py-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">ตัวเลือก</h3>
            <ol className="grid gap-2">
              {question.choices.map((choice, index) => (
                <li key={labels[index]} className="flex gap-3 border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white font-bold text-teal-800 ring-1 ring-slate-300">
                    {labels[index]}
                  </span>
                  <span>{choice}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="bg-emerald-50 px-5 py-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-800">เฉลย</h3>
            <p className="font-bold text-emerald-900">{question.answer}. {question.choices[answerIndex]}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-900">{question.explanation}</p>
          </section>
          <section className="px-5 py-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">ความสอดคล้อง</h3>
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{question.alignment}</p>
          </section>
        </div>
      )}
    </section>
  );
}
