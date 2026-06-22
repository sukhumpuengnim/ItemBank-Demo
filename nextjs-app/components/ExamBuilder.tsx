"use client";

import { useState, type FormEvent } from "react";
import { thinkingLevels, type CurriculumMap, type ExamQuestion, type ThinkingLevel } from "@/lib/exam";
import { ExamResult } from "./ExamResult";

type Status = "idle" | "loading" | "success" | "error";

function SectionHeader({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-teal-700 text-sm font-bold text-white">{number}</span>
      <div><h2 className="font-bold">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>
    </div>
  );
}

export function ExamBuilder({ curriculum }: { curriculum: CurriculumMap }) {
  const subjects = Object.keys(curriculum);
  const [subject, setSubject] = useState(subjects[0]);
  const [strandId, setStrandId] = useState("");
  const [standardId, setStandardId] = useState("");
  const [indicatorId, setIndicatorId] = useState("");
  const [thinking, setThinking] = useState<ThinkingLevel>("เข้าใจ");
  const [prompt, setPrompt] = useState("");
  const [question, setQuestion] = useState<ExamQuestion | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const selectedCurriculum = curriculum[subject];
  const strand = selectedCurriculum.strands.find((item) => item.id === Number(strandId));
  const standard = strand?.standards.find((item) => item.id === Number(standardId));

  function chooseSubject(value: string) {
    setSubject(value);
    setStrandId("");
    setStandardId("");
    setIndicatorId("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setQuestion(null);
    setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, strandId: Number(strandId), standardId: Number(standardId), indicatorId: Number(indicatorId), thinking, prompt }),
      });
      const data = (await response.json()) as { question?: ExamQuestion; error?: string };
      if (!response.ok || !data.question) throw new Error(data.error || "สร้างข้อสอบไม่สำเร็จ");
      setQuestion(data.question);
      setStatus("success");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "สร้างข้อสอบไม่สำเร็จ กรุณาลองใหม่");
      setStatus("error");
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,40fr)_minmax(0,60fr)]">
      <form className="space-y-5" onSubmit={submit}>
        <section className="border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader number="1" title="กำหนดวิชาและหลักสูตร" description="ข้อมูลหลักสูตรจากไฟล์ JSON ภายในระบบ" />
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">วิชา</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {subjects.map((item) => (
                <label className="cursor-pointer" key={item}>
                  <input className="peer sr-only" type="radio" name="subject" value={item} checked={subject === item} onChange={() => chooseSubject(item)} />
                  <span className="block border border-slate-200 px-3 py-3 text-center text-sm font-medium transition peer-checked:border-teal-700 peer-checked:bg-teal-50 peer-checked:text-teal-800 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">{item}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 grid gap-4">
            <label className="text-sm font-semibold">
              สาระที่
              <select required value={strandId} onChange={(event) => { setStrandId(event.target.value); setStandardId(""); setIndicatorId(""); }} className="mt-2 w-full border border-slate-300 bg-white px-3 py-3 font-normal outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700">
                <option value="">เลือกสาระ</option>
                {selectedCurriculum.strands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">
              มาตรฐานการเรียนรู้
              <select required disabled={!strand} value={standardId} onChange={(event) => { setStandardId(event.target.value); setIndicatorId(""); }} className="mt-2 w-full border border-slate-300 bg-white px-3 py-3 font-normal outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700 disabled:bg-slate-100">
                <option value="">{strand ? "เลือกมาตรฐานการเรียนรู้" : "เลือกสาระก่อน"}</option>
                {strand?.standards.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">
              ตัวชี้วัด
              <select required disabled={!standard} value={indicatorId} onChange={(event) => setIndicatorId(event.target.value)} className="mt-2 w-full border border-slate-300 bg-white px-3 py-3 font-normal outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700 disabled:bg-slate-100">
                <option value="">{standard ? "เลือกตัวชี้วัด" : "เลือกมาตรฐานก่อน"}</option>
                {standard?.indicators.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-3 text-xs text-slate-500">ชุดข้อมูลอ้างอิง ป.6 ปี {selectedCurriculum.year} · curriculum.json</p>
        </section>

        <section className="border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader number="2" title="กำหนดระดับการคิด" description="เลือกพฤติกรรมที่ต้องการวัด 1 ระดับ" />
          <fieldset>
            <legend className="sr-only">ระดับการคิดหรือพฤติกรรม</legend>
            <div className="flex flex-wrap gap-2">
              {thinkingLevels.map((item) => (
                <label className="cursor-pointer" key={item}>
                  <input className="peer sr-only" type="radio" name="thinking" value={item} checked={thinking === item} onChange={() => setThinking(item)} />
                  <span className="block rounded-full border border-slate-300 px-4 py-2 text-sm peer-checked:border-teal-700 peer-checked:bg-teal-700 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">{item}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader number="3" title="คำสั่งเพิ่มเติม" description="ระบุบริบทหรือรูปแบบโจทย์ที่ต้องการ" />
          <label htmlFor="prompt" className="sr-only">คำสั่งเพิ่มเติม</label>
          <textarea id="prompt" required maxLength={1000} rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} className="w-full resize-y border border-slate-300 px-3 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-1 focus:ring-teal-700" placeholder="เช่น สร้างโจทย์จากสถานการณ์ในชีวิตประจำวัน ใช้ข้อมูลใกล้ตัวนักเรียน และหลีกเลี่ยงคำศัพท์ยาก" />
          <div className="mt-2 flex justify-between gap-3 text-xs text-slate-500">
            <span>AI จะยึดหลักสูตรและระดับการคิดที่เลือกเป็นเงื่อนไขหลัก</span>
            <span className="shrink-0">{prompt.length}/1000</span>
          </div>
        </section>

        <button type="submit" disabled={status === "loading"} className="w-full bg-teal-700 px-5 py-3.5 font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:cursor-wait disabled:bg-slate-400">
          {status === "loading" ? "กำลังสร้างข้อสอบ..." : "สร้างข้อสอบด้วย AI"}
        </button>
      </form>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <ExamResult question={question} status={status} />
        {error && <p role="alert" className="mt-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      </aside>
    </main>
  );
}
