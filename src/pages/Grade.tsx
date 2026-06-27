import { useState, useEffect } from 'react';
import { Calendar, FileText, Wand2, CheckCircle, Loader2, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ImageUploader from '@/components/ImageUploader';
import GradeResultView from './GradeResult';
import YearGradeResult from './YearGradeResult';
import getAPIBase from '@/utils/api';

export interface ScoringItem {
  年份: number;
  题号: number;
  英文原句: string;
  官方参考译文: string;
  '采分点1（0.5分）': string;
  '采分点2（0.5分）': string;
  '采分点3（1分）': string;
  '常见错误译法（扣分点）': string;
  考点类型: string;
}

export interface GradeResult {
  score: number;
  scoringDetails: Array<{
    point: string;
    matched: boolean;
    reason: string;
    partialMatch?: boolean;
    partialReason?: string;
  }>;
  wrongTranslationsFound?: string[];
  improvementSuggestions: string[];
  overallComment: string;
}

export default function Grade() {
  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [questionData, setQuestionData] = useState<ScoringItem | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [gradeMode, setGradeMode] = useState<'single' | 'year'>('single');

  useEffect(() => {
    async function loadYears() {
      const apiBase = await getAPIBase();
      fetch(`${apiBase}/api/years`)
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then(data => setYears(data))
        .catch(err => console.error('加载年份列表失败:', err));
    }
    loadYears();
  }, []);

  const handleYearSelect = async (year: number) => {
    setSelectedYear(year);
    setSelectedQuestion(null);
    setQuestionData(null);
  };

  const handleQuestionSelect = async (q: number) => {
    if (!selectedYear) return;
    
    setSelectedQuestion(q);
    setLoadingQuestion(true);
    
    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/scoring/${selectedYear}/${q}`);
      if (response.ok) {
        const data = await response.json();
        setQuestionData(data);
      }
    } catch (err) {
      console.error('加载题目失败:', err);
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleOCR = async () => {
    if (!imageData) return;
    
    setLoading(true);
    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageData.replace(/^data:image\/\w+;base64,/, ''),
          languageType: 'eng',
        }),
      });
      
      const data = await response.json();
      if (response.ok && data.text) {
        setOcrText(data.text);
      } else {
        alert(data.error || 'OCR识别失败');
      }
    } catch (err) {
      console.error('OCR失败:', err);
      alert('OCR识别失败');
    } finally {
      setLoading(false);
    }
  };

  const resetGrade = () => {
    setSelectedYear(null);
    setSelectedQuestion(null);
    setQuestionData(null);
    setImageData(null);
    setOcrText('');
  };

  // 整年批改模式
  if (gradeMode === 'year' && selectedYear) {
    return (
      <YearGradeResult
        year={selectedYear}
        onBack={() => {
          setSelectedYear(null);
          setGradeMode('single');
        }}
      />
    );
  }

  // 显示单题批改结果
  if (showResult && questionData && ocrText) {
    return (
      <GradeResultView
        item={questionData}
        ocrText={ocrText}
        onBack={() => setShowResult(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center mb-8 animate-fade-in-up">
          <h1 className="text-3xl md:text-4xl font-display font-bold mb-3">
            <span className="text-gradient">考研翻译智能批改</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto mb-4">
            选择年份和题目，上传手写译文，AI 智能评分
          </p>
          
          {/* 批改模式切换 */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setGradeMode('single')}
              className={`
                px-4 py-2 rounded-lg font-medium text-sm transition-all
                ${gradeMode === 'single'
                  ? 'bg-primary-500 text-white shadow-lg'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }
              `}
            >
              <FileText className="w-4 h-4 inline mr-1" />
              单题批改
            </button>
            <button
              onClick={() => setGradeMode('year')}
              className={`
                px-4 py-2 rounded-lg font-medium text-sm transition-all
                ${gradeMode === 'year'
                  ? 'bg-accent-500 text-white shadow-lg'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }
              `}
            >
              <BookOpen className="w-4 h-4 inline mr-1" />
              整年批改
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 relative">
          {/* 左侧：选择年份和题目 */}
          <div className="space-y-4 animate-fade-in-up relative z-30">
            {/* 年份选择 */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                选择年份
              </h3>
              
              <div className="flex flex-wrap gap-2">
                {years.map(year => (
                  <button
                    key={year}
                    onClick={() => handleYearSelect(year)}
                    className={`
                      px-4 py-2 rounded-xl font-medium transition-all duration-200 text-sm
                      ${selectedYear === year
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-primary-100 dark:hover:bg-primary-900/30 hover:text-primary-600 dark:hover:text-primary-400'
                      }
                    `}
                  >
                    {year}年
                  </button>
                ))}
              </div>
            </div>

            {/* 题目选择 */}
            {selectedYear && (
              <div className="glass rounded-2xl p-5 animate-fade-in">
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  选择题目 (每题2分)
                </h3>
                
                <div className="grid grid-cols-5 gap-2">
                  {[46, 47, 48, 49, 50].map(q => (
                    <button
                      key={q}
                      onClick={() => handleQuestionSelect(q)}
                      disabled={loadingQuestion}
                      className={`
                        py-3 rounded-xl font-medium transition-all duration-200
                        ${loadingQuestion && selectedQuestion === q
                          ? 'bg-slate-200 dark:bg-slate-600 animate-pulse'
                          : selectedQuestion === q
                          ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-primary-100 dark:hover:bg-primary-900/30 hover:text-primary-600 dark:hover:text-primary-400'
                        }
                      `}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                
                {loadingQuestion && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>加载题目...</span>
                  </div>
                )}
              </div>
            )}

            {/* 题目预览 */}
            {questionData && (
              <div className="glass rounded-2xl p-5 animate-fade-in">
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                  英文原句
                </h3>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed mb-4">
                  {questionData.英文原句}
                </p>
                
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                  参考译文
                </h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                  {questionData.官方参考译文}
                </p>
              </div>
            )}
          </div>

          {/* 右侧：上传图片 */}
          <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4">
                上传手写译文
              </h3>
              
              <div className="aspect-[4/3] mb-4">
                <ImageUploader
                  onImageSelected={setImageData}
                  currentImage={imageData}
                  onClear={() => {
                    setImageData(null);
                    setOcrText('');
                  }}
                />
              </div>

              <button
                onClick={handleOCR}
                disabled={!imageData || loading}
                className={`
                  w-full py-3 px-6 rounded-xl font-semibold text-white text-base
                  transition-all duration-300 flex items-center justify-center gap-2
                  ${!imageData || loading
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-primary-600 to-primary-500 hover:shadow-xl hover:shadow-primary-500/25'
                  }
                `}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>识别中...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-5 h-5" />
                    <span>识别手写文字</span>
                  </>
                )}
              </button>

              {ocrText && (
                <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl animate-fade-in">
                  <h4 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                    识别结果（可编辑）
                  </h4>
                  <textarea
                    value={ocrText}
                    onChange={(e) => setOcrText(e.target.value)}
                    className="w-full h-32 p-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-primary-400 dark:focus:ring-accent-400 transition-all"
                    placeholder="识别的文字将显示在这里，您可以直接编辑..."
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 开始批改按钮 */}
        {questionData && ocrText && (
          <div className="text-center animate-fade-in">
            <button
              onClick={() => setShowResult(true)}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-accent-500 to-accent-400 text-white font-bold text-lg shadow-lg shadow-accent-500/30 hover:shadow-xl hover:shadow-accent-500/40 transition-all duration-300 transform hover:scale-105 cursor-pointer"
            >
              开始 AI 智能批改
            </button>
          </div>
        )}

        {/* 功能说明 */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="glass rounded-xl p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-sm mb-1">
                智能评分
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                基于采分点 AI 精准评分
              </p>
            </div>
          </div>

          <div className="glass rounded-xl p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-sm mb-1">
                历年真题
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                2005-2025年英语一翻译真题
              </p>
            </div>
          </div>

          <div className="glass rounded-xl p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
              <Wand2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-sm mb-1">
                个性建议
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                针对错误提供改进建议
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
