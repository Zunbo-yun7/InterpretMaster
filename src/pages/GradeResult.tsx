import { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, FileText, CheckCircle, XCircle, Loader2, Lightbulb, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ImageUploader from '@/components/ImageUploader';
import type { ScoringItem, GradeResult } from '@/pages/Grade';
import getAPIBase from '@/utils/api';
import { addGradeRecord, generateId } from '@/utils/storage';

export default function GradeResultView({
  item,
  ocrText,
  onBack,
}: {
  item: ScoringItem;
  ocrText: string;
  onBack: () => void;
}) {
  const navigate = useNavigate();
  const [result, setResult] = useState<GradeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scoringPoints = [
    item['采分点1（0.5分）'],
    item['采分点2（0.5分）'],
    item['采分点3（1分）'],
  ].filter(Boolean);

  useEffect(() => {
    handleGrade();
  }, []);

  const handleGrade = async () => {
    if (!ocrText.trim()) {
      setError('请先识别图片中的译文');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userTranslation: ocrText,
          scoringPoint: scoringPoints,
          originalText: item.英文原句,
          referenceText: item.官方参考译文,
          wrongTranslations: item['常见错误译法（扣分点）'],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || '评分失败');
      }

      setResult(data);

      addGradeRecord({
        id: generateId(),
        year: item.年份,
        question: item.题号,
        userTranslation: ocrText,
        score: data.score,
        maxScore: 2,
        originalText: item.英文原句,
        referenceText: item.官方参考译文,
        scoringDetails: data.scoringDetails,
        wrongTranslationsFound: data.wrongTranslationsFound || [],
        improvementSuggestions: data.improvementSuggestions || [],
        overallComment: data.overallComment || '',
        abilityMetrics: data.abilityMetrics || {
          vocabulary: 50,
          grammar: 50,
          sentenceStructure: 50,
          expression: 50,
          logic: 50,
        },
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '评分失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-6xl">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-accent-400 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左侧：题目信息 */}
          <div className="space-y-6">
            {/* 题目信息 */}
            <div className="glass rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-primary-500 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-800 dark:text-slate-100">
                    {item.年份}年 第{item.题号}题
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    满分 2 分
                  </p>
                </div>
              </div>
            </div>

            {/* 英文原句 */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                英文原句
              </h3>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {item.英文原句}
              </p>
            </div>

            {/* 参考译文 */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                参考译文
              </h3>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {item.官方参考译文}
              </p>
            </div>

            {/* OCR 识别结果 */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                识别的手写译文
              </h3>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                {ocrText || '暂无'}
              </p>
            </div>
          </div>

          {/* 右侧：评分结果 */}
          <div className="space-y-6">
            {/* 评分中状态 */}
            {loading && (
              <div className="glass rounded-2xl p-8 text-center">
                <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary-500 mb-4" />
                <p className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  AI 正在评分...
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  正在分析您的译文，请稍候
                </p>
              </div>
            )}

            {/* 重新评分按钮 */}
            {result && !loading && (
              <button
                onClick={handleGrade}
                disabled={loading || !ocrText.trim()}
                className={`
                  w-full py-4 px-6 rounded-xl font-semibold text-white text-base
                  transition-all duration-300 flex items-center justify-center gap-2
                  ${loading || !ocrText.trim()
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-primary-600 to-primary-500 hover:shadow-xl hover:shadow-primary-500/25'
                  }
                `}
              >
                <Loader2 className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                <span>重新评分</span>
              </button>
            )}

            {error && (
              <div className="glass rounded-2xl p-4 border border-red-200 dark:border-red-800">
                <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                {error.includes('格式错误') && (
                  <p className="text-amber-600 dark:text-amber-400 text-xs mt-2">提示：如果显示格式错误，可以尝试重新评分</p>
                )}
              </div>
            )}

            {/* 评分结果 */}
            {result && (
              <div className="space-y-4 animate-fade-in">
                {/* 得分展示 */}
                <div className="glass rounded-2xl p-6 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                    得分
                  </p>
                  <p className="text-5xl font-bold text-gradient">
                    {result.score?.toFixed(1) || 0}
                    <span className="text-2xl text-slate-400">/2</span>
                  </p>
                </div>

                {/* 采分点命中情况 */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4">
                    采分点命中情况
                  </h3>
                  <div className="space-y-3">
                    {result.scoringDetails?.map((detail, idx) => (
                      <div
                        key={idx}
                        className={`
                          p-3 rounded-lg border
                          ${detail.matched
                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                            : detail.partialMatch
                            ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                          }
                        `}
                      >
                        <div className="flex items-start gap-2">
                          {detail.matched ? (
                            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                          ) : detail.partialMatch ? (
                            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                              {detail.point}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {detail.reason}
                            </p>
                            {detail.partialMatch && detail.partialReason && (
                              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                部分说明: {detail.partialReason}
                              </p>
                            )}
                          </div>
                          <span className={`
                            text-xs font-medium px-2 py-0.5 rounded
                            ${detail.matched
                              ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300'
                              : detail.partialMatch
                              ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                              : 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
                            }
                          `}>
                            {detail.partialMatch ? '部分' : detail.matched ? '命中' : '未命中'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 错误译法 */}
                {result.wrongTranslationsFound && result.wrongTranslationsFound.length > 0 && (
                  <div className="glass rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                      发现的错误译法
                    </h3>
                    <ul className="space-y-2">
                      {result.wrongTranslationsFound.map((wrong, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
                          <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>{wrong}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 改进建议 */}
                {result.improvementSuggestions?.length > 0 && (
                  <div className="glass rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      改进建议
                    </h3>
                    <ul className="space-y-2">
                      {result.improvementSuggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                          <span className="text-primary-500 dark:text-accent-400 font-medium">{idx + 1}.</span>
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 总体评价 */}
                {result.overallComment && (
                  <div className="glass rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
                      总体评价
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {result.overallComment}
                    </p>
                  </div>
                )}

                {/* 参考答案 */}
                {result && (
                  <div className="glass rounded-2xl p-5 border-2 border-primary-200 dark:border-primary-800">
                    <h3 className="text-sm font-semibold text-primary-600 dark:text-primary-400 mb-3 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      参考答案
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">英文原句</p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {item.英文原句}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">官方参考译文</p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {item.官方参考译文}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">采分点</p>
                        <ul className="space-y-1">
                          <li className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="inline-block w-16 text-slate-400">采分点1 (0.5分):</span>
                            {item['采分点1（0.5分）']}
                          </li>
                          <li className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="inline-block w-16 text-slate-400">采分点2 (0.5分):</span>
                            {item['采分点2（0.5分）']}
                          </li>
                          <li className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="inline-block w-16 text-slate-400">采分点3 (1分):</span>
                            {item['采分点3（1分）']}
                          </li>
                        </ul>
                      </div>
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">考点类型</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{item.考点类型}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
