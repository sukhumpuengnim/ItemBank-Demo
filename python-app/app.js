const form = document.querySelector("#exam-form");
const strand = document.querySelector("#strand");
const standard = document.querySelector("#standard");
const indicator = document.querySelector("#indicator");
const meta = document.querySelector("#curriculum-meta");
const prompt = document.querySelector("#prompt");
const count = document.querySelector("#prompt-count");
const button = document.querySelector("#generate");
const result = document.querySelector("#result");
const resultQuestion = document.querySelector("#result-question");
const diagramSection = document.querySelector("#diagram-section");
const resultDiagram = document.querySelector("#result-diagram");
const resultChoices = document.querySelector("#result-choices");
const resultAnswer = document.querySelector("#result-answer");
const resultExplanation = document.querySelector("#result-explanation");
const resultAlignment = document.querySelector("#result-alignment");
const empty = document.querySelector("#empty-state");
const status = document.querySelector("#result-status");
const errorBox = document.querySelector("#form-error");
let curriculum;

function setOptions(select, items, placeholder) {
  select.replaceChildren(new Option(placeholder, ""), ...items.map(item => new Option(item.name, item.id)));
  select.disabled = !items.length;
}

async function loadCurriculum() {
  const subject = new FormData(form).get("subject");
  strand.disabled = standard.disabled = indicator.disabled = true;
  strand.replaceChildren(new Option("กำลังโหลด...", ""));
  setOptions(standard, [], "เลือกสาระก่อน");
  setOptions(indicator, [], "เลือกมาตรฐานก่อน");
  meta.textContent = "กำลังโหลดข้อมูลหลักสูตร...";
  errorBox.classList.add("hidden");
  try {
    const response = await fetch(`/api/curriculum?subject=${encodeURIComponent(subject)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    curriculum = data;
    setOptions(strand, data.strands, "เลือกสาระ");
    meta.textContent = `ชุดข้อมูลอ้างอิง ป.6 ปี ${data.year} · curriculum.json`;
  } catch (error) {
    curriculum = undefined;
    setOptions(strand, [], "โหลดข้อมูลไม่สำเร็จ");
    meta.textContent = error.message || "โหลดข้อมูลไม่สำเร็จ";
  }
}

strand.addEventListener("change", () => {
  const selected = curriculum?.strands.find(item => item.id === Number(strand.value));
  setOptions(standard, selected?.standards || [], "เลือกมาตรฐานการเรียนรู้");
  setOptions(indicator, [], "เลือกมาตรฐานก่อน");
});

standard.addEventListener("change", () => {
  const selectedStrand = curriculum?.strands.find(item => item.id === Number(strand.value));
  const selected = selectedStrand?.standards.find(item => item.id === Number(standard.value));
  setOptions(indicator, selected?.indicators || [], "เลือกตัวชี้วัด");
});

form.querySelectorAll('input[name="subject"]').forEach(input => input.addEventListener("change", loadCurriculum));
prompt.addEventListener("input", () => { count.textContent = `${prompt.value.length}/1000`; });

function svgNode(name, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  if (text) node.textContent = text;
  return node;
}

function renderDiagram(diagram) {
  diagramSection.classList.toggle("hidden", !diagram);
  resultDiagram.replaceChildren();
  if (!diagram) return;
  const points = [
    {x: 55, y: 220, lx: 38, ly: 244, ax: 82, ay: 195},
    {x: 305, y: 220, lx: 310, ly: 244, ax: 268, ay: 195},
    {x: 250, y: 60, lx: 255, ly: 48, ax: 218, ay: 90},
    {x: 115, y: 60, lx: 95, ly: 48, ax: 128, ay: 90},
  ];
  const svg = svgNode("svg", {viewBox: "0 0 360 270", role: "img", class: "mx-auto h-auto w-full max-w-sm"});
  svg.setAttribute("aria-label", `รูปสี่เหลี่ยมคางหมู ABCD ${diagram.vertices.map(v => `มุม ${v.label} ${v.angle}`).join(" ")}`);
  svg.append(svgNode("polygon", {points: points.map(p => `${p.x},${p.y}`).join(" "), fill: "#f0fdfa", stroke: "#0f766e", "stroke-width": "3", "stroke-linejoin": "round"}));
  diagram.vertices.forEach((vertex, index) => {
    const point = points[index];
    svg.append(
      svgNode("text", {x: point.lx, y: point.ly, fill: "#0f172a", "font-size": "18", "font-weight": "700"}, vertex.label),
      svgNode("text", {x: point.ax, y: point.ay, fill: "#0f766e", "font-size": "16", "font-weight": "700", "text-anchor": "middle"}, vertex.angle),
    );
  });
  svg.append(svgNode("text", {x: "180", y: "258", fill: "#475569", "font-size": "14", "text-anchor": "middle"}, "AB ∥ CD"));
  resultDiagram.append(svg);
}

function renderQuestion(question) {
  const labels = ["ก", "ข", "ค", "ง"];
  resultQuestion.textContent = question.question;
  renderDiagram(question.diagram);
  resultChoices.replaceChildren(...question.choices.map((choice, index) => {
    const item = document.createElement("li");
    item.className = "flex gap-3 border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6";
    const label = document.createElement("span");
    label.className = "grid size-7 shrink-0 place-items-center rounded-full bg-white font-bold text-teal-800 ring-1 ring-slate-300";
    label.textContent = labels[index];
    const text = document.createElement("span");
    text.textContent = choice;
    item.append(label, text);
    return item;
  }));
  const answerIndex = labels.indexOf(question.answer);
  resultAnswer.textContent = `${question.answer}. ${question.choices[answerIndex]}`;
  resultExplanation.textContent = question.explanation;
  resultAlignment.textContent = question.alignment;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  errorBox.classList.add("hidden");
  if (!form.reportValidity()) return;
  button.disabled = true;
  button.textContent = "กำลังสร้างข้อสอบ...";
  status.textContent = "กำลังประมวลผล";
  status.className = "rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800";
  try {
    const values = new FormData(form);
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        subject: values.get("subject"),
        strandId: Number(strand.value),
        standardId: Number(standard.value),
        indicatorId: Number(indicator.value),
        thinking: values.get("thinking"),
        prompt: prompt.value,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    renderQuestion(data.question);
    result.classList.remove("hidden");
    empty.classList.add("hidden");
    status.textContent = "สร้างสำเร็จ";
    status.className = "rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800";
  } catch (error) {
    errorBox.textContent = error.message || "สร้างข้อสอบไม่สำเร็จ กรุณาลองใหม่";
    errorBox.classList.remove("hidden");
    status.textContent = "ไม่สำเร็จ";
    status.className = "rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800";
  } finally {
    button.disabled = false;
    button.textContent = "สร้างข้อสอบด้วย AI";
  }
});

loadCurriculum();
