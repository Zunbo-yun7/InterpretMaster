export interface HistoryItem {
  id: string;
  imageData: string;
  text: string;
  language: string;
  confidence: number;
  createdAt: number;
}

export interface GradeRecord {
  id: string;
  year: number;
  question: number;
  userTranslation: string;
  score: number;
  maxScore: number;
  originalText: string;
  referenceText: string;
  scoringDetails: Array<{
    point: string;
    matched: boolean;
    reason: string;
    partialMatch?: boolean;
    partialReason?: string;
  }>;
  wrongTranslationsFound: string[];
  improvementSuggestions: string[];
  overallComment: string;
  abilityMetrics: {
    vocabulary: number;
    grammar: number;
    sentenceStructure: number;
    expression: number;
    logic: number;
  };
  createdAt: number;
}

export interface YearGradeRecord {
  id: string;
  year: number;
  results: GradeRecord[];
  totalScore: number;
  maxScore: number;
  createdAt: number;
}

export interface StudyReport {
  id: string;
  generatedAt: number;
  totalQuestions: number;
  totalYears: number;
  averageScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  radarData: {
    subject: string;
    score: number;
  }[];
  trendData: {
    date: string;
    score: number;
  }[];
  prediction: {
    predictedScore: number;
    confidence: number;
    confidenceLevel?: string;
  };
}

export interface OCRResult {
  text: string;
  confidence: number;
}

export type LanguageOption = {
  value: string;
  label: string;
  tesseractCode: string;
};

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { value: 'chi_sim', label: '简体中文', tesseractCode: 'chi_sim' },
  { value: 'eng', label: '英文', tesseractCode: 'eng' },
  { value: 'chi_sim+eng', label: '中英混合', tesseractCode: 'chi_sim+eng' },
];
