import { ExamBuilder } from "@/components/ExamBuilder";
import curriculum from "@/data/curriculum.json";
import type { CurriculumMap } from "@/lib/exam";

export default function Home() {
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-lg bg-teal-700 text-sm font-bold text-white">AI</div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">O-NET AI Item Builder</h1>
              <p className="text-xs text-slate-500">ระบบสาธิตออกข้อสอบ ชั้นประถมศึกษาปีที่ 6 · Next.js</p>
            </div>
          </div>
          <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">DEMO</span>
        </div>
      </header>
      <ExamBuilder curriculum={curriculum as CurriculumMap} />
    </>
  );
}
