import { PenTool, Moon, Sun, History, GraduationCap, BarChart3 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-50 glass-strong border-b border-slate-200/50 dark:border-slate-700/30">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-primary-500 flex items-center justify-center shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/40 transition-all duration-300 group-hover:scale-105">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-gradient">
              英语一翻译评分大师
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-0.5">
              AI 智能批改
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {location.pathname !== '/' && (
            <Link
              to="/"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-accent-500 to-accent-400 text-white font-medium hover:shadow-lg hover:shadow-accent-500/25 transition-all duration-200"
            >
              <GraduationCap className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">翻译批改</span>
            </Link>
          )}
          
          {location.pathname !== '/history' && (
            <Link
              to="/history"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-all duration-200"
            >
              <History className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">历史记录</span>
            </Link>
          )}
          
          {location.pathname !== '/study-report' && (
            <Link
              to="/study-report"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-all duration-200"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">学习报告</span>
            </Link>
          )}
          
          <button
            onClick={toggleTheme}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-all duration-200 hover:scale-105"
            aria-label="切换主题"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
