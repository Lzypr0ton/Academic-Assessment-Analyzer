import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine
} from "recharts";
import {
  ArrowLeft, Download, Printer, Share2,
  TrendingUp, Users, AlertCircle, CheckCircle2,
  MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Nav } from "@/components/nav";
import { MOCK_ANALYSIS } from "@/lib/mock-data";
import { useToast } from "@/hooks/use-toast";

export default function Report() {
  const { toast } = useToast();
  const [instructor, setInstructor] = useState("Instructor");
  const [analysis, setAnalysis] = useState(MOCK_ANALYSIS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedName = localStorage.getItem('instructorName');
    if (storedName) setInstructor(storedName);

    const storedAnalysis = localStorage.getItem('analysisResults');
    if (storedAnalysis) {
      try {
        const parsed = JSON.parse(storedAnalysis);
        setAnalysis(parsed);
      } catch (err) {
        console.error('Failed to parse analysis results:', err);
        toast({
          title: "Error",
          description: "Failed to load analysis results. Using sample data.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "No analysis data",
        description: "Please upload files and generate an analysis.",
        variant: "default"
      });
    }
    setIsLoading(false);
  }, [toast]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    toast({
      title: "Downloading Report...",
      description: "Your PDF report is being generated.",
    });
    setTimeout(() => {
      window.print();
    }, 1000);
  };

  const stats = analysis.summary;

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

      <main className="container mx-auto px-4 py-8 max-w-6xl">

        {/* Header Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 print:hidden">
          <div>
            <Link href="/">
              <a className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2 transition-colors">
                <ArrowLeft className="w-4 h-4 mr-1" /> Upload New Files
              </a>
            </Link>
            <h1 className="text-3xl font-heading font-bold text-foreground">Analysis Report</h1>
            <p className="text-muted-foreground">Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" /> Print
            </Button>
            <Button onClick={handleDownload} className="bg-primary hover:bg-primary/90">
              <Download className="w-4 h-4 mr-2" /> Download PDF
            </Button>
          </div>
        </div>

        {/* Report Content - This part is printed */}
        <div className="space-y-6 print:space-y-8" id="report-content">

          {/* Cover / Header Info */}
          <Card className="border-none shadow-none bg-transparent print:block hidden">
            <div className="text-center py-8 border-b-2 border-primary mb-8">
              <h1 className="text-4xl font-bold font-heading mb-2">Pre-test / Post-test Analysis</h1>
              <p className="text-xl text-muted-foreground">Course Performance Report</p>
              <div className="mt-6 flex justify-center gap-8 text-sm">
                <div className="text-left">
                  <span className="block text-muted-foreground">Instructor</span>
                  <span className="font-semibold text-lg">{instructor}</span>
                </div>
                <div className="text-left">
                  <span className="block text-muted-foreground">Date</span>
                  <span className="font-semibold text-lg">{new Date().toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Stats Grid */}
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
              subtext="Class Average"
              delay={0.1}
            />
            <StatCard
              title="Mean Post-Score"
              value={`${stats.meanPost}%`}
              icon={<TrendingUp className="w-5 h-5 text-emerald-500" />}
              subtext={`+${(stats.meanPost - stats.meanPre).toFixed(1)}% improvement`}
              trend="up"
              delay={0.2}
            />
            <StatCard
              title="Avg. Gain"
              value={`+${stats.meanGain}`}
              icon={<CheckCircle2 className="w-5 h-5 text-primary" />}
              subtext="Points per student"
              delay={0.3}
            />
          </div>

          {/* Charts Section */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 shadow-sm">
              <CardHeader>
                <CardTitle>Score Distribution Comparison</CardTitle>
                <CardDescription>Comparing frequency of scores between pre and post tests</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analysis.distribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                    <XAxis dataKey="range" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      cursor={{ fill: 'transparent' }}
                    />
                    <Legend />
                    <Bar dataKey="pre" name="Pre-Test" fill="hsl(215.4 16.3% 46.9%)" radius={[4, 4, 0, 0]} barSize={30} />
                    <Bar dataKey="post" name="Post-Test" fill="hsl(221 83% 53%)" radius={[4, 4, 0, 0]} barSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Key Insights</CardTitle>
                <CardDescription>Automated analysis findings</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center mt-1 shrink-0">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">Significant Improvement</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        The class average improved by <span className="font-medium text-emerald-600">{(stats.meanPost - stats.meanPre).toFixed(1)}%</span>. This indicates effective instruction for the majority of the cohort.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mt-1 shrink-0">
                      <Users className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">Participation Rate</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        <span className="font-medium text-foreground">{Math.round((stats.totalStudents / (stats.totalStudents + stats.discardedCount)) * 100)}%</span> of enrolled students completed both assessments.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Table */}
          <Card className="shadow-sm break-before-page">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Detailed Student Performance</CardTitle>
                  <CardDescription>Individual gain analysis sorted by improvement</CardDescription>
                </div>
                <Button variant="ghost" size="sm" className="h-8 gap-1">
                  <MoreHorizontal className="w-4 h-4" /> Filter
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead className="text-right">Pre-Test</TableHead>
                    <TableHead className="text-right">Post-Test</TableHead>
                    <TableHead className="text-right">Gain</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysis.students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">
                        <div>{student.name}</div>
                        <div className="text-xs text-muted-foreground">{student.id}</div>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{student.preScore}</TableCell>
                      <TableCell className="text-right font-medium">{student.postScore}</TableCell>
                      <TableCell className="text-right">
                        <span className={`inline-flex items-center ${student.gain > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {student.gain > 0 ? '+' : ''}{student.gain}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={student.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon, subtext, trend, delay }: any) {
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
          <p className={`text-xs ${trend === 'up' ? 'text-emerald-600 font-medium' : 'text-muted-foreground'}`}>
            {subtext}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'improved') {
    return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Improved</span>
  }
  if (status === 'declined') {
    return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">Declined</span>
  }
  return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">Same</span>
}
