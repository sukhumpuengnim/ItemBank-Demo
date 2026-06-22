import assert from "node:assert/strict";
import test from "node:test";

import curriculum from "../data/curriculum.json" with { type: "json" };
import { parseGenerateRequest, parseQuestionContent, resolveSelection } from "./exam.ts";

const request = {
  subject: "ภาษาไทย",
  strandId: 23,
  standardId: 37,
  indicatorId: 35,
  thinking: "เข้าใจ",
  prompt: "ใช้ป้ายประกาศในโรงเรียน",
};

test("validates and resolves a related curriculum selection", () => {
  const parsed = parseGenerateRequest(request);
  const resolved = resolveSelection(parsed, curriculum);
  assert.equal(resolved.indicator, "ป.6/2 อธิบายความหมายของคำประโยค และข้อความ ที่เป็นโวหาร");
});

test("rejects unrelated curriculum ids", () => {
  assert.throws(() => resolveSelection({ ...request, indicatorId: 999 }, curriculum));
});

test("parses a structured question and rejects incomplete diagrams", () => {
  const question = {
    question: "จงหามุม D",
    choices: ["70°", "80°", "90°", "100°"],
    answer: "ง",
    explanation: "ผลรวมมุมภายในเท่ากับ 360°",
    alignment: "วัดการคำนวณมุม",
    diagram: null,
  };
  assert.deepEqual(parseQuestionContent(JSON.stringify(question)), question);
  question.diagram = { type: "trapezoid", vertices: [{ label: "A", angle: "65°" }] };
  assert.throws(() => parseQuestionContent(JSON.stringify(question)));
});
