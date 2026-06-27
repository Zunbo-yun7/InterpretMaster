import type { HistoryItem, GradeRecord, YearGradeRecord, StudyReport } from '@/types';

const HISTORY_KEY = 'handwriting_ocr_history';
const GRADE_RECORDS_KEY = 'grade_records';
const STUDY_REPORT_KEY = 'study_report';
const MAX_HISTORY_ITEMS = 20;

export function getHistory(): HistoryItem[] {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save history:', e);
  }
}

export function addHistoryItem(item: HistoryItem): HistoryItem[] {
  const history = getHistory();
  history.unshift(item);
  if (history.length > MAX_HISTORY_ITEMS) {
    history.splice(MAX_HISTORY_ITEMS);
  }
  saveHistory(history);
  return history;
}

export function deleteHistoryItem(id: string): HistoryItem[] {
  const history = getHistory();
  const filtered = history.filter(item => item.id !== id);
  saveHistory(filtered);
  return filtered;
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 60000) {
    return '刚刚';
  }
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)} 分钟前`;
  }
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)} 小时前`;
  }
  if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)} 天前`;
  }
  
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function compressImage(
  file: File,
  maxWidth = 2000,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function downloadText(text: string, filename = 'recognition-result.txt'): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

export function getGradeRecords(): GradeRecord[] {
  try {
    const data = localStorage.getItem(GRADE_RECORDS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveGradeRecords(records: GradeRecord[]): void {
  try {
    localStorage.setItem(GRADE_RECORDS_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Failed to save grade records:', e);
  }
}

export function addGradeRecord(record: GradeRecord): GradeRecord[] {
  const records = getGradeRecords();
  records.push(record);
  saveGradeRecords(records);
  return records;
}

export function addYearGradeRecord(yearRecord: YearGradeRecord): GradeRecord[] {
  const records = getGradeRecords();
  yearRecord.results.forEach(record => {
    records.push(record);
  });
  saveGradeRecords(records);
  return records;
}

export function deleteGradeRecord(id: string): GradeRecord[] {
  const records = getGradeRecords();
  const filtered = records.filter(record => record.id !== id);
  saveGradeRecords(filtered);
  return filtered;
}

export function deleteYearGradeRecords(year: number): GradeRecord[] {
  const records = getGradeRecords();
  const filtered = records.filter(record => record.year !== year);
  saveGradeRecords(filtered);
  return filtered;
}

export function clearGradeRecords(): void {
  localStorage.removeItem(GRADE_RECORDS_KEY);
}

export function getUniqueYears(): number[] {
  const records = getGradeRecords();
  const years = [...new Set(records.map(r => r.year))];
  return years.sort((a, b) => b - a);
}

export function getTotalQuestions(): number {
  return getGradeRecords().length;
}

export function getTotalYears(): number {
  return getUniqueYears().length;
}

export function getAverageScore(): number {
  const records = getGradeRecords();
  if (records.length === 0) return 0;
  const total = records.reduce((sum, r) => sum + r.score, 0);
  return total / records.length;
}

export function getScoreTrend(): Array<{ date: string; score: number; count: number }> {
  const records = getGradeRecords();
  const dateMap = new Map<string, { total: number; count: number }>();
  
  records.forEach(record => {
    const date = new Date(record.createdAt).toLocaleDateString('zh-CN');
    const existing = dateMap.get(date) || { total: 0, count: 0 };
    dateMap.set(date, {
      total: existing.total + record.score,
      count: existing.count + 1
    });
  });
  
  return Array.from(dateMap.entries()).map(([date, data]) => ({
    date,
    score: data.total / data.count,
    count: data.count
  })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function getAbilityData(): Array<{ subject: string; score: number }> {
  const records = getGradeRecords();
  if (records.length === 0) {
    return [
      { subject: '词汇', score: 0 },
      { subject: '语法', score: 0 },
      { subject: '句式', score: 0 },
      { subject: '表达', score: 0 },
      { subject: '逻辑', score: 0 }
    ];
  }

  // 使用存储的能力指标数据
  const abilityScores: Record<string, { total: number; count: number }> = {
    '词汇': { total: 0, count: 0 },
    '语法': { total: 0, count: 0 },
    '句式': { total: 0, count: 0 },
    '表达': { total: 0, count: 0 },
    '逻辑': { total: 0, count: 0 }
  };

  records.forEach(record => {
    if (record.abilityMetrics) {
      abilityScores['词汇'].total += record.abilityMetrics.vocabulary;
      abilityScores['词汇'].count += 1;
      abilityScores['语法'].total += record.abilityMetrics.grammar;
      abilityScores['语法'].count += 1;
      abilityScores['句式'].total += record.abilityMetrics.sentenceStructure;
      abilityScores['句式'].count += 1;
      abilityScores['表达'].total += record.abilityMetrics.expression;
      abilityScores['表达'].count += 1;
      abilityScores['逻辑'].total += record.abilityMetrics.logic;
      abilityScores['逻辑'].count += 1;
    }
  });

  return Object.entries(abilityScores).map(([subject, data]) => ({
    subject,
    score: data.count > 0 ? Math.round(data.total / data.count) : 0
  }));
}

export function getYearScoreStats(): Array<{ year: number; avgScore: number; count: number }> {
  const records = getGradeRecords();
  const yearMap = new Map<number, { total: number; count: number }>();
  
  records.forEach(record => {
    const existing = yearMap.get(record.year) || { total: 0, count: 0 };
    yearMap.set(record.year, {
      total: existing.total + record.score,
      count: existing.count + 1
    });
  });
  
  return Array.from(yearMap.entries()).map(([year, data]) => ({
    year,
    avgScore: data.total / data.count,
    count: data.count
  })).sort((a, b) => a.year - b.year);
}

export function predictScore(): { predictedScore: number; confidence: number; confidenceLevel: string } {
  const records = getGradeRecords();
  const trend = getScoreTrend();
  
  if (records.length < 2) {
    return { predictedScore: 0, confidence: 0, confidenceLevel: '数据不足' };
  }
  
  // 将2分制分数转换为10分制
  const scores10 = trend.map(t => t.score * 5); // 2分 -> 10分
  
  if (scores10.length < 2) {
    const avgScore10 = getAverageScore() * 5;
    return { 
      predictedScore: Math.round(avgScore10 * 10) / 10, 
      confidence: 0.3,
      confidenceLevel: '样本较少'
    };
  }

  const recent = scores10.slice(-5);
  
  // 线性回归计算趋势
  let slope = 0;
  const n = recent.length;
  const sumX = recent.reduce((s, _, i) => s + i, 0);
  const sumY = recent.reduce((s, v) => s + v, 0);
  const sumXY = recent.reduce((s, v, i) => s + i * v, 0);
  const sumX2 = recent.reduce((s, _, i) => s + i * i, 0);
  
  const denom = n * sumX2 - sumX * sumX;
  if (denom !== 0) {
    slope = (n * sumXY - sumX * sumY) / denom;
  }
  
  // 预测下一阶段的分数
  const lastScore = recent[recent.length - 1];
  const predictedRaw = lastScore + slope;
  
  // 考虑历史平均的影响
  const avgAll = recent.reduce((a, b) => a + b, 0) / n;
  const predictedScore = Math.max(0, Math.min(10, predictedRaw * 0.7 + avgAll * 0.3));
  
  // 计算置信度
  const variance = recent.reduce((s, v) => s + Math.pow(v - avgAll, 2), 0) / n;
  const stdDev = Math.sqrt(variance);
  
  // 置信度因素：样本数量、趋势稳定性、数据一致性
  const sampleFactor = Math.min(records.length / 10, 1); // 样本越多越可信
  const trendFactor = 1 - Math.min(Math.abs(slope) * 2, 0.3); // 趋势越平稳越可信
  const consistencyFactor = Math.max(0, 1 - stdDev / 5); // 数据越一致越可信
  
  const confidence = Math.round((sampleFactor * 0.4 + trendFactor * 0.3 + consistencyFactor * 0.3) * 100) / 100;
  const clampedConfidence = Math.max(0.1, Math.min(0.95, confidence));
  
  // 置信度等级
  let confidenceLevel: string;
  if (clampedConfidence >= 0.8) {
    confidenceLevel = '非常有把握';
  } else if (clampedConfidence >= 0.6) {
    confidenceLevel = '比较把握';
  } else if (clampedConfidence >= 0.4) {
    confidenceLevel = '一般把握';
  } else {
    confidenceLevel = '把握较低';
  }
  
  return { 
    predictedScore: Math.round(predictedScore * 10) / 10, 
    confidence: clampedConfidence,
    confidenceLevel
  };
}

export function getStudyReport(): StudyReport | null {
  try {
    const data = localStorage.getItem(STUDY_REPORT_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function saveStudyReport(report: StudyReport): void {
  try {
    localStorage.setItem(STUDY_REPORT_KEY, JSON.stringify(report));
  } catch (e) {
    console.error('Failed to save study report:', e);
  }
}
