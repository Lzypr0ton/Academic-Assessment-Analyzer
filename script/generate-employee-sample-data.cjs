const fs = require("fs");
const path = require("path");

const outDir = path.join(process.cwd(), "sample-data");
fs.mkdirSync(outDir, { recursive: true });

const matchedCount = 34;
const preOnlyCount = 3;
const postOnlyCount = 3;
const qs = 20;

const headers = [
  "employee_id",
  "employee_name",
  ...Array.from({ length: qs }, (_, i) => `Q${i + 1}`),
];

let seed = 20260306;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const csvRow = (arr) =>
  arr
    .map((v) => {
      const s = String(v);
      if (s.includes(",")) return `"${s.replace(/"/g, '""')}"`;
      return s;
    })
    .join(",");

const mkRow = (idNum, baseLabel) => {
  const id = `EMP${String(idNum).padStart(4, "0")}`;
  const name = `${baseLabel} ${String(idNum).padStart(2, "0")}`;
  return { id, name };
};

const mkAnswers = (base, improvement = 0) => {
  const answers = [];
  for (let q = 1; q <= qs; q++) {
    const difficulty = 0.35 + (q % 5) * 0.1;
    const p = Math.max(0.05, Math.min(0.97, base - (difficulty - 0.45) + improvement + (rand() - 0.5) * 0.08));
    answers.push(rand() < p ? 1 : 0);
  }
  return answers;
};

const preRows = [headers];
const postRows = [headers];

for (let i = 1; i <= matchedCount; i++) {
  const { id, name } = mkRow(i, "Employee");
  const base = 0.28 + rand() * 0.35;
  const gain = 0.08 + rand() * 0.3;
  const preAns = mkAnswers(base, 0);
  const postAns = preAns.map((v, idx) => {
    let p = v ? 0.8 : 0.2 + gain;
    if (v === 1 && rand() < 0.08) p = 0.2; // regression chance
    if (v === 0 && rand() < 0.25) p = 0.8; // learning chance
    return rand() < p ? 1 : 0;
  });
  preRows.push([id, name, ...preAns]);
  postRows.push([id, name, ...postAns]);
}

for (let i = matchedCount + 1; i <= matchedCount + preOnlyCount; i++) {
  const { id, name } = mkRow(i, "PreOnly");
  const preAns = mkAnswers(0.2 + rand() * 0.3, 0);
  preRows.push([id, name, ...preAns]);
}

for (
  let i = matchedCount + preOnlyCount + 1;
  i <= matchedCount + preOnlyCount + postOnlyCount;
  i++
) {
  const { id, name } = mkRow(i, "PostOnly");
  const postAns = mkAnswers(0.3 + rand() * 0.4, 0.15);
  postRows.push([id, name, ...postAns]);
}

fs.writeFileSync(path.join(outDir, "employee-pre-test-37.csv"), preRows.map(csvRow).join("\n"));
fs.writeFileSync(path.join(outDir, "employee-post-test-37.csv"), postRows.map(csvRow).join("\n"));

const mapping = [
  "Q1: Foundations",
  "Q2: Foundations",
  "Q3: Core Concepts",
  "Q4: Core Concepts",
  "Q5: Application",
  "Q6: Application",
  "Q7: Analysis",
  "Q8: Analysis",
  "Q9: Problem Solving",
  "Q10: Problem Solving",
  "Q11: Foundations",
  "Q12: Core Concepts",
  "Q13: Application",
  "Q14: Analysis",
  "Q15: Problem Solving",
  "Q16: Foundations",
  "Q17: Core Concepts",
  "Q18: Application",
  "Q19: Analysis",
  "Q20: Problem Solving",
];
fs.writeFileSync(path.join(outDir, "employee-topic-mapping.txt"), mapping.join("\n"));
console.log("Employee sample data generated in sample-data/");
