export type TransitionType = "regressed" | "mastered" | "struggling" | "improved";
export type FacultySignal = "effective" | "needs_review" | "critical";
export type DifficultyIndex = "easy" | "medium" | "hard";
export type QualityFlag = "good" | "too_easy" | "too_hard" | "ambiguous";
export type RiskBand = "low" | "medium" | "high";

export interface StudentTransition {
  question: string;
  transition: TransitionType;
}

export interface StudentResult {
  employee_id?: string;
  employee_name?: string;
  id: string;
  name: string;
  preScore: number;
  postScore: number;
  gain: number;
  normalizedGain?: number;
  status: "improved" | "declined" | "same";
  masteredQuestions: number;
  improvedQuestions: number;
  regressedQuestions: number;
  strugglingQuestions: number;
  transitionByQuestion: StudentTransition[];
  riskPrediction: {
    riskScore: number;
    predictedFailProbability: number;
    riskBand: RiskBand;
    likelyToFailNextAssessment: boolean;
    drivers: string[];
    interventionPlan: string[];
    factorBreakdown?: Array<{
      factor: string;
      weight: number;
      value: number;
      contribution: number;
    }>;
  };
}

export interface QuestionAnalysis {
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

export interface TopicAnalysis {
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

export interface AnalysisResult {
  summary: {
    totalStudents: number;
    totalEmployees?: number;
    questionsCount: number;
    discardedCount: number;
    meanPre: number;
    meanPost: number;
    meanGain: number;
    maxGain: number;
    stdDevPre?: number;
    stdDevPost?: number;
    medianPre?: number;
    medianPost?: number;
    meanNormalizedGain?: number;
    improvedCount?: number;
    unchangedCount?: number;
    regressedCount?: number;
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
  participantCoverage?: {
    preOnly: Array<{ employee_id: string; employee_name: string }>;
    postOnly: Array<{ employee_id: string; employee_name: string }>;
    matched: number;
  };
  distribution: Array<{ range: string; pre: number; post: number }>;
  students: StudentResult[];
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

const questionCount = 20;
const studentCount = 42;
const questionKeys = Array.from({ length: questionCount }, (_, i) => `Q${i + 1}`);
const topicPool = ["Foundations", "Core Concepts", "Application", "Analysis", "Problem Solving"];
const topicByQuestion = Object.fromEntries(
  questionKeys.map((q, i) => [q, topicPool[i % topicPool.length]]),
) as Record<string, string>;

function transitionFromSeed(seed: number): TransitionType {
  const val = seed % 10;
  if (val <= 1) return "regressed";
  if (val <= 5) return "mastered";
  if (val <= 7) return "struggling";
  return "improved";
}

function createStudent(index: number): StudentResult {
  const id = `STU-${1000 + index}`;
  const nameBase = [
    "Alex Johnson",
    "Sam Smith",
    "Jordan Lee",
    "Casey Brown",
    "Taylor Wilson",
    "Morgan Davis",
    "Riley Miller",
    "Quinn Anderson",
    "Avery Thomas",
    "Skyler Jackson",
  ][index % 10];
  const name = index > 9 ? `${nameBase} ${Math.floor(index / 10)}` : nameBase;

  const transitions: StudentTransition[] = questionKeys.map((question, qIndex) => ({
    question,
    transition: transitionFromSeed(index * 7 + qIndex * 3),
  }));

  const masteredQuestions = transitions.filter((t) => t.transition === "mastered").length;
  const improvedQuestions = transitions.filter((t) => t.transition === "improved").length;
  const regressedQuestions = transitions.filter((t) => t.transition === "regressed").length;
  const strugglingQuestions = transitions.filter((t) => t.transition === "struggling").length;

  const preCorrect = masteredQuestions + regressedQuestions;
  const postCorrect = masteredQuestions + improvedQuestions;
  const preScore = (preCorrect / questionCount) * 100;
  const postScore = (postCorrect / questionCount) * 100;
  const gain = postScore - preScore;

  const struggleRate = strugglingQuestions / questionCount;
  const regressionRate = regressedQuestions / questionCount;
  const performanceGap = Math.max(0, 50 - postScore) / 50;
  const riskScore = Math.min(
    100,
    Math.round((performanceGap * 45 + struggleRate * 30 + regressionRate * 20 + (gain < 0 ? 10 : 0)) * 10) / 10,
  );
  const riskBand: RiskBand = riskScore >= 67 ? "high" : riskScore >= 40 ? "medium" : "low";

  return {
    employee_id: id,
    employee_name: name,
    id,
    name,
    preScore: Math.round(preScore * 10) / 10,
    postScore: Math.round(postScore * 10) / 10,
    gain: Math.round(gain * 10) / 10,
    normalizedGain: Math.round(((gain / Math.max(1, 100 - preScore)) * 100) * 10) / 10,
    status: gain > 0.5 ? "improved" : gain < -0.5 ? "declined" : "same",
    masteredQuestions,
    improvedQuestions,
    regressedQuestions,
    strugglingQuestions,
    transitionByQuestion: transitions,
    riskPrediction: {
      riskScore,
      predictedFailProbability: Math.round(Math.min(99, riskScore * 0.9) * 10) / 10,
      riskBand,
      likelyToFailNextAssessment: riskScore >= 60,
      drivers: [
        ...(postScore < 50 ? ["Low post-test score"] : []),
        ...(struggleRate >= 0.4 ? ["Persistent wrong answers"] : []),
        ...(regressionRate >= 0.25 ? ["High regression"] : []),
      ],
      interventionPlan:
        riskBand === "high"
          ? ["Immediate 1:1 remediation", "Topic-focused drill", "Quick re-assessment"]
          : riskBand === "medium"
          ? ["Small-group revision", "Daily low-stakes quiz"]
          : ["Enrichment tasks", "Peer mentoring support"],
      factorBreakdown: [
        { factor: "Low post-test score", weight: 0.45, value: Math.max(0, (50 - postScore) / 50), contribution: Math.round(Math.max(0, (50 - postScore) / 50) * 45 * 10) / 10 },
        { factor: "Persistent difficulty", weight: 0.3, value: struggleRate, contribution: Math.round(struggleRate * 30 * 10) / 10 },
        { factor: "Regression", weight: 0.2, value: regressionRate, contribution: Math.round(regressionRate * 20 * 10) / 10 },
      ],
    },
  };
}

const students = Array.from({ length: studentCount }, (_, i) => createStudent(i)).sort(
  (a, b) => b.gain - a.gain,
);

const questionAnalysis: QuestionAnalysis[] = questionKeys.map((question) => {
  const regressedCount = students.filter((s) =>
    s.transitionByQuestion.some((q) => q.question === question && q.transition === "regressed"),
  ).length;
  const masteredCount = students.filter((s) =>
    s.transitionByQuestion.some((q) => q.question === question && q.transition === "mastered"),
  ).length;
  const strugglingCount = students.filter((s) =>
    s.transitionByQuestion.some((q) => q.question === question && q.transition === "struggling"),
  ).length;
  const improvedCount = students.filter((s) =>
    s.transitionByQuestion.some((q) => q.question === question && q.transition === "improved"),
  ).length;

  const preCorrect = masteredCount + regressedCount;
  const postCorrect = masteredCount + improvedCount;
  const preAccuracy = (preCorrect / studentCount) * 100;
  const postAccuracy = (postCorrect / studentCount) * 100;
  const netGain = postAccuracy - preAccuracy;
  const regressionRate = regressedCount / studentCount;

  let facultySignal: FacultySignal = "effective";
  if (postAccuracy < 40 || strugglingCount / studentCount >= 0.5) facultySignal = "critical";
  else if (regressedCount > improvedCount || postAccuracy < 60) facultySignal = "needs_review";

  const qualityFlag: QualityFlag =
    postAccuracy >= 85 && regressionRate < 0.15
      ? "too_easy"
      : postAccuracy <= 35
      ? "too_hard"
      : Math.abs(netGain) < 5
      ? "ambiguous"
      : "good";

  return {
    question,
    topic: topicByQuestion[question],
    preCorrect,
    postCorrect,
    regressedCount,
    masteredCount,
    strugglingCount,
    improvedCount,
    preAccuracy: Math.round(preAccuracy * 10) / 10,
    postAccuracy: Math.round(postAccuracy * 10) / 10,
    netGain: Math.round(netGain * 10) / 10,
    facultySignal,
    difficultyIndex: postAccuracy >= 75 ? "easy" : postAccuracy < 50 ? "hard" : "medium",
    recommendation:
      facultySignal === "critical"
        ? "Re-teach immediately with guided examples."
        : facultySignal === "needs_review"
        ? "Reinforce concept and run targeted quiz."
        : "Maintain current teaching strategy.",
    qualityAudit: {
      qualityFlag,
      discriminationIndex: Math.round((0.2 + ((postAccuracy - 50) / 200)) * 1000) / 1000,
      note:
        qualityFlag === "too_easy"
          ? "Likely too easy."
          : qualityFlag === "too_hard"
          ? "Likely too hard."
          : qualityFlag === "ambiguous"
          ? "Potential ambiguity."
          : "Good quality.",
    },
  };
});

const topicAgg = new Map<
  string,
  {
    topic: string;
    questionCount: number;
    pre: number;
    post: number;
    gain: number;
    reg: number;
    str: number;
    criticalCount: number;
    reviewCount: number;
  }
>();
questionAnalysis.forEach((q) => {
  const x =
    topicAgg.get(q.topic) || {
      topic: q.topic,
      questionCount: 0,
      pre: 0,
      post: 0,
      gain: 0,
      reg: 0,
      str: 0,
      criticalCount: 0,
      reviewCount: 0,
    };
  x.questionCount += 1;
  x.pre += q.preAccuracy;
  x.post += q.postAccuracy;
  x.gain += q.netGain;
  x.reg += q.regressedCount;
  x.str += q.strugglingCount;
  if (q.facultySignal === "critical") x.criticalCount += 1;
  if (q.facultySignal === "needs_review") x.reviewCount += 1;
  topicAgg.set(q.topic, x);
});

const topicAnalysis: TopicAnalysis[] = Array.from(topicAgg.values())
  .map((x) => {
    const avgPost = x.post / x.questionCount;
    const signal: FacultySignal =
      x.criticalCount > 0 || avgPost < 40
        ? "critical"
        : x.reviewCount > 0 || avgPost < 60
        ? "needs_review"
        : "effective";
    return {
      topic: x.topic,
      questionCount: x.questionCount,
      avgPreAccuracy: Math.round((x.pre / x.questionCount) * 10) / 10,
      avgPostAccuracy: Math.round(avgPost * 10) / 10,
      avgNetGain: Math.round((x.gain / x.questionCount) * 10) / 10,
      totalRegressed: x.reg,
      totalStruggling: x.str,
      facultySignal: signal,
      priorityScore: Math.round((100 - avgPost + (x.reg + x.str) / 2) * 10) / 10,
    };
  })
  .sort((a, b) => b.priorityScore - a.priorityScore);

const meanPre = students.reduce((sum, s) => sum + s.preScore, 0) / Math.max(students.length, 1);
const meanPost = students.reduce((sum, s) => sum + s.postScore, 0) / Math.max(students.length, 1);
const meanGain = meanPost - meanPre;

export const MOCK_ANALYSIS: AnalysisResult = {
  summary: {
    totalStudents: students.length,
    totalEmployees: students.length,
    questionsCount: questionCount,
    discardedCount: 3,
    meanPre: Math.round(meanPre * 10) / 10,
    meanPost: Math.round(meanPost * 10) / 10,
    meanGain: Math.round(meanGain * 10) / 10,
    maxGain: Math.max(...students.map((s) => s.gain)),
    stdDevPre: 2.66,
    stdDevPost: 1.92,
    medianPre: 5.0,
    medianPost: 8.0,
    meanNormalizedGain: 50.52,
    improvedCount: students.filter((s) => s.status === "improved").length,
    unchangedCount: students.filter((s) => s.status === "same").length,
    regressedCount: students.filter((s) => s.status === "declined").length,
  },
  statisticalSummary: {
    sampleSize: students.length,
    stdDevGain: 8.94,
    stdErrorGain: 1.38,
    confidence95Low: 11.2,
    confidence95High: 16.6,
    tStatistic: 10.14,
    pValueApprox: 0.001,
    significantAt05: true,
    effectSizeCohenD: 1.56,
  },
  reportStatistics: {
    riskBandCounts: {
      low: students.filter((s) => s.riskPrediction.riskBand === "low").length,
      medium: students.filter((s) => s.riskPrediction.riskBand === "medium").length,
      high: students.filter((s) => s.riskPrediction.riskBand === "high").length,
    },
    qualityCounts: {
      good: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "good").length,
      too_easy: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "too_easy").length,
      too_hard: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "too_hard").length,
      ambiguous: questionAnalysis.filter((q) => q.qualityAudit.qualityFlag === "ambiguous").length,
    },
    difficultyCounts: {
      easy: questionAnalysis.filter((q) => q.difficultyIndex === "easy").length,
      medium: questionAnalysis.filter((q) => q.difficultyIndex === "medium").length,
      hard: questionAnalysis.filter((q) => q.difficultyIndex === "hard").length,
    },
  },
  participantCoverage: {
    preOnly: [],
    postOnly: [],
    matched: students.length,
  },
  distribution: [
    { range: "0-20%", pre: 4, post: 1 },
    { range: "21-40%", pre: 13, post: 3 },
    { range: "41-60%", pre: 16, post: 9 },
    { range: "61-80%", pre: 8, post: 17 },
    { range: "81-100%", pre: 1, post: 12 },
  ],
  students,
  questionAnalysis,
  topicAnalysis,
  facultyEvaluation: {
    overallScore: 71.6,
    overallRating: "Good",
    effectiveQuestions: questionAnalysis.filter((q) => q.facultySignal === "effective").length,
    reviewQuestions: questionAnalysis.filter((q) => q.facultySignal === "needs_review").length,
    criticalQuestions: questionAnalysis.filter((q) => q.facultySignal === "critical").length,
    hotspotQuestions: questionAnalysis
      .filter((q) => q.facultySignal !== "effective")
      .slice(0, 6)
      .map((q) => q.question),
    topReteachTopics: topicAnalysis
      .filter((t) => t.facultySignal !== "effective")
      .slice(0, 5)
      .map((t) => t.topic),
    keyObservations: [
      "Overall class performance improved after training.",
      "Some questions still show persistent difficulty and need targeted reinforcement.",
      "Gain is statistically significant at 5% level with strong effect size.",
    ],
  },
  studentCohortSummary: {
    highPerformers: students.filter(
      (s) => (s.masteredQuestions + s.improvedQuestions) / questionCount >= 0.7,
    ).length,
    atRiskStudents: students.filter(
      (s) => s.strugglingQuestions / questionCount >= 0.5,
    ).length,
    regressingStudents: students.filter(
      (s) => s.regressedQuestions > s.improvedQuestions,
    ).length,
  },
};
