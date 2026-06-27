import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, CheckCircle, XCircle, Loader2, Lightbulb, AlertTriangle, Award, Upload, Image as ImageIcon, Wand2, FileText } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { ScoringItem } from '@/pages/Grade';
import getAPIBase from '@/utils/api';
import { addGradeRecord, generateId } from '@/utils/storage';

interface QuestionGradeResult {
  question: number;
  score: number;
  userTranslation: string;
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
  abilityMetrics?: {
    vocabulary: number;
    grammar: number;
    sentenceStructure: number;
    expression: number;
    logic: number;
  };
}

export default function YearGradeResult({
  year,
  onBack,
}: {
  year: number;
  onBack: () => void;
}) {
  const [questions, setQuestions] = useState<ScoringItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [fullImage, setFullImage] = useState<string | null>(null);
  const [fullOcrText, setFullOcrText] = useState<string>('');
  const [loadingOCR, setLoadingOCR] = useState(false);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [results, setResults] = useState<QuestionGradeResult[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 加载该年份所有题目
  useEffect(() => {
    async function loadQuestions() {
      const apiBase = await getAPIBase();
      fetch(`${apiBase}/api/scoring/${year}`)
        .then(res => res.json())
        .then((data: ScoringItem[]) => {
          setQuestions(data);
          setLoadingQuestions(false);
        })
        .catch(err => {
          console.error('加载题目失败:', err);
          setLoadingQuestions(false);
        });
    }
    loadQuestions();
  }, [year]);

  // 处理图片选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string;
        setFullImage(base64);
        setFullOcrText('');
        setResults([]);
        setGradeError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  // OCR识别
  const handleOCR = async () => {
    if (!fullImage) return;

    setLoadingOCR(true);
    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: fullImage.replace(/^data:image\/\w+;base64,/, ''),
        }),
      });

      const data = await response.json();
      if (response.ok && data.text) {
        setFullOcrText(data.text);
      } else {
        alert(data.error || 'OCR识别失败');
      }
    } catch (err) {
      console.error('OCR失败:', err);
      alert('OCR识别失败');
    } finally {
      setLoadingOCR(false);
    }
  };

  // 一键评分全部题目
  const handleGradeAll = async () => {
    if (!fullOcrText.trim() || questions.length === 0) return;

    setGrading(true);
    setGradeError(null);
    setResults([]);

    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/grade-year`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          fullTranslation: fullOcrText,
          items: questions,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || '评分失败');
      }

      setResults(data.results || []);
      setTotalScore(data.totalScore || 0);

      const newResults = data.results || [];
      newResults.forEach((r: QuestionGradeResult, index: number) => {
        const question = questions.find(q => q.题号 === r.question);
        if (question) {
          addGradeRecord({
            id: generateId(),
            year,
            question: r.question,
            userTranslation: r.userTranslation,
            score: r.score,
            maxScore: 2,
            originalText: question.英文原句,
            referenceText: question.官方参考译文,
            scoringDetails: r.scoringDetails,
            wrongTranslationsFound: r.wrongTranslationsFound || [],
            improvementSuggestions: r.improvementSuggestions || [],
            overallComment: r.overallComment || '',
            abilityMetrics: r.abilityMetrics || {
              vocabulary: 50,
              grammar: 50,
              sentenceStructure: 50,
              expression: 50,
              logic: 50,
            },
            createdAt: Date.now(),
          });
        }
      });
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : '评分失败');
    } finally {
      setGrading(false);
    }
  };

  const maxScore = questions.length * 2;
  const gradedCount = results.length;

  if (loadingQuestions) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-5xl">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-accent-400 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回</span>
        </button>

        {/* 标题和总分 */}
        <div className="glass rounded-2xl p-6 mb-6 text-center">
          <h1 className="text-2xl font-bold text-gradient mb-2">
            {year}年考研英语一翻译
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mb-4">
            共 {questions.length} 题，满分 {maxScore} 分
          </p>

          {results.length > 0 && (
            <div className="flex items-center justify-center gap-8">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">已批改</p>
                <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                  {gradedCount}/{questions.length}
                </p>
              </div>
              <div className="w-px h-12 bg-slate-200 dark:bg-slate-700" />
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">总分</p>
                <p className="text-2xl font-bold text-accent-600 dark:text-accent-400">
                  {totalScore.toFixed(1)}/{maxScore}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 整图上传区域 */}
        <div className="glass rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            上传全年译文图片
          </h2>

          <div
            onClick={() => !fullImage && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const base64 = ev.target?.result as string;
                  setFullImage(base64);
                  setFullOcrText('');
                  setResults([]);
                  setGradeError(null);
                };
                reader.readAsDataURL(file);
              }
            }}
            className={`
              border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300
              ${isDragging
                ? 'border-primary-500 bg-primary-500/5 cursor-pointer'
                : fullImage
                  ? 'border-slate-200 dark:border-slate-700'
                  : 'border-slate-200 dark:border-slate-700 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-900/20 cursor-pointer'
              }
            `}
          >
            {fullImage ? (
              <div className="space-y-4">
                <img
                  src={fullImage}
                  alt="全年译文"
                  className="max-h-64 mx-auto rounded-lg object-contain"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-sm text-primary-500 hover:text-primary-600"
                >
                  重新上传
                </button>
              </div>
            ) : (
              <div>
                <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-slate-500 mb-4">上传包含五道题目译文的图片</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium hover:shadow-lg transition-all inline-flex items-center gap-2"
                >
                  <Upload className="w-5 h-5" />
                  选择图片
                </button>
                <p className="text-xs text-slate-400 mt-3">或拖拽图片到此处</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {fullImage && !fullOcrText && (
            <button
              onClick={handleOCR}
              disabled={loadingOCR}
              className={`
                w-full mt-4 py-3 rounded-xl font-semibold text-white
                transition-all duration-300 flex items-center justify-center gap-2
                ${loadingOCR
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-primary-600 to-primary-500 hover:shadow-lg'
                }
              `}
            >
              {loadingOCR ? (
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
          )}

          {/* OCR结果编辑 */}
          {fullOcrText && (
            <div className="mt-4">
              <p className="text-xs text-slate-500 mb-2">识别结果（请检查并编辑，确认后直接点击评分）：</p>
              <textarea
                value={fullOcrText}
                onChange={(e) => {
                  setFullOcrText(e.target.value);
                  setResults([]);
                }}
                className="w-full h-48 p-4 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-primary-400"
                placeholder="识别的文字将显示在这里，您可以直接编辑..."
              />

              {/* 评分按钮 */}
              <button
                onClick={handleGradeAll}
                disabled={grading || !fullOcrText.trim()}
                className={`
                  w-full mt-4 py-3 rounded-xl font-semibold text-white text-lg
                  transition-all duration-300 flex items-center justify-center gap-2
                  ${grading || !fullOcrText.trim()
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-accent-500 to-accent-400 hover:shadow-xl hover:shadow-accent-500/40'
                  }
                `}
              >
                {grading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>AI 正在评分...</span>
                  </>
                ) : (
                  <>
                    <Award className="w-6 h-6" />
                    <span>开始 AI 智能评分</span>
                  </>
                )}
              </button>
            </div>
          )}

          {gradeError && (
            <p className="mt-4 text-sm text-red-500 text-center">{gradeError}</p>
          )}
          {gradeError && gradeError.includes('格式错误') && (
            <p className="mt-2 text-xs text-amber-500 text-center">提示：如果显示格式错误，可以尝试重新评分</p>
          )}
        </div>

        {/* 评分结果 */}
        {results.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Award className="w-5 h-5 text-accent-500" />
              评分结果
            </h2>

            <div className="space-y-4">
              {results.map((result) => {
                const question = questions.find(q => q.题号 === result.question);
                return (
                  <ResultCard
                    key={result.question}
                    result={result}
                    question={question}
                  />
                );
              })}
            </div>

            {/* 总分汇总 */}
            <div className="glass rounded-2xl p-6 text-center border-2 border-accent-200 dark:border-accent-800">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">总分</p>
              <p className="text-4xl font-bold text-accent-600 dark:text-accent-400">
                {totalScore.toFixed(1)}
                <span className="text-xl text-slate-400">/{maxScore}</span>
              </p>
            </div>

            {/* 题目原文汇总 */}
            <div className="glass rounded-2xl p-6">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-primary-500" />
                题目原文与参考译文
              </h3>
              <div className="space-y-5">
                {questions.map((q) => (
                  <div key={q.题号} className="border-l-4 border-primary-300 dark:border-primary-700 pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-sm font-bold">
                        {q.题号}
                      </span>
                      <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        （2分）
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">英文原句</p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{q.英文原句}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">参考译文</p>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{q.官方参考译文}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function ResultCard({ result, question }: {
  result: QuestionGradeResult;
  question?: ScoringItem;
}) {
  const scoreColor = result.score >= 1.5
    ? 'text-green-600'
    : result.score >= 1
      ? 'text-amber-600'
      : 'text-red-600';

  const bgColor = result.score >= 1.5
    ? 'bg-green-50 dark:bg-green-900/20'
    : result.score >= 1
      ? 'bg-amber-50 dark:bg-amber-900/20'
      : 'bg-red-50 dark:bg-red-900/20';

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* 头部 */}
      <div className="p-4 flex items-center justify-between bg-slate-50 dark:bg-slate-800/30">
        <div className="flex items-center gap-3">
          <div className={`
            w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white
            ${result.score >= 1.5 ? 'bg-green-500' : result.score >= 1 ? 'bg-amber-500' : 'bg-red-500'}
          `}>
            {result.question}
          </div>
          <div className="text-left">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              第 {result.question} 题
            </p>
            {question && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md">
                {question.英文原句}
              </p>
            )}
          </div>
        </div>

        <span className={`text-2xl font-bold ${scoreColor}`}>
          {result.score?.toFixed(1) || 0}/2
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* 用户译文 */}
        {result.userTranslation && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 mb-1">您的译文</p>
            <p className="text-sm text-slate-700 dark:text-slate-200">{result.userTranslation}</p>
          </div>
        )}

        {/* 得分 */}
        <div className={`text-center py-3 rounded-xl ${bgColor}`}>
          <span className={`text-4xl font-bold ${scoreColor}`}>
            {result.score?.toFixed(1) || 0}
          </span>
          <span className="text-slate-400">/2</span>
        </div>

        {/* 采分点 */}
        <div>
          <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">
            采分点命中情况
          </h4>
          <div className="space-y-2">
            {result.scoringDetails?.map((detail, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg text-sm ${
                  detail.matched
                    ? 'bg-green-50 dark:bg-green-900/20'
                    : detail.partialMatch
                      ? 'bg-amber-50 dark:bg-amber-900/20'
                      : 'bg-red-50 dark:bg-red-900/20'
                }`}
              >
                <div className="flex items-start gap-2">
                  {detail.matched ? (
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : detail.partialMatch ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="text-slate-700 dark:text-slate-200">{detail.point}</p>
                    <p className="text-xs text-slate-500 mt-1">{detail.reason}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 改进建议 */}
        {result.improvementSuggestions?.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              改进建议
            </h4>
            <ul className="space-y-1">
              {result.improvementSuggestions.map((s, idx) => (
                <li key={idx} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <span className="text-primary-500">{idx + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 总体评价 */}
        {result.overallComment && (
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
            <p className="text-xs text-blue-600 dark:text-blue-400 mb-1">总体评价</p>
            <p className="text-sm text-slate-700 dark:text-slate-200">{result.overallComment}</p>
          </div>
        )}

        {/* 参考答案 */}
        {question && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
            <h4 className="text-sm font-semibold text-primary-600 dark:text-primary-400 mb-2">
              参考答案
            </h4>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-slate-500">参考译文</p>
                <p className="text-slate-700 dark:text-slate-200">{question.官方参考译文}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
