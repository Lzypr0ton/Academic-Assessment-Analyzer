import type { Express, Request, Response } from "express";
import type { Server } from "http";
import multer from "multer";
import Papa from "papaparse";
import * as XLSX from "xlsx";

type TransitionType = "regressed" | "mastered" | "struggling" | "improved";
type FacultySignal = "effective" | "needs_review" | "critical";
type DifficultyIndex = "easy" | "medium" | "hard";
type QualityFlag = "good" | "too_easy" | "too_hard" | "ambiguous";
type RiskBand = "low" | "medium" | "high";

interface EmployeeTransition {
  question: string;
  transition: TransitionType;
}

interface RiskFactorBreakdown {
  factor: string;
  weight: number;
  value: number;
  contribution: number;
}

interface RiskPrediction {
  riskScore: number;
  predictedFailProbability: number;
  riskBand: RiskBand;
  likelyToFailNextAssessment: boolean;
  drivers: string[];
  interventionPlan: string[];
  factorBreakdown: RiskFactorBreakdown[];
}

interface EmployeeResult {
  employee_id: string;
  employee_name: string;
  id: string;
  name: string;
  preScore: number;
  postScore: number;
  gain: number;
  normalizedGain: number;
  status: "improved" | "declined" | "same";
  masteredQuestions: number;
  improvedQuestions: number;
  regressedQuestions: number;
  strugglingQuestions: number;
  transitionByQuestion: EmployeeTransition[];
  riskPrediction: RiskPrediction;
}

interface QuestionAnalysis {
  question: string;
  topic: string;
  preCorrect: number;
  postCorrect: number;
  regressedCount: number;
  masteredCount: number;
  strugglingCount: number;
  improvedCount: number;
  preAccuracy: number;
  postAccuracy: number;
  netGain: number;
  facultySignal: FacultySignal;
  difficultyIndex: DifficultyIndex;
  recommendation: string;
  qualityAudit: {
    qualityFlag: QualityFlag;
    discriminationIndex: number;
    note: string;
  };
}

interface TopicAnalysis {
  topic: string;
  questionCount: number;
  avgPreAccuracy: number;
  avgPostAccuracy: number;
  avgNetGain: number;
  totalRegressed: number;
  totalStruggling: number;
  facultySignal: FacultySignal;
  priorityScore: number;
}

interface AnalysisResult {
  summary: {
    totalStudents: number;
    totalEmployees: number;
    questionsCount: number;
    discardedCount: number;
    meanPre: number;
    meanPost: number;
    meanGain: number;
    maxGain: number;
    stdDevPre: number;
    stdDevPost: number;
    medianPre: number;
    medianPost: number;
    meanNormalizedGain: number;
    improvedCount: number;
    unchangedCount: number;
    regressedCount: number;
  };
  statisticalSummary: {
    sampleSize: number;
    stdDevGain: number;
    stdErrorGain: number;
    confidence95Low: number;
    confidence95High: number;
    tStatistic: number;
    pValueApprox: number;
    significantAt05: boolean;
    effectSizeCohenD: number;
  };
  reportStatistics: {
    riskBandCounts: Record<RiskBand, number>;
    qualityCounts: Record<QualityFlag, number>;
    difficultyCounts: Record<DifficultyIndex, number>;
  };
  participantCoverage: {
    preOnly: Array<{ employee_id: string; employee_name: string }>;
    postOnly: Array<{ employee_id: string; employee_name: string }>;
    matched: number;
  };
  distribution: Array<{ range: string; pre: number; post: number }>;
  students: EmployeeResult[];
  questionAnalysis: QuestionAnalysis[];
  topicAnalysis: TopicAnalysis[];
  facultyEvaluation: {
    overallScore: number;
    overallRating: string;
    effectiveQuestions: number;
    reviewQuestions: number;
    criticalQuestions: number;
    hotspotQuestions: string[];
    topReteachTopics: string[];
    keyObservations: string[];
  };
  studentCohortSummary: {
    highPerformers: number;
    atRiskStudents: number;
    regressingStudents: number;
  };
}

const upload = multer({ storage: multer.memoryStorage() });

