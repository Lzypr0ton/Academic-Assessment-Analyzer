import { useCallback, useState } from "react";
import { useLocation } from "wouter";
import { Upload, FileText, CheckCircle2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [trainer, setTrainer] = useState("");
  const [department, setDepartment] = useState("");
  const [subject, setSubject] = useState("");
  const [reportDate, setReportDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [trainingTime, setTrainingTime] = useState("");
  const [topicMapping, setTopicMapping] = useState("");
  const [preFile, setPreFile] = useState<File | null>(null);
  const [postFile, setPostFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent | { preventDefault: () => void, dataTransfer: { files: FileList } }, type: 'pre' | 'post') => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx'))) {
      if (type === 'pre') setPreFile(file);
      else setPostFile(file);
    } else {
      toast({
        title: "Invalid file type",
        description: "Please upload CSV or Excel files only.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleGenerate = async () => {
    if (!trainer) {
      toast({ title: "Trainer name required", description: "Please enter your name.", variant: "destructive" });
      return;
    }
    if (!department) {
      toast({ title: "Department required", description: "Please enter department.", variant: "destructive" });
      return;
    }
    if (!subject) {
      toast({ title: "Subject required", description: "Please enter the test subject.", variant: "destructive" });
      return;
    }
    if (!trainingTime) {
      toast({
        title: "Training time required",
        description: "Please enter training time.",
        variant: "destructive",
      });
      return;
    }
    if (!preFile || !postFile) {
      toast({ title: "Files required", description: "Please upload both pre-test and post-test files.", variant: "destructive" });
      return;
    }
    
    setIsAnalyzing(true);
    
    try {
      const formData = new FormData();
      formData.append('preFile', preFile);
      formData.append('postFile', postFile);
      formData.append('topicMapping', topicMapping);
      
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Analysis failed');
      }

      const analysis = await response.json();
      
      // Store the analysis results and instructor name
      localStorage.setItem('trainerName', trainer);
      localStorage.setItem('departmentName', department);
      localStorage.setItem('subjectName', subject);
      localStorage.setItem('reportDate', reportDate);
      localStorage.setItem('trainingTime', trainingTime);
      localStorage.setItem('topicMapping', topicMapping);
      localStorage.setItem('analysisResults', JSON.stringify(analysis));
      
      setLocation("/report");
    } catch (error: any) {
      toast({
        title: "Analysis failed",
        description: error.message,
        variant: "destructive"
      });
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none overflow-hidden">
        {/* Abstract background pattern */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/20 blur-[100px]" />
      </div>

      <div className="container mx-auto px-4 py-12 md:py-24 relative z-10 max-w-4xl">
        <div className="text-center mb-16 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl md:text-6xl font-bold font-heading text-foreground tracking-tight mb-4">
              Academic Assessment <br />
              <span className="text-primary">Analysis Tool</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Generate comprehensive Pre-test / Post-test analysis reports in seconds. 
              Upload your Microsoft Forms data and get instant statistical insights.
            </p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="p-8 shadow-xl border-border/50 bg-card/80 backdrop-blur-xl">
            <div className="space-y-8">
              
              <div className="space-y-2">
                <Label htmlFor="trainer" className="text-base font-semibold">Trainer Name</Label>
                <Input 
                  id="trainer" 
                  placeholder="e.g. Dr. Sarah Connor" 
                  className="h-12 text-lg"
                  value={trainer}
                  onChange={(e) => setTrainer(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="department" className="text-base font-semibold">Department</Label>
                <Input
                  id="department"
                  placeholder="e.g. Computer Science"
                  className="h-12 text-lg"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reportDate" className="text-base font-semibold">Report Date</Label>
                <Input
                  id="reportDate"
                  type="date"
                  className="h-12 text-lg"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject" className="text-base font-semibold">Subject</Label>
                <Input
                  id="subject"
                  placeholder="e.g. Mathematics"
                  className="h-12 text-lg"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="trainingTime" className="text-base font-semibold">Training Time</Label>
                <Input
                  id="trainingTime"
                  placeholder="e.g. 10:00 AM - 12:00 PM"
                  className="h-12 text-lg"
                  value={trainingTime}
                  onChange={(e) => setTrainingTime(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="topicMapping" className="text-base font-semibold">
                  Question-Topic Mapping (Optional)
                </Label>
                <Textarea
                  id="topicMapping"
                  placeholder={"Q1: Introduction\nQ2: Core Concepts\nQ3: Advanced Topic"}
                  className="min-h-[120px] text-sm"
                  value={topicMapping}
                  onChange={(e) => setTopicMapping(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  One line per mapping. Example: <span className="font-medium">Q1: Algebra</span>
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Pre-Test Upload */}
                <UploadZone 
                  label="Pre-Test Data" 
                  file={preFile} 
                  onDrop={(e: any) => handleDrop(e, 'pre')}
                  onClear={() => setPreFile(null)}
                  accept=".csv, .xlsx"
                  color="text-blue-500"
                  bgColor="bg-blue-500/5"
                  borderColor="border-blue-200 hover:border-blue-400"
                />

                {/* Post-Test Upload */}
                <UploadZone 
                  label="Post-Test Data" 
                  file={postFile} 
                  onDrop={(e: any) => handleDrop(e, 'post')}
                  onClear={() => setPostFile(null)}
                  accept=".csv, .xlsx"
                  color="text-emerald-500"
                  bgColor="bg-emerald-500/5"
                  borderColor="border-emerald-200 hover:border-emerald-400"
                />
              </div>

              <Button 
                size="lg" 
                className="w-full h-14 text-lg font-heading font-semibold shadow-lg shadow-primary/20"
                onClick={handleGenerate}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <span className="flex items-center gap-2">
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                    />
                    Processing Analysis...
                  </span>
                ) : (
                  "Generate Analysis Report"
                )}
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

function UploadZone({ label, file, onDrop, onClear, accept, color, bgColor, borderColor }: any) {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div className="space-y-2">
      <Label className="text-base font-medium">{label}</Label>
      <div 
        className={`relative h-48 rounded-xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center cursor-pointer overflow-hidden
          ${isDragOver ? 'border-primary bg-primary/5 scale-[1.02]' : `${borderColor} ${bgColor}`}
        `}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => { setIsDragOver(false); onDrop(e); }}
      >
        <AnimatePresence mode="wait">
          {file ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-card p-4"
            >
              <FileText className={`w-12 h-12 mb-2 ${color}`} />
              <p className="font-medium text-sm text-center truncate w-full px-4">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute top-2 right-2 hover:bg-destructive/10 hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); onClear(); }}
              >
                <X className="w-4 h-4" />
              </Button>
              <div className="absolute bottom-3 flex items-center gap-1.5 text-emerald-600 text-xs font-medium bg-emerald-100/50 px-2 py-1 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Ready
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center text-center p-4"
            >
              <div className={`w-12 h-12 rounded-full ${bgColor} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <Upload className={`w-6 h-6 ${color}`} />
              </div>
              <p className="font-medium text-foreground">Click or Drag File</p>
              <p className="text-xs text-muted-foreground mt-1">Supports CSV, Excel</p>
            </motion.div>
          )}
        </AnimatePresence>
        <input 
          type="file" 
          className="absolute inset-0 opacity-0 cursor-pointer" 
          accept={accept} 
          onChange={(e) => {
            if (e.target.files?.[0]) {
              // Create a synthetic drop event
              const syntheticEvent = {
                preventDefault: () => {},
                dataTransfer: { files: e.target.files }
              };
              onDrop(syntheticEvent);
            }
          }}
        />
      </div>
    </div>
  );
}
