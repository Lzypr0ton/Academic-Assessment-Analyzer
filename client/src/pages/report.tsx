import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  Download,
  Printer,
  TrendingUp,
  Users,
  CheckCircle2,
  AlertTriangle,
  Target,
  FileSpreadsheet,
  FileImage,
} from "lucide-react";
import * as XLSX from "xlsx";
import PptxGenJS from "pptxgenjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Nav } from "@/components/nav";
import {
  MOCK_ANALYSIS,
  type AnalysisResult,
  type FacultySignal,
  type QualityFlag,
  type QuestionAnalysis,
  type RiskBand,
  type TransitionType,
} from "@/lib/mock-data";

export default function Report() {
  const [trainer, setTrainer] = useState("Trainer");
  const [department, setDepartment] = useState("Department");
  const [subject, setSubject] = useState("Subject");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);
  const [trainingTime, setTrainingTime] = useState("-");
  const [analysis, setAnalysis] = useState<AnalysisResult>(MOCK_ANALYSIS);
  const [isLoading, setIsLoading] = useState(true);

  const formatReportDate = (dateValue: string) => {
    if (!dateValue) return new Date().toLocaleDateString();
    const parsed = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return new Date().toLocaleDateString();
    return parsed.toLocaleDateString();
  };

  useEffect(() => {
    const storedTrainer = localStorage.getItem("trainerName");
    const storedInstructor = localStorage.getItem("instructorName");
    if (storedTrainer) setTrainer(storedTrainer);
    else if (storedInstructor) setTrainer(storedInstructor);

    const storedDepartment = localStorage.getItem("departmentName");
    if (storedDepartment) setDepartment(storedDepartment);

    const storedSubject = localStorage.getItem("subjectName");
    if (storedSubject) setSubject(storedSubject);

    const storedDate = localStorage.getItem("reportDate");
    if (storedDate) setReportDate(storedDate);

    const storedTrainingTime = localStorage.getItem("trainingTime");
    if (storedTrainingTime) setTrainingTime(storedTrainingTime);

    const storedAnalysis = localStorage.getItem("analysisResults");
    if (storedAnalysis) {
      try {
        const parsed = JSON.parse(storedAnalysis);
        setAnalysis({
          ...MOCK_ANALYSIS,
          ...parsed,
          summary: { ...MOCK_ANALYSIS.summary, ...(parsed.summary || {}) },
          facultyEvaluation: {
            ...MOCK_ANALYSIS.facultyEvaluation,
            ...(parsed.facultyEvaluation || {}),
          },
          studentCohortSummary: {
            ...MOCK_ANALYSIS.studentCohortSummary,
            ...(parsed.studentCohortSummary || {}),
          },
          statisticalSummary: {
            ...MOCK_ANALYSIS.statisticalSummary,
            ...(parsed.statisticalSummary || {}),
          },
          reportStatistics: {
            ...MOCK_ANALYSIS.reportStatistics,
            ...(parsed.reportStatistics || {}),
          },
          participantCoverage: {
            ...MOCK_ANALYSIS.participantCoverage,
            ...(parsed.participantCoverage || {}),
          },
          distribution: parsed.distribution || MOCK_ANALYSIS.distribution,
          students: parsed.students || MOCK_ANALYSIS.students,
          questionAnalysis: parsed.questionAnalysis || MOCK_ANALYSIS.questionAnalysis,
          topicAnalysis: parsed.topicAnalysis || MOCK_ANALYSIS.topicAnalysis,
        });
      } catch (err) {
        console.error("Failed to parse analysis results:", err);
      }
    }
    setIsLoading(false);
  }, []);

  const handlePrint = () => window.print();
  const handleDownload = () => setTimeout(() => window.print(), 700);

  const stats = analysis.summary;
  const faculty = analysis.facultyEvaluation;
  const studentSummary = analysis.studentCohortSummary;
  const statsSummary = analysis.statisticalSummary;
  const reportStats = analysis.reportStatistics;
  const coverage = analysis.participantCoverage || {
    preOnly: [],
    postOnly: [],
    matched: stats.totalStudents,
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const summarySheet = XLSX.utils.json_to_sheet([
      {
        trainer,
        department,
        subject,
        reportDate,
        trainingTime,
        totalStudents: stats.totalStudents,
        meanPre: stats.meanPre,
        meanPost: stats.meanPost,
        meanGain: stats.meanGain,
        significantAt05: statsSummary.significantAt05,
        pValue: statsSummary.pValueApprox,
      },
    ]);
    const questionSheet = XLSX.utils.json_to_sheet(
      analysis.questionAnalysis.map((q) => ({
        question: q.question,
        topic: q.topic,
        difficulty: q.difficultyIndex,
        qualityFlag: q.qualityAudit.qualityFlag,
        preAccuracy: q.preAccuracy,
        postAccuracy: q.postAccuracy,
        netGain: q.netGain,
        regressed: q.regressedCount,
        mastered: q.masteredCount,
        struggling: q.strugglingCount,
        improved: q.improvedCount,
      })),
    );
    const studentSheet = XLSX.utils.json_to_sheet(
      analysis.students.map((s) => ({
        employee_id: s.employee_id || s.id,
        employee_name: s.employee_name || s.name,
        preScore: s.preScore,
        postScore: s.postScore,
        gain: s.gain,
        riskBand: s.riskPrediction?.riskBand || "low",
        riskScore: s.riskPrediction?.riskScore || 0,
        predictedFailProbability: s.riskPrediction?.predictedFailProbability || 0,
      })),
    );
    XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");
    XLSX.utils.book_append_sheet(wb, questionSheet, "Question Analysis");
    XLSX.utils.book_append_sheet(wb, studentSheet, "Employee Risk");
    XLSX.writeFile(wb, `assessment_report_${reportDate}.xlsx`);
  };

  const exportPpt = async () => {
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_WIDE";
    const slide1 = pptx.addSlide();
    slide1.addText("Assessment Analyzer - Management Summary", {
      x: 0.5,
      y: 0.4,
      w: 12.5,
      h: 0.6,
      bold: true,
      fontSize: 24,
      color: "1E3A8A",
    });
    slide1.addText(
      `Trainer: ${trainer}\nDepartment: ${department}\nSubject: ${subject}\nDate: ${formatReportDate(
        reportDate,
      )}\nMean Gain: +${stats.meanGain}`,
      { x: 0.7, y: 1.2, w: 6.2, h: 2.2, fontSize: 14 },
    );
    slide1.addText(
      `Top 5 Reteach Topics:\n${faculty.topReteachTopics.join("\n") || "None"}`,
      { x: 7.0, y: 1.2, w: 5.5, h: 3, fontSize: 14, color: "B91C1C" },
    );

    const slide2 = pptx.addSlide();
    slide2.addText("Key Statistics", {
      x: 0.5,
      y: 0.4,
      w: 12,
      h: 0.5,
      bold: true,
      fontSize: 22,
    });
    slide2.addText(
      `95% CI Gain: [${statsSummary.confidence95Low}, ${statsSummary.confidence95High}]\n` +
        `p-value: ${statsSummary.pValueApprox} (Significant: ${statsSummary.significantAt05 ? "Yes" : "No"})\n` +
        `Risk Bands -> Low: ${reportStats.riskBandCounts.low}, Medium: ${reportStats.riskBandCounts.medium}, High: ${reportStats.riskBandCounts.high}\n` +
        `Quality Audit -> Good: ${reportStats.qualityCounts.good}, Ambiguous: ${reportStats.qualityCounts.ambiguous}, Too Easy: ${reportStats.qualityCounts.too_easy}, Too Hard: ${reportStats.qualityCounts.too_hard}`,
      { x: 0.7, y: 1.2, w: 12.2, h: 4.5, fontSize: 14 },
    );
    await pptx.writeFile({ fileName: `assessment_report_${reportDate}.pptx` });
  };

  const handleExportPack = async () => {
    exportExcel();
    await exportPpt();
    setTimeout(() => window.print(), 600);
  };

  const reviewQuestions = useMemo(
    () =>
      analysis.questionAnalysis.filter(
        (q) => q.facultySignal === "needs_review" || q.facultySignal === "critical",
      ),
    [analysis.questionAnalysis],
  );

  const atRiskStudents = useMemo(() => {
    const qCount = Math.max(stats.questionsCount, 1);
    return analysis.students.filter(
      (s) =>
        s.strugglingQuestions / qCount >= 0.5 ||
        s.regressedQuestions > s.improvedQuestions,
    );
  }, [analysis.students, stats.questionsCount]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">Loading analysis...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Nav />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 print:hidden">
          <div>
            <Link href="/">
              <a className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2 transition-colors">
                <ArrowLeft className="w-4 h-4 mr-1" /> Upload New Files
              </a>
            </Link>
            <h1 className="text-3xl font-heading font-bold text-foreground">Comprehensive Assessment Evaluation Report</h1>
            <p className="text-muted-foreground">Report Date: {formatReportDate(reportDate)}</p>
            <p className="text-muted-foreground">Trainer: {trainer}</p>
            <p className="text-muted-foreground">Department: {department}</p>
            <p className="text-muted-foreground">Subject: {subject}</p>
            <p className="text-muted-foreground">Training Time: {trainingTime}</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" /> Print
            </Button>
            <Button onClick={handleDownload} className="bg-primary hover:bg-primary/90">
              <Download className="w-4 h-4 mr-2" /> Download PDF
            </Button>
            <Button variant="secondary" onClick={exportExcel}>
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
            </Button>
            <Button variant="secondary" onClick={exportPpt}>
              <FileImage className="w-4 h-4 mr-2" /> PPT
            </Button>
            <Button onClick={handleExportPack} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Export Pack
            </Button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mb-6 print:hidden">
          PDF tip: In browser print settings, disable <span className="font-medium">Headers and footers</span> to remove website and time.
        </p>

        <div className="space-y-6 print:space-y-8" id="report-content">
          <Card className="border-none shadow-none bg-transparent print:block hidden">
            <div className="text-center py-8 border-b-2 border-primary mb-8">
              <h1 className="text-4xl font-bold font-heading mb-2">Pre/Post Test Deep Evaluation Report</h1>
              <p className="text-xl text-muted-foreground">Faculty Effectiveness and Student Mastery Analysis</p>
              <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                <PrintMeta label="Trainer" value={trainer} />
                <PrintMeta label="Department" value={department} />
                <PrintMeta label="Date" value={formatReportDate(reportDate)} />
                <PrintMeta label="Subject" value={subject} />
                <PrintMeta label="Training Time" value={trainingTime} />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Students"
              value={stats.totalStudents}
              icon={<Users className="w-5 h-5 text-blue-500" />}
              subtext={`${stats.discardedCount} discarded (incomplete)`}
              delay={0}
            />
            <StatCard
              title="Mean Pre-Score"
              value={`${stats.meanPre}%`}
              icon={<TrendingUp className="w-5 h-5 text-slate-500" />}
              subtext="Class baseline"
              delay={0.1}
            />
            <StatCard
              title="Mean Post-Score"
              value={`${stats.meanPost}%`}
              icon={<TrendingUp className="w-5 h-5 text-emerald-500" />}
              subtext={`+${(stats.meanPost - stats.meanPre).toFixed(1)}%`}
              trend="up"
              delay={0.2}
            />
            <StatCard
              title="Mean Gain"
              value={`+${stats.meanGain}`}
              icon={<CheckCircle2 className="w-5 h-5 text-primary" />}
              subtext={`Max gain: +${stats.maxGain}`}
              delay={0.3}
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 shadow-sm">
              <CardHeader>
                <CardTitle>Score Distribution Comparison</CardTitle>
                <CardDescription>Original summary retained, now with deeper sections below</CardDescription>
              </CardHeader>
              <CardContent className="h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analysis.distribution}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                    <XAxis dataKey="range" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="pre" name="Pre-Test" fill="hsl(215.4 16.3% 46.9%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="post" name="Post-Test" fill="hsl(221 83% 53%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Faculty Evaluation</CardTitle>
                <CardDescription>Appended advanced evaluation layer</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border p-3 bg-white">
                  <p className="text-xs text-muted-foreground">Overall Faculty Score</p>
                  <p className="text-2xl font-bold">{faculty.overallScore}</p>
                  <p className="text-sm font-medium">{faculty.overallRating}</p>
                </div>
                <div className="text-sm space-y-1">
                  <p>Effective Questions: <span className="font-semibold">{faculty.effectiveQuestions}</span></p>
                  <p>Review Questions: <span className="font-semibold">{faculty.reviewQuestions}</span></p>
                  <p>Critical Questions: <span className="font-semibold">{faculty.criticalQuestions}</span></p>
                </div>
                <div className="text-sm">
                  <p className="font-medium mb-1">Top 5 Topics To Reteach</p>
                  <div className="flex flex-wrap gap-1">
                    {faculty.topReteachTopics?.length ? (
                      faculty.topReteachTopics.map((topic) => (
                        <span key={topic} className="px-2 py-1 rounded bg-red-100 text-red-700 text-xs">
                          {topic}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">No reteach topics detected.</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Gain Confidence and Significance</CardTitle>
              <CardDescription>Statistical confidence band and significance for mean gain</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sample Size</TableHead>
                    <TableHead>Std Dev (Gain)</TableHead>
                    <TableHead>Std Error</TableHead>
                    <TableHead>95% CI (Gain)</TableHead>
                    <TableHead>t-Statistic</TableHead>
                    <TableHead>p-Value (Approx)</TableHead>
                    <TableHead>Significant @ 0.05</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>{statsSummary.sampleSize}</TableCell>
                    <TableCell>{statsSummary.stdDevGain}</TableCell>
                    <TableCell>{statsSummary.stdErrorGain}</TableCell>
                    <TableCell>
                      [{statsSummary.confidence95Low}, {statsSummary.confidence95High}]
                    </TableCell>
                    <TableCell>{statsSummary.tStatistic}</TableCell>
                    <TableCell>{statsSummary.pValueApprox}</TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          statsSummary.significantAt05
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {statsSummary.significantAt05 ? "Yes" : "No"}
                      </span>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-sm">
              <CardHeader>
              <CardTitle>Predictive Employee Risk Distribution</CardTitle>
                <CardDescription>Who is likely to fail next assessment</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Low", value: reportStats.riskBandCounts.low, color: "#16a34a" },
                        { name: "Medium", value: reportStats.riskBandCounts.medium, color: "#f59e0b" },
                        { name: "High", value: reportStats.riskBandCounts.high, color: "#dc2626" },
                      ]}
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      dataKey="value"
                      nameKey="name"
                      label
                    >
                      {[
                        { color: "#16a34a" },
                        { color: "#f59e0b" },
                        { color: "#dc2626" },
                      ].map((entry, idx) => (
                        <Cell key={`risk-cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Question Quality Audit</CardTitle>
                <CardDescription>Ambiguous / easy / hard quality breakdown</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Good", value: reportStats.qualityCounts.good, color: "#2563eb" },
                        { name: "Ambiguous", value: reportStats.qualityCounts.ambiguous, color: "#f59e0b" },
                        { name: "Too Easy", value: reportStats.qualityCounts.too_easy, color: "#16a34a" },
                        { name: "Too Hard", value: reportStats.qualityCounts.too_hard, color: "#dc2626" },
                      ]}
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      dataKey="value"
                      nameKey="name"
                      label
                    >
                      {[
                        { color: "#2563eb" },
                        { color: "#f59e0b" },
                        { color: "#16a34a" },
                        { color: "#dc2626" },
                      ].map((entry, idx) => (
                        <Cell key={`quality-cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-sm break-before-page">
            <CardHeader>
              <CardTitle>Case Rule Table (Per Question Per Employee)</CardTitle>
              <CardDescription>These are the exact 4 rules applied in analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case</TableHead>
                    <TableHead>Pre-Test</TableHead>
                    <TableHead>Post-Test</TableHead>
                    <TableHead>Interpretation</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Case 1</TableCell>
                    <TableCell>Correct</TableCell>
                    <TableCell>Wrong</TableCell>
                    <TableCell>Opposite of improvement (regression)</TableCell>
                    <TableCell>Needs review by faculty</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Case 2</TableCell>
                    <TableCell>Correct</TableCell>
                    <TableCell>Correct</TableCell>
                    <TableCell>Good retention / mastered</TableCell>
                    <TableCell>Maintain strategy</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Case 3</TableCell>
                    <TableCell>Wrong</TableCell>
                    <TableCell>Wrong</TableCell>
                    <TableCell>Persistent difficulty</TableCell>
                    <TableCell>Re-teach topic with extra examples</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Case 4</TableCell>
                    <TableCell>Wrong</TableCell>
                    <TableCell>Correct</TableCell>
                    <TableCell>Improvement</TableCell>
                    <TableCell>Positive outcome</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm break-before-page">
            <CardHeader>
              <CardTitle>Question-wise Evaluation Table</CardTitle>
              <CardDescription>Directly usable to evaluate faculty performance by topic</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Question</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead className="text-right">Pre %</TableHead>
                    <TableHead className="text-right">Post %</TableHead>
                    <TableHead className="text-right">Net Gain</TableHead>
                    <TableHead className="text-right">Case1 Regressed</TableHead>
                    <TableHead className="text-right">Case2 Mastered</TableHead>
                    <TableHead className="text-right">Case3 Struggling</TableHead>
                    <TableHead className="text-right">Case4 Improved</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Quality Audit</TableHead>
                    <TableHead>Faculty Signal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysis.questionAnalysis.map((q) => (
                    <TableRow key={q.question}>
                      <TableCell className="font-medium">{q.question}</TableCell>
                      <TableCell>{q.topic}</TableCell>
                      <TableCell className="text-right">{q.preAccuracy}%</TableCell>
                      <TableCell className="text-right">{q.postAccuracy}%</TableCell>
                      <TableCell className={`text-right ${q.netGain >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                        {q.netGain >= 0 ? "+" : ""}{q.netGain}%
                      </TableCell>
                      <TableCell className="text-right">{q.regressedCount}</TableCell>
                      <TableCell className="text-right">{q.masteredCount}</TableCell>
                      <TableCell className="text-right">{q.strugglingCount}</TableCell>
                      <TableCell className="text-right">{q.improvedCount}</TableCell>
                      <TableCell><DifficultyBadge difficulty={q.difficultyIndex} /></TableCell>
                      <TableCell><QualityBadge quality={q.qualityAudit.qualityFlag} /></TableCell>
                      <TableCell><SignalBadge signal={q.facultySignal} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Topic-Level Summary and Reteach Priority</CardTitle>
              <CardDescription>Faculty gaps aggregated at topic level</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Topic</TableHead>
                    <TableHead className="text-right">Questions</TableHead>
                    <TableHead className="text-right">Avg Pre %</TableHead>
                    <TableHead className="text-right">Avg Post %</TableHead>
                    <TableHead className="text-right">Avg Gain</TableHead>
                    <TableHead className="text-right">Regressed</TableHead>
                    <TableHead className="text-right">Struggling</TableHead>
                    <TableHead className="text-right">Priority Score</TableHead>
                    <TableHead>Signal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysis.topicAnalysis.map((topic) => (
                    <TableRow key={topic.topic}>
                      <TableCell className="font-medium">{topic.topic}</TableCell>
                      <TableCell className="text-right">{topic.questionCount}</TableCell>
                      <TableCell className="text-right">{topic.avgPreAccuracy}%</TableCell>
                      <TableCell className="text-right">{topic.avgPostAccuracy}%</TableCell>
                      <TableCell className={`text-right ${topic.avgNetGain >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                        {topic.avgNetGain >= 0 ? "+" : ""}{topic.avgNetGain}%
                      </TableCell>
                      <TableCell className="text-right">{topic.totalRegressed}</TableCell>
                      <TableCell className="text-right">{topic.totalStruggling}</TableCell>
                      <TableCell className="text-right">{topic.priorityScore}</TableCell>
                      <TableCell><SignalBadge signal={topic.facultySignal} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Faculty Topic Gaps (Hotspot Questions)</CardTitle>
              <CardDescription>If many students fail same question, faculty/topic review is required</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {faculty.hotspotQuestions.length > 0 ? (
                  faculty.hotspotQuestions.map((q) => (
                    <span key={q} className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                      {q}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">No hotspot questions detected.</span>
                )}
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Question</TableHead>
                    <TableHead>Signal</TableHead>
                    <TableHead>Recommendation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reviewQuestions.map((q) => (
                    <TableRow key={`review-${q.question}`}>
                      <TableCell className="font-medium">{q.question}</TableCell>
                      <TableCell><SignalBadge signal={q.facultySignal} /></TableCell>
                      <TableCell>{q.recommendation}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm break-before-page">
            <CardHeader>
              <CardTitle>Employee Transition Summary (Tabular)</CardTitle>
              <CardDescription>Identifies how each employee moved across the four rule cases</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-right">Pre %</TableHead>
                    <TableHead className="text-right">Post %</TableHead>
                    <TableHead className="text-right">Gain</TableHead>
                    <TableHead className="text-right">Case2 Mastered</TableHead>
                    <TableHead className="text-right">Case4 Improved</TableHead>
                    <TableHead className="text-right">Case1 Regressed</TableHead>
                    <TableHead className="text-right">Case3 Struggling</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysis.students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <div className="font-medium">{student.employee_name || student.name}</div>
                        <div className="text-xs text-muted-foreground">{student.employee_id || student.id}</div>
                      </TableCell>
                      <TableCell className="text-right">{student.preScore}</TableCell>
                      <TableCell className="text-right">{student.postScore}</TableCell>
                      <TableCell className={`text-right ${student.gain >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                        {student.gain >= 0 ? "+" : ""}{student.gain}
                      </TableCell>
                      <TableCell className="text-right">{student.masteredQuestions}</TableCell>
                      <TableCell className="text-right">{student.improvedQuestions}</TableCell>
                      <TableCell className="text-right">{student.regressedQuestions}</TableCell>
                      <TableCell className="text-right">{student.strugglingQuestions}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Cohort Signals</CardTitle>
                <CardDescription>Overall student outcomes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>High Performers: <span className="font-semibold">{studentSummary.highPerformers}</span></p>
                <p>At Risk Employees: <span className="font-semibold">{studentSummary.atRiskStudents}</span></p>
                <p>Regressing Employees: <span className="font-semibold">{studentSummary.regressingStudents}</span></p>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 shadow-sm">
              <CardHeader>
                <CardTitle>Question Post-Accuracy and Net Gain</CardTitle>
                <CardDescription>Quick visual for where teaching worked and where it needs reinforcement</CardDescription>
              </CardHeader>
              <CardContent className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analysis.questionAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                    <XAxis dataKey="question" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="postAccuracy" name="Post Accuracy %" fill="hsl(221 83% 53%)" />
                    <Bar dataKey="netGain" name="Net Gain %" fill="hsl(142 76% 36%)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>At-Risk Employees (Priority Follow-up)</CardTitle>
              <CardDescription>Employees with persistent difficulty or high regression trend</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Risk Band</TableHead>
                    <TableHead className="text-right">Fail Probability %</TableHead>
                    <TableHead className="text-right">Struggling Questions</TableHead>
                    <TableHead className="text-right">Regressed Questions</TableHead>
                    <TableHead className="text-right">Improved Questions</TableHead>
                    <TableHead>Drivers</TableHead>
                    <TableHead>Weighted Factors</TableHead>
                    <TableHead>Intervention Plan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {atRiskStudents.map((s) => (
                    <TableRow key={`risk-${s.id}`}>
                      <TableCell>
                        <div className="font-medium">{s.employee_name || s.name}</div>
                        <div className="text-xs text-muted-foreground">{s.employee_id || s.id}</div>
                      </TableCell>
                      <TableCell><RiskBadge band={s.riskPrediction?.riskBand || "low"} /></TableCell>
                      <TableCell className="text-right">{s.riskPrediction?.predictedFailProbability ?? 0}</TableCell>
                      <TableCell className="text-right">{s.strugglingQuestions}</TableCell>
                      <TableCell className="text-right">{s.regressedQuestions}</TableCell>
                      <TableCell className="text-right">{s.improvedQuestions}</TableCell>
                      <TableCell>{(s.riskPrediction?.drivers || []).join("; ") || "-"}</TableCell>
                      <TableCell>
                        {(s.riskPrediction?.factorBreakdown || [])
                          .map((f) => `${f.factor}: ${f.contribution}`)
                          .join(" | ") || "-"}
                      </TableCell>
                      <TableCell>{(s.riskPrediction?.interventionPlan || []).join(" | ") || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Participant Coverage (Auto-handled)</CardTitle>
              <CardDescription>
                Pre-only and post-only employees are detected automatically. No manual cleanup required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">
                Matched Employees: <span className="font-semibold">{coverage.matched}</span>
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-2">Pre-only ({coverage.preOnly.length})</p>
                  <div className="max-h-36 overflow-auto border rounded p-2 text-xs">
                    {coverage.preOnly.length
                      ? coverage.preOnly.map((e) => (
                          <div key={`pre-only-${e.employee_id}`}>
                            {e.employee_id} - {e.employee_name}
                          </div>
                        ))
                      : "None"}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Post-only ({coverage.postOnly.length})</p>
                  <div className="max-h-36 overflow-auto border rounded p-2 text-xs">
                    {coverage.postOnly.length
                      ? coverage.postOnly.map((e) => (
                          <div key={`post-only-${e.employee_id}`}>
                            {e.employee_id} - {e.employee_name}
                          </div>
                        ))
                      : "None"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm break-before-page">
            <CardHeader>
              <CardTitle>Employee x Question Detailed Matrix</CardTitle>
              <CardDescription>
                Appended detailed appendix for deep audit. This section alone can span many pages.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    {analysis.questionAnalysis.map((q) => (
                      <TableHead key={`head-${q.question}`} className="text-center min-w-[72px]">
                        {q.question}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysis.students.map((student) => {
                    const transitionMap = new Map(
                      (student.transitionByQuestion || []).map((t) => [t.question, t.transition]),
                    );
                    return (
                      <TableRow key={`matrix-${student.id}`}>
                        <TableCell className="font-medium whitespace-nowrap">
                          {student.employee_name || student.name}
                        </TableCell>
                        {analysis.questionAnalysis.map((q) => {
                          const transition = (transitionMap.get(q.question) || "struggling") as TransitionType;
                          return (
                            <TableCell key={`${student.id}-${q.question}`} className="text-center">
                              <TransitionBadge transition={transition} compact />
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Executive Observations</CardTitle>
              <CardDescription>Auto-generated findings for faculty and management review</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {faculty.keyObservations.map((obs, idx) => (
                <p key={`obs-${idx}`} className="flex gap-2">
                  <span className="font-semibold">{idx + 1}.</span>
                  <span>{obs}</span>
                </p>
              ))}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function PrintMeta({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-left">
      <span className="block text-muted-foreground">{label}</span>
      <span className="font-semibold text-lg">{value}</span>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  subtext,
  trend,
  delay,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  subtext: string;
  trend?: "up";
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
    >
      <Card className="shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
            {icon}
          </div>
          <div className="text-2xl font-bold font-heading mb-1">{value}</div>
          <p className={`text-xs ${trend === "up" ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
            {subtext}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function SignalBadge({ signal }: { signal: FacultySignal }) {
  if (signal === "effective") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
        <Target className="w-3 h-3" /> Effective
      </span>
    );
  }
  if (signal === "critical") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
        <AlertTriangle className="w-3 h-3" /> Critical
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
      <AlertTriangle className="w-3 h-3" /> Needs Review
    </span>
  );
}

function DifficultyBadge({
  difficulty,
}: {
  difficulty: QuestionAnalysis["difficultyIndex"];
}) {
  if (difficulty === "easy") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
        Easy
      </span>
    );
  }
  if (difficulty === "hard") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
        Hard
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
      Medium
    </span>
  );
}

function QualityBadge({ quality }: { quality: QualityFlag }) {
  if (quality === "good") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
        Good
      </span>
    );
  }
  if (quality === "too_easy") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
        Too Easy
      </span>
    );
  }
  if (quality === "too_hard") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
        Too Hard
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
      Ambiguous
    </span>
  );
}

function RiskBadge({ band }: { band: RiskBand }) {
  if (band === "high") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
        High
      </span>
    );
  }
  if (band === "medium") {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
      Low
    </span>
  );
}

function TransitionBadge({
  transition,
  compact = false,
}: {
  transition: TransitionType;
  compact?: boolean;
}) {
  const className =
    transition === "mastered"
      ? "bg-emerald-100 text-emerald-700"
      : transition === "improved"
      ? "bg-blue-100 text-blue-700"
      : transition === "regressed"
      ? "bg-red-100 text-red-700"
      : "bg-slate-100 text-slate-700";

  const label =
    transition === "mastered"
      ? "C-C"
      : transition === "improved"
      ? "W-C"
      : transition === "regressed"
      ? "C-W"
      : "W-W";

  return (
    <span className={`inline-flex items-center justify-center px-2 py-1 rounded text-xs font-medium ${className}`}>
      {compact ? label : transition}
    </span>
  );
}
