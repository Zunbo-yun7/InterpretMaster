import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, Target, Zap, Award, RefreshCw, Loader2, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  getGradeRecords,
  getTotalQuestions,
  getTotalYears,
  getAverageScore,
  getScoreTrend,
  getAbilityData,
  getYearScoreStats,
  predictScore,
  getStudyReport,
  saveStudyReport,
  deleteGradeRecord,
  clearGradeRecords,
  generateId,
} from '@/utils/storage';
import getAPIBase from '@/utils/api';
import type { GradeRecord, StudyReport } from '@/types';

export default function StudyReportPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<GradeRecord[]>([]);
  const [studyReport, setStudyReport] = useState<StudyReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    setRecords(getGradeRecords());
    const savedReport = getStudyReport();
    if (savedReport) {
      setStudyReport(savedReport);
    }
  }, []);

  const totalQuestions = getTotalQuestions();
  const totalYears = getTotalYears();
  const averageScore = getAverageScore();
  const trendData = getScoreTrend();
  const abilityData = getAbilityData();
  const yearStats = getYearScoreStats();
  const prediction = predictScore();
  const canGenerateReport = totalYears >= 2; // 2个年份后开启AI报告

  const handleGenerateReport = async () => {
    if (!canGenerateReport || isGenerating) return;

    setIsGenerating(true);

    try {
      const apiBase = await getAPIBase();
      const response = await fetch(`${apiBase}/api/study-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records,
          totalQuestions,
          totalYears,
          averageScore,
          trendData,
          abilityData,
          yearStats,
          prediction,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        const newReport: StudyReport = {
          id: generateId(),
          generatedAt: Date.now(),
          totalQuestions,
          totalYears,
          averageScore,
          strengths: data.strengths || [],
          weaknesses: data.weaknesses || [],
          suggestions: data.suggestions || [],
          radarData: data.radarData || abilityData,
          trendData: data.trendData || trendData,
          prediction: data.prediction || prediction,
        };
        setStudyReport(newReport);
        saveStudyReport(newReport);
      } else {
        throw new Error(data.error || '生成报告失败');
      }
    } catch (err) {
      console.error('生成报告失败:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteRecord = (id: string) => {
    const updated = deleteGradeRecord(id);
    setRecords(updated);
    setStudyReport(null);
  };

  const handleClearAll = () => {
    clearGradeRecords();
    setRecords([]);
    setStudyReport(null);
    setShowClearConfirm(false);
  };

  const scoreColor = (score: number) => {
    if (score >= 8) return '#10b981'; // 8-10分 绿色
    if (score >= 6) return '#f59e0b'; // 6-8分 橙色
    return '#ef4444'; // 6分以下 红色
  };

  const renderStatCard = (icon: React.ReactNode, label: string, value: string | number, color: string) => (
    <div className="glass rounded-2xl p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="w-10 h-10 rounded-xl glass flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700/50 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-slate-100">
                学习报告
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                分析你的翻译学习情况
              </p>
            </div>
          </div>

          {records.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="text-sm font-medium">清空记录</span>
            </button>
          )}
        </div>

        {records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-5">
              <Target className="w-10 h-10 text-slate-400 dark:text-slate-500" />
            </div>
            <p className="text-lg font-medium text-slate-600 dark:text-slate-300 mb-1">
              暂无答题记录
            </p>
            <p className="text-sm text-slate-400 dark:text-slate-500 mb-6">
              完成翻译评分后，记录将自动保存在这里
            </p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium hover:shadow-lg hover:shadow-primary-500/25 transition-all"
            >
              开始学习
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {renderStatCard(
                <Target className="w-6 h-6 text-white" />,
                '已做题目',
                totalQuestions,
                'bg-gradient-to-br from-primary-600 to-primary-500'
              )}
              {renderStatCard(
                <TrendingUp className="w-6 h-6 text-white" />,
                '覆盖年份',
                `${totalYears}年`,
                'bg-gradient-to-br from-accent-500 to-accent-400'
              )}
              {renderStatCard(
                <Award className="w-6 h-6 text-white" />,
                '平均得分',
                `${(averageScore * 5).toFixed(1)} / 10`,
                'bg-gradient-to-br from-emerald-500 to-emerald-400'
              )}
              {renderStatCard(
                <Zap className="w-6 h-6 text-white" />,
                '预测分数',
                `${prediction.predictedScore.toFixed(1)} / 10`,
                'bg-gradient-to-br from-violet-500 to-violet-400'
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-accent-500" />
                  能力雷达图
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={abilityData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar
                      name="能力值"
                      dataKey="score"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary-500" />
                  得分趋势
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      angle={-45}
                      textAnchor="end"
                    />
                    <YAxis domain={[0, 2]} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                      }}
                      formatter={(value) => [`${(value as number).toFixed(2)} 分`, '平均分']}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass rounded-2xl p-6 mb-6">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-500" />
                历年答题情况
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={yearStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="year"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    tickFormatter={(year) => `${year}年`}
                  />
                  <YAxis domain={[0, 2]} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                    formatter={(value) => [`${(value as number).toFixed(2)} 分`, '平均分']}
                  />
                  <Bar dataKey="avgScore" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {canGenerateReport && (
              <div className="glass rounded-2xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-violet-500" />
                    AI 学习分析报告
                  </h3>
                  <button
                    onClick={handleGenerateReport}
                    disabled={isGenerating}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white font-medium hover:shadow-lg hover:shadow-violet-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>生成中...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>生成报告</span>
                      </>
                    )}
                  </button>
                </div>

                {studyReport ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/30 rounded-xl p-4">
                        <h4 className="font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                          优势领域
                        </h4>
                        <ul className="space-y-2">
                          {studyReport.strengths.map((item, index) => (
                            <li key={index} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/30 dark:to-amber-800/30 rounded-xl p-4">
                        <h4 className="font-semibold text-amber-700 dark:text-amber-400 mb-2">
                          待提升领域
                        </h4>
                        <ul className="space-y-2">
                          {studyReport.weaknesses.map((item, index) => (
                            <li key={index} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4">
                      <h4 className="font-semibold text-blue-700 dark:text-blue-400 mb-2">
                        改进建议
                      </h4>
                      <ul className="space-y-2">
                        {studyReport.suggestions.map((item, index) => (
                          <li key={index} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                            <Sparkles className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                      <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">
                        分数预测（10分制）
                      </h4>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ backgroundColor: scoreColor(prediction.predictedScore) + '20' }}>
                            <span className="text-2xl font-bold" style={{ color: scoreColor(prediction.predictedScore) }}>
                              {prediction.predictedScore.toFixed(1)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">预测翻译模块分数</p>
                            <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">满分 10 分</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                            <span className="text-xl font-bold text-violet-600 dark:text-violet-400">
                              {(prediction.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">预测置信度</p>
                            <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">{prediction.confidenceLevel}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8">
                    <div className="w-16 h-16 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center mb-4">
                      <Sparkles className="w-8 h-8 text-violet-500" />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mb-2">
                      已完成 {totalYears} 个年份的题目
                    </p>
                    <p className="text-sm text-slate-400 dark:text-slate-500">
                      点击上方按钮生成 AI 学习分析报告，了解你的优势和提升方向
                    </p>
                  </div>
                )}
              </div>
            )}

            {!canGenerateReport && (
              <div className="glass rounded-2xl p-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <Target className="w-6 h-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      学习报告功能即将开启
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      当前已完成 {totalYears} 个年份的题目，完成 2 个年份后将解锁 AI 学习分析报告功能
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="glass rounded-2xl p-6">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-4">答题记录</h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {records.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-slate-700 dark:text-slate-200">
                        {record.year}年 第{record.question}题
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-md">
                        {record.userTranslation}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className="px-3 py-1 rounded-lg text-sm font-medium"
                        style={{
                          backgroundColor: scoreColor(record.score) + '20',
                          color: scoreColor(record.score),
                        }}
                      >
                        {record.score} / {record.maxScore}
                      </span>
                      <button
                        onClick={() => handleDeleteRecord(record.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="glass-strong rounded-2xl p-6 max-w-sm mx-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">
              确认清空？
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              此操作将删除所有答题记录和学习报告，且无法恢复。
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleClearAll}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors"
              >
                确认清空
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
