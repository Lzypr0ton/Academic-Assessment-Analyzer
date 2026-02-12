
export interface StudentResult {
  id: string;
  name: string;
  preScore: number;
  postScore: number;
  gain: number;
  status: 'improved' | 'declined' | 'same';
}

export const MOCK_ANALYSIS = {
  summary: {
    totalStudents: 42,
    questionsCount: 20,
    discardedCount: 3,
    meanPre: 45.2,
    meanPost: 78.5,
    meanGain: 33.3,
    maxGain: 55,
  },
  distribution: [
    { range: '0-20%', pre: 5, post: 0 },
    { range: '21-40%', pre: 15, post: 1 },
    { range: '41-60%', pre: 12, post: 5 },
    { range: '61-80%', pre: 8, post: 15 },
    { range: '81-100%', pre: 2, post: 21 },
  ],
  students: Array.from({ length: 42 }, (_, i) => {
    const pre = Math.floor(Math.random() * 40) + 30; // 30-70
    const post = Math.floor(Math.random() * 30) + 70; // 70-100
    const gain = post - pre;
    return {
      id: `STU-${1000 + i}`,
      name: [
        "Alex Johnson", "Sam Smith", "Jordan Lee", "Casey Brown", "Taylor Wilson", 
        "Morgan Davis", "Riley Miller", "Quinn Anderson", "Avery Thomas", "Skyler Jackson"
      ][i % 10] + (i > 9 ? ` ${Math.floor(i/10)}` : ""),
      preScore: pre,
      postScore: post,
      gain: gain,
      status: gain > 0 ? 'improved' : gain < 0 ? 'declined' : 'same'
    };
  }).sort((a, b) => b.gain - a.gain)
};