async function parseFile(file: Express.Multer.File): Promise<any[]> {
  const isExcel =
    file.originalname.endsWith(".xlsx") || file.originalname.endsWith(".xls");

  if (isExcel) {
    const workbook = XLSX.read(file.buffer, { type: "buffer" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(worksheet);
  }

  return new Promise((resolve, reject) => {
    Papa.parse(file.buffer.toString(), {
      header: true,
      complete: (results) => resolve(results.data),
      error: (error) => reject(error),
    });
  });
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumn(row: any, candidates: string[]): string | null {
  const normalizedCandidates = new Set(candidates.map(normalizeKey));
  for (const key of Object.keys(row || {})) {
    if (normalizedCandidates.has(normalizeKey(key))) return key;
  }
  return null;
}

function toBinary(value: unknown): 0 | 1 {
  if (typeof value === "number") return value > 0 ? 1 : 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value == null) return 0;
  const s = String(value).trim().toLowerCase();
  if (["1", "true", "t", "yes", "y", "correct", "right"].includes(s)) return 1;
  if (["0", "false", "f", "no", "n", "wrong", "incorrect"].includes(s)) return 0;
  const n = Number(s);
  if (!Number.isNaN(n)) return n > 0 ? 1 : 0;
  return 0;
}

function getQuestionKey(inputKey: string): string | null {
  const m = inputKey.trim().toLowerCase().match(/^q\s*([0-9]+)$/);
  if (!m) return null;
  return `q${Number(m[1])}`;
}

function getQuestionKeys(preRows: any[], postRows: any[]): string[] {
  const set = new Set<string>();
  [...preRows, ...postRows].forEach((row) => {
    Object.keys(row || {}).forEach((k) => {
      const q = getQuestionKey(k);
      if (q) set.add(q);
    });
  });
  return Array.from(set).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

function findQuestionValue(row: any, question: string): unknown {
  for (const key of Object.keys(row || {})) {
    if (getQuestionKey(key) === question) return row[key];
  }
  return undefined;
}

function transition(pre: 0 | 1, post: 0 | 1): TransitionType {
  if (pre === 1 && post === 0) return "regressed";
  if (pre === 1 && post === 1) return "mastered";
  if (pre === 0 && post === 0) return "struggling";
  return "improved";
}

function parseTopicMapping(input: unknown): Record<string, string> {
  if (typeof input !== "string" || !input.trim()) return {};
  const raw = input.trim();
  const map: Record<string, string> = {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.entries(parsed as Record<string, unknown>).forEach(([k, v]) => {
        const q = getQuestionKey(k);
        if (q && typeof v === "string" && v.trim()) map[q] = v.trim();
      });
      return map;
    }
  } catch {
    // ignore
  }
  raw.split(/\r?\n/).forEach((line) => {
    const [left, ...rest] = line.split(":");
    const q = getQuestionKey(left || "");
    const topic = rest.join(":").trim();
    if (q && topic) map[q] = topic;
  });
  return map;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const arr = [...values].sort((a, b) => a - b);
  const mid = Math.floor(arr.length / 2);
  if (arr.length % 2 === 0) return (arr[mid - 1] + arr[mid]) / 2;
  return arr[mid];
}

function sampleStdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(Math.max(variance, 0));
}

function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const abs = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * abs);
  const y =
    1 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-abs * abs));
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.sqrt(2)));
}

function getDifficulty(postAcc: number, regRate: number): DifficultyIndex {
  if (postAcc >= 75 && regRate <= 0.15) return "easy";
  if (postAcc < 50 || regRate >= 0.3) return "hard";
  return "medium";
}

