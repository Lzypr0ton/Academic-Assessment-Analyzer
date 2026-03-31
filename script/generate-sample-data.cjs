const fs = require("fs");
const path = require("path");

const outDir = path.join(process.cwd(), "sample-data");
fs.mkdirSync(outDir, { recursive: true });

const students = 36;
const qs = 20;
const headers = [
  "Student_ID",
  "Student_Name",
  ...Array.from({ length: qs }, (_, i) => `Q${i + 1}`),
];

let seed = 20260306;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const rowToCsv = (arr) =>
  arr
    .map((v) => {
      const s = String(v);
      if (s.includes(",")) return `"${s.replace(/"/g, '""')}"`;
      return s;
    })
    .join(",");

const preRows = [headers];
const postRows = [headers];

for (let i = 1; i <= students; i++) {
  const id = `STU${String(i).padStart(3, "0")}`;
  const name = `Student ${String(i).padStart(2, "0")}`;
  const base = 0.25 + rand() * 0.4;
  const improvement = 0.08 + rand() * 0.28;
  const pre = [id, name];
  const post = [id, name];

  for (let q = 1; q <= qs; q++) {
    const difficulty = 0.35 + (q % 5) * 0.1;
    const preP = Math.max(
      0.05,
      Math.min(0.92, base - (difficulty - 0.45) + (rand() - 0.5) * 0.1),
    );
    const preVal = rand() < preP ? 1 : 0;

    let postP = Math.max(
      0.05,
      Math.min(0.97, preP + improvement + (rand() - 0.5) * 0.08),
    );
    if (preVal === 1 && rand() < 0.09) postP = Math.min(postP, 0.35);
    if (preVal === 0 && rand() < 0.12) postP = Math.max(postP, 0.7);
    const postVal = rand() < postP ? 1 : 0;

    pre.push(preVal);
    post.push(postVal);
  }

  preRows.push(pre);
  postRows.push(post);
}

fs.writeFileSync(
  path.join(outDir, "sample-pre-test-36.csv"),
  preRows.map(rowToCsv).join("\n"),
);
fs.writeFileSync(
  path.join(outDir, "sample-post-test-36.csv"),
  postRows.map(rowToCsv).join("\n"),
);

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

fs.writeFileSync(path.join(outDir, "sample-topic-mapping.txt"), mapping.join("\n"));
console.log("Sample data generated in sample-data/");
