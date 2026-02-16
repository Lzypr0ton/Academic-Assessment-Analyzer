import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import Papa from "papaparse";
import * as XLSX from "xlsx";

interface StudentResult {
  id: string;
  name: string;
  preScore: number;
  postScore: number;
  gain: number;
  status: 'improved' | 'declined' | 'same';
}

interface AnalysisResult {
  summary: {
    totalStudents: number;
    questionsCount: number;
    discardedCount: number;
    meanPre: number;
    meanPost: number;
    meanGain: number;
    maxGain: number;
  };
  distribution: Array<{ range: string; pre: number; post: number }>;
  students: StudentResult[];
}

const upload = multer({ storage: multer.memoryStorage() });

// Parse CSV or Excel file and return array of objects
async function parseFile(file: Express.Multer.File): Promise<any[]> {
  const isExcel = file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls');
  
  if (isExcel) {
    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(worksheet);
  } else {
    return new Promise((resolve, reject) => {
      Papa.parse(file.buffer.toString(), {
        header: true,
        complete: (results) => resolve(results.data),
        error: (error) => reject(error),
      });
    });
  }
}

// Calculate analysis statistics from pre/post data
function calculateAnalysis(preData: any[], postData: any[]): AnalysisResult {
  // Create maps by Student_ID for matching
  const preMap = new Map<string, any>();
  const postMap = new Map<string, any>();

  // Function to calculate total score from question columns
  function calculateScore(row: any): number {
    let total = 0;
    let questionCount = 0;
    // Look for Q1-Q20 columns (question columns)
    for (let i = 1; i <= 20; i++) {
      const key = `Q${i}`;
      if (row[key] !== undefined) {
        total += parseInt(row[key]) || 0;
        questionCount++;
      }
    }
    return questionCount > 0 ? (total / questionCount) * 100 : 0;
  }

  // Map pre-test data by Student_ID
  preData.forEach((row) => {
    if (row.Student_ID) {
      preMap.set(String(row.Student_ID), {
        name: row.Student_Name || `Student ${row.Student_ID}`,
        score: calculateScore(row),
      });
    }
  });

  // Map post-test data by Student_ID
  postData.forEach((row) => {
    if (row.Student_ID) {
      postMap.set(String(row.Student_ID), {
        name: row.Student_Name || `Student ${row.Student_ID}`,
        score: calculateScore(row),
      });
    }
  });

  // Match students and calculate gains
  const students: StudentResult[] = [];
  let discardedCount = 0;

  preMap.forEach((preValue, studentId) => {
    const postValue = postMap.get(studentId);
    
    if (!postValue) {
      discardedCount++;
      return;
    }

    const gain = postValue.score - preValue.score;
    students.push({
      id: String(studentId),
      name: preValue.name,
      preScore: Math.round(preValue.score * 10) / 10,
      postScore: Math.round(postValue.score * 10) / 10,
      gain: Math.round(gain * 10) / 10,
      status: gain > 0.5 ? 'improved' : gain < -0.5 ? 'declined' : 'same',
    });
  });

  // Calculate summary statistics
  const meanPre = students.length > 0 
    ? students.reduce((sum, s) => sum + s.preScore, 0) / students.length 
    : 0;
  const meanPost = students.length > 0
    ? students.reduce((sum, s) => sum + s.postScore, 0) / students.length 
    : 0;
  const meanGain = meanPost - meanPre;
  const maxGain = students.length > 0 
    ? Math.max(...students.map(s => s.gain)) 
    : 0;

  // Calculate distribution (percentage-based buckets)
  const distribution = [
    { range: '0-20%', pre: 0, post: 0 },
    { range: '21-40%', pre: 0, post: 0 },
    { range: '41-60%', pre: 0, post: 0 },
    { range: '61-80%', pre: 0, post: 0 },
    { range: '81-100%', pre: 0, post: 0 },
  ];

  students.forEach(student => {
    const preIdx = Math.floor(student.preScore / 20);
    const postIdx = Math.floor(student.postScore / 20);
    if (preIdx >= 0 && preIdx < 5) distribution[preIdx].pre++;
    if (postIdx >= 0 && postIdx < 5) distribution[postIdx].post++;
  });

  return {
    summary: {
      totalStudents: students.length,
      questionsCount: 10, // We're assuming 10 questions from Q1-Q10
      discardedCount,
      meanPre: Math.round(meanPre * 10) / 10,
      meanPost: Math.round(meanPost * 10) / 10,
      meanGain: Math.round(meanGain * 10) / 10,
      maxGain: Math.round(maxGain * 10) / 10,
    },
    distribution,
    students: students.sort((a, b) => b.gain - a.gain),
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Analysis endpoint - accepts pre/post test files
  app.post('/api/analyze', upload.fields([
    { name: 'preFile', maxCount: 1 },
    { name: 'postFile', maxCount: 1 }
  ]), async (req: Request, res: Response) => {
    try {
      const files = req.files as { [key: string]: Express.Multer.File[] };
      
      if (!files.preFile || !files.postFile) {
        return res.status(400).json({ error: 'Both pre and post files are required' });
      }

      const preData = await parseFile(files.preFile[0]);
      const postData = await parseFile(files.postFile[0]);

      const analysis = calculateAnalysis(preData, postData);
      
      res.json(analysis);
    } catch (error: any) {
      console.error('Analysis error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  return httpServer;
}