function calculateAnalysis(
  preRows: any[],
  postRows: any[],
  topicMapInput: Record<string, string>,
): AnalysisResult {
  const questionKeys = getQuestionKeys(preRows, postRows);
  const qCount = questionKeys.length;

  const preById = new Map<string, any>();
  const postById = new Map<string, any>();
  const idCandidates = [
    "employee_id",
    "employeeid",
    "ticket",
    "student_id",
    "studentid",
    "id",
    "emp_id",
    "empid",
  ];
  const nameCandidates = [
    "employee_name",
    "employeename",
    "name",
    "student_name",
    "studentname",
    "employee",
    "student",
  ];

  const identityFromRow = (row: any, fallbackPrefix: string, index: number) => {
    const idCol = findColumn(row, idCandidates);
    const nameCol = findColumn(row, nameCandidates);
    const id = (idCol ? String(row[idCol]) : "").trim() || `${fallbackPrefix}-${index + 1}`;
    const name = (nameCol ? String(row[nameCol]) : "").trim() || `Employee ${id}`;
    return { id, name };
  };

  preRows.forEach((row, i) => {
    const { id, name } = identityFromRow(row, "PRE", i);
    preById.set(id, { ...row, __employee_name: name });
  });
  postRows.forEach((row, i) => {
    const { id, name } = identityFromRow(row, "POST", i);
    postById.set(id, { ...row, __employee_name: name });
  });

  const preOnly = Array.from(preById.keys())
    .filter((id) => !postById.has(id))
    .map((id) => ({
      employee_id: id,
      employee_name: preById.get(id)?.__employee_name || `Employee ${id}`,
    }));
  const postOnly = Array.from(postById.keys())
    .filter((id) => !preById.has(id))
    .map((id) => ({
      employee_id: id,
      employee_name: postById.get(id)?.__employee_name || `Employee ${id}`,
    }));

  const matchedIds = Array.from(preById.keys()).filter((id) => postById.has(id));

  const qStats = questionKeys.map((q) => ({
    question: q,
    preCorrect: 0,
    postCorrect: 0,
    regressedCount: 0,
    masteredCount: 0,
    strugglingCount: 0,
    improvedCount: 0,
  }));
  const qIndex = new Map(questionKeys.map((q, i) => [q, i]));
  const qPostValues = new Map<string, Array<{ post: 0 | 1; postScore: number }>>();

  const employees: EmployeeResult[] = [];

  matchedIds.forEach((id) => {
    const pre = preById.get(id);
    const post = postById.get(id);
    const employee_name = pre?.__employee_name || post?.__employee_name || `Employee ${id}`;

    let preCorrect = 0;
    let postCorrect = 0;
    let regressed = 0;
    let mastered = 0;
    let struggling = 0;
    let improved = 0;
    const transitions: EmployeeTransition[] = [];
    const postBinByQ = new Map<string, 0 | 1>();

    questionKeys.forEach((q) => {
      const preVal = toBinary(findQuestionValue(pre, q));
      const postVal = toBinary(findQuestionValue(post, q));
      postBinByQ.set(q, postVal);
      const t = transition(preVal, postVal);
      transitions.push({ question: q, transition: t });
      preCorrect += preVal;
      postCorrect += postVal;
      if (t === "regressed") regressed++;
      if (t === "mastered") mastered++;
      if (t === "struggling") struggling++;
      if (t === "improved") improved++;

      const idx = qIndex.get(q);
      if (idx === undefined) return;
      if (preVal === 1) qStats[idx].preCorrect++;
      if (postVal === 1) qStats[idx].postCorrect++;
      if (t === "regressed") qStats[idx].regressedCount++;
      if (t === "mastered") qStats[idx].masteredCount++;
      if (t === "struggling") qStats[idx].strugglingCount++;
      if (t === "improved") qStats[idx].improvedCount++;
    });

    const preScore = qCount > 0 ? (preCorrect / qCount) * 100 : 0;
    const postScore = qCount > 0 ? (postCorrect / qCount) * 100 : 0;
    const gain = postScore - preScore;
    const normalizedGain = preScore < 100 ? ((postScore - preScore) / (100 - preScore)) * 100 : 0;

    questionKeys.forEach((q) => {
      const arr = qPostValues.get(q) || [];
      arr.push({ post: postBinByQ.get(q) || 0, postScore });
      qPostValues.set(q, arr);
    });

    const factors: RiskFactorBreakdown[] = [
      {
        factor: "Low post-test score",
        weight: 0.45,
        value: clamp((50 - postScore) / 50, 0, 1),
        contribution: 0,
      },
      {
        factor: "Persistent difficulty (Case 3)",
        weight: 0.3,
        value: qCount > 0 ? struggling / qCount : 0,
        contribution: 0,
      },
      {
        factor: "Regression (Case 1)",
        weight: 0.2,
        value: qCount > 0 ? regressed / qCount : 0,
        contribution: 0,
      },
      {
        factor: "Negative gain",
        weight: 0.05,
        value: gain < 0 ? 1 : 0,
        contribution: 0,
      },
    ];
    factors.forEach((f) => {
      f.contribution = round1(f.weight * f.value * 100);
    });
    const riskScore = round1(
      factors.reduce((sum, f) => sum + f.contribution, 0),
    );
    const predictedFailProbability = round1(clamp(riskScore * 0.9, 0, 99));
    const riskBand: RiskBand = riskScore >= 67 ? "high" : riskScore >= 40 ? "medium" : "low";

    const drivers = factors
      .filter((f) => f.contribution >= 8)
      .sort((a, b) => b.contribution - a.contribution)
      .map((f) => `${f.factor} (${f.contribution})`);

    const interventionPlan =
      riskBand === "high"
        ? [
            "Immediate 1:1 remediation session",
            "Topic-focused practice on weakest questions",
            "Short re-assessment within 3 days",
          ]
        : riskBand === "medium"
        ? [
            "Small-group revision for weak topics",
            "Daily micro-quiz with feedback for 1 week",
          ]
        : ["Enrichment tasks and peer mentoring support"];

    employees.push({
      employee_id: id,
      employee_name,
      id,
      name: employee_name,
      preScore: round1(preScore),
      postScore: round1(postScore),
      gain: round1(gain),
      normalizedGain: round1(normalizedGain),
      status: gain > 0.5 ? "improved" : gain < -0.5 ? "declined" : "same",
      masteredQuestions: mastered,
      improvedQuestions: improved,
      regressedQuestions: regressed,
      strugglingQuestions: struggling,
      transitionByQuestion: transitions,
      riskPrediction: {
        riskScore,
        predictedFailProbability,
        riskBand,
        likelyToFailNextAssessment: riskScore >= 60,
        drivers,
        interventionPlan,
        factorBreakdown: factors,
      },
    });
  });

  const preScores = employees.map((e) => e.preScore);
  const postScores = employees.map((e) => e.postScore);
  const gains = employees.map((e) => e.gain);
  const normalizedGains = employees.map((e) => e.normalizedGain);

  const total = employees.length;
  const meanPre = total ? preScores.reduce((s, v) => s + v, 0) / total : 0;
  const meanPost = total ? postScores.reduce((s, v) => s + v, 0) / total : 0;
  const meanGain = meanPost - meanPre;
  const maxGain = total ? Math.max(...gains) : 0;
  const meanNormalizedGain = total ? normalizedGains.reduce((s, v) => s + v, 0) / total : 0;

  const stdDevPre = sampleStdDev(preScores);
  const stdDevPost = sampleStdDev(postScores);
  const stdDevGain = sampleStdDev(gains);
  const stdErrorGain = total ? stdDevGain / Math.sqrt(total) : 0;
  const margin95 = 1.96 * stdErrorGain;
  const confidence95Low = meanGain - margin95;
  const confidence95High = meanGain + margin95;
  const tStatistic = stdErrorGain > 0 ? meanGain / stdErrorGain : 0;
  const pValueApprox = stdErrorGain > 0 ? 2 * (1 - normalCdf(Math.abs(tStatistic))) : 1;
  const significantAt05 = pValueApprox < 0.05;
  const effectSizeCohenD = stdDevGain > 0 ? meanGain / stdDevGain : 0;

  const distribution = [
    { range: "0-20%", pre: 0, post: 0 },
    { range: "21-40%", pre: 0, post: 0 },
    { range: "41-60%", pre: 0, post: 0 },
    { range: "61-80%", pre: 0, post: 0 },
    { range: "81-100%", pre: 0, post: 0 },
  ];
  employees.forEach((e) => {
    const preIdx = Math.min(4, Math.floor(e.preScore / 20));
    const postIdx = Math.min(4, Math.floor(e.postScore / 20));
    if (preIdx >= 0) distribution[preIdx].pre++;
    if (postIdx >= 0) distribution[postIdx].post++;
  });

  const questionAnalysis: QuestionAnalysis[] = qStats.map((q) => {
    const preAcc = total ? (q.preCorrect / total) * 100 : 0;
    const postAcc = total ? (q.postCorrect / total) * 100 : 0;
    const netGain = postAcc - preAcc;
    const regRate = total ? q.regressedCount / total : 0;
    const struggleRate = total ? q.strugglingCount / total : 0;

    let facultySignal: FacultySignal = "effective";
    let recommendation = "Topic retention is strong. Continue current approach.";
    if (postAcc < 40 || struggleRate >= 0.5) {
      facultySignal = "critical";
      recommendation = "High persistent difficulty. Re-teach this topic.";
    } else if (q.regressedCount > q.improvedCount || postAcc < 60) {
      facultySignal = "needs_review";
      recommendation = "Review explanation depth and reinforcement strategy.";
    }

    const rows = (qPostValues.get(q.question) || []).slice().sort((a, b) => b.postScore - a.postScore);
    const groupSize = Math.max(1, Math.ceil(rows.length * 0.27));
    const top = rows.slice(0, groupSize);
    const bottom = rows.slice(-groupSize);
    const topMean = top.length ? top.reduce((s, r) => s + r.post, 0) / top.length : 0;
    const bottomMean = bottom.length ? bottom.reduce((s, r) => s + r.post, 0) / bottom.length : 0;
    const discrimination = round3(topMean - bottomMean);

    let qualityFlag: QualityFlag = "good";
    let note = "Balanced question quality.";
    if (postAcc >= 85 && discrimination < 0.15) {
      qualityFlag = "too_easy";
      note = "High success with low discrimination.";
    } else if (postAcc <= 35) {
      qualityFlag = "too_hard";
      note = "Low mastery even after training.";
    } else if (Math.abs(netGain) < 5 && discrimination < 0.1) {
      qualityFlag = "ambiguous";
      note = "Weak gain and discrimination, review wording.";
    }

    return {
      question: q.question,
      topic: topicMapInput[q.question] || q.question,
      preCorrect: q.preCorrect,
      postCorrect: q.postCorrect,
      regressedCount: q.regressedCount,
      masteredCount: q.masteredCount,
      strugglingCount: q.strugglingCount,
      improvedCount: q.improvedCount,
      preAccuracy: round1(preAcc),
      postAccuracy: round1(postAcc),
      netGain: round1(netGain),
      facultySignal,
      difficultyIndex: getDifficulty(postAcc, regRate),
      recommendation,
      qualityAudit: {
        qualityFlag,
        discriminationIndex: discrimination,
        note,
      },
    };
  });

  const topicBuckets = new Map<string, TopicAnalysis>();
  questionAnalysis.forEach((q) => {
    const topic = q.topic;
    const prev =
      topicBuckets.get(topic) ||
      {
        topic,
        questionCount: 0,
        avgPreAccuracy: 0,
        avgPostAccuracy: 0,
        avgNetGain: 0,
        totalRegressed: 0,
        totalStruggling: 0,
        facultySignal: "effective" as FacultySignal,
        priorityScore: 0,
      };
    prev.questionCount += 1;
    prev.avgPreAccuracy += q.preAccuracy;
    prev.avgPostAccuracy += q.postAccuracy;
    prev.avgNetGain += q.netGain;
    prev.totalRegressed += q.regressedCount;
    prev.totalStruggling += q.strugglingCount;
    topicBuckets.set(topic, prev);
  });
  const topicAnalysis = Array.from(topicBuckets.values()).map((t) => {
    const n = Math.max(t.questionCount, 1);
    const avgPost = t.avgPostAccuracy / n;
    const avgGain = t.avgNetGain / n;
    const signal: FacultySignal =
      avgPost < 40
        ? "critical"
        : avgPost < 60 || t.totalRegressed > t.totalStruggling
        ? "needs_review"
        : "effective";
    return {
      ...t,
      avgPreAccuracy: round1(t.avgPreAccuracy / n),
      avgPostAccuracy: round1(avgPost),
      avgNetGain: round1(avgGain),
      facultySignal: signal,
      priorityScore: round1(100 - avgPost + (t.totalRegressed + t.totalStruggling) / 2 - avgGain),
    };
  });
  topicAnalysis.sort((a, b) => b.priorityScore - a.priorityScore);

  const effectiveQuestions = questionAnalysis.filter((q) => q.facultySignal === "effective").length;
  const reviewQuestions = questionAnalysis.filter((q) => q.facultySignal === "needs_review").length;
  const criticalQuestions = questionAnalysis.filter((q) => q.facultySignal === "critical").length;

  const riskBandCounts: Record<RiskBand, number> = {
    low: employees.filter((e) => e.riskPrediction.riskBand === "low").length,
    medium: employees.filter((e) => e.riskPrediction.riskBand === "medium").length,
    high: employees.filter((e) => e.riskPrediction.riskBand === "high").length,
  };
  const qualityCounts: Record<QualityFlag, number> = {
    good: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "good").length,
    too_easy: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "too_easy").length,
    too_hard: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "too_hard").length,
    ambiguous: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "ambiguous").length,
  };
  const difficultyCounts: Record<DifficultyIndex, number> = {
    easy: questionAnalysis.filter((q) => q.difficultyIndex === "easy").length,
    medium: questionAnalysis.filter((q) => q.difficultyIndex === "medium").length,
    hard: questionAnalysis.filter((q) => q.difficultyIndex === "hard").length,
  };

  const overallScore = round1(
    clamp(
      meanPost * 0.6 +
        Math.max(meanGain, 0) * 1.5 -
        (questionAnalysis.reduce((s, q) => s + q.regressedCount, 0) /
          Math.max(total * Math.max(qCount, 1), 1)) *
          100 *
          0.4,
      0,
      100,
    ),
  );
  const overallRating =
    overallScore >= 80
      ? "Excellent"
      : overallScore >= 65
      ? "Good"
      : overallScore >= 50
      ? "Adequate - Moderate improvement shown"
      : "Needs Immediate Intervention";

  const improvedCount = employees.filter((e) => e.status === "improved").length;
  const unchangedCount = employees.filter((e) => e.status === "same").length;
  const regressedCount = employees.filter((e) => e.status === "declined").length;

  return {
    summary: {
      totalStudents: total,
      totalEmployees: total,
      questionsCount: qCount,
      discardedCount: preOnly.length + postOnly.length,
      meanPre: round1(meanPre),
      meanPost: round1(meanPost),
      meanGain: round1(meanGain),
      maxGain: round1(maxGain),
      stdDevPre: round1(stdDevPre),
      stdDevPost: round1(stdDevPost),
      medianPre: round1(median(preScores)),
      medianPost: round1(median(postScores)),
      meanNormalizedGain: round1(meanNormalizedGain),
      improvedCount,
      unchangedCount,
      regressedCount,
    },
    statisticalSummary: {
      sampleSize: total,
      stdDevGain: round3(stdDevGain),
      stdErrorGain: round3(stdErrorGain),
      confidence95Low: round3(confidence95Low),
      confidence95High: round3(confidence95High),
      tStatistic: round3(tStatistic),
      pValueApprox: round3(pValueApprox),
      significantAt05,
      effectSizeCohenD: round3(effectSizeCohenD),
    },
    reportStatistics: {
      riskBandCounts,
      qualityCounts,
      difficultyCounts,
    },
    participantCoverage: {
      preOnly,
      postOnly,
      matched: total,
    },
    distribution,
    students: employees.sort((a, b) => b.gain - a.gain),
    questionAnalysis,
    topicAnalysis,
    facultyEvaluation: {
      overallScore,
      overallRating,
      effectiveQuestions,
      reviewQuestions,
      criticalQuestions,
      hotspotQuestions: questionAnalysis
        .filter((q) => q.facultySignal !== "effective")
        .slice(0, 8)
        .map((q) => q.question),
      topReteachTopics: topicAnalysis
        .filter((t) => t.facultySignal !== "effective")
        .slice(0, 5)
        .map((t) => t.topic),
      keyObservations: [
        `Mean score moved from ${round1(meanPre)}% to ${round1(meanPost)}% (gain ${round1(meanGain)}%).`,
        `95% CI for gain: [${round1(confidence95Low)}, ${round1(confidence95High)}], p=${round3(pValueApprox)}.`,
        `Improved: ${improvedCount}, unchanged: ${unchangedCount}, regressed: ${regressedCount}.`,
      ],
    },
    studentCohortSummary: {
      highPerformers: employees.filter(
        (e) => qCount > 0 && (e.masteredQuestions + e.improvedQuestions) / qCount >= 0.7,
      ).length,
      atRiskStudents: employees.filter(
        (e) => qCount > 0 && e.strugglingQuestions / qCount >= 0.5,
      ).length,
      regressingStudents: employees.filter(
        (e) => e.regressedQuestions > e.improvedQuestions,
      ).length,
    },
  };
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  app.post(
    "/api/analyze",
    upload.fields([
      { name: "preFile", maxCount: 1 },
      { name: "postFile", maxCount: 1 },
    ]),
    async (req: Request, res: Response) => {
      try {
        const files = req.files as { [key: string]: Express.Multer.File[] };
        if (!files?.preFile || !files?.postFile) {
          return res.status(400).json({ error: "Both pre and post files are required" });
        }

        const topicMapping = parseTopicMapping(req.body?.topicMapping);
        const preData = await parseFile(files.preFile[0]);
        const postData = await parseFile(files.postFile[0]);
        const analysis = calculateAnalysis(preData, postData, topicMapping);
        return res.json(analysis);
      } catch (error: any) {
        console.error("Analysis error:", error);
        return res.status(500).json({ error: error?.message || "Analysis failed" });
      }
    },
  );

  return httpServer;
}
