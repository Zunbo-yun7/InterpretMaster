import { useState, useEffect } from 'react';
import { Copy, Download, Check, FileText, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '@/utils/storage';

interface ResultDisplayProps {
  text: string;
  confidence: number;
  isRecognizing: boolean;
  progress: number;
  status: string;
  onTextChange?: (text: string) => void;
}

export default function ResultDisplay({
  text,
  confidence,
  isRecognizing,
  progress,
  status,
  onTextChange,
}: ResultDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [editedText, setEditedText] = useState(text);

  useEffect(() => {
    setEditedText(text);
  }, [text]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setEditedText(newText);
    onTextChange?.(newText);
  };

  const handleCopy = async () => {
    const success = await copyToClipboard(editedText);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    downloadText(editedText, `手写识别结果_${new Date().toLocaleDateString('zh-CN')}.txt`);
  };

  const charCount = editedText.length;
  const lineCount = editedText ? editedText.split('\n').length : 0;

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-500 to-accent-400 flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <h3 className="font-semibold text-slate-700 dark:text-slate-200">
            识别结果
          </h3>
          {text && !isRecognizing && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 font-medium">
              置信度 {confidence.toFixed(1)}%
            </span>
          )}
        </div>

        {text && !isRecognizing && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors duration-200"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-500" />
                  <span className="text-green-600 dark:text-green-400">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>复制</span>
                </>
              )}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors duration-200"
            >
              <Download className="w-4 h-4" />
              <span>下载</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 relative">
        {isRecognizing ? (
          <div className="h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="relative w-16 h-16 mb-5">
              <div className="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-700"></div>
              <div
                className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary-500 dark:border-t-accent-400 animate-spin"
                style={{ animationDuration: '1s' }}
              ></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary-500 dark:text-accent-400 animate-pulse" />
              </div>
            </div>
            <p className="text-base font-medium text-slate-700 dark:text-slate-200 mb-1">
              {status}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              请稍候，正在识别文字...
            </p>
            <div className="w-64 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary-500 to-primary-400 dark:from-accent-500 dark:to-accent-400 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              {progress}%
            </p>
          </div>
        ) : text ? (
          <textarea
            value={editedText}
            onChange={handleTextChange}
            className="w-full h-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/50 dark:focus:ring-accent-400/50 focus:border-transparent scrollbar-thin leading-relaxed"
            placeholder="识别结果将显示在这里..."
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700 border-dashed">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-4">
              <FileText className="w-7 h-7 text-slate-400 dark:text-slate-500" />
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              上传图片后点击识别
            </p>
            <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
              支持中英文手写体识别
            </p>
          </div>
        )}
      </div>

      {text && !isRecognizing && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/50">
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>{charCount} 字符</span>
            <span>{lineCount} 行</span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            结果可直接编辑
          </p>
        </div>
      )}
    </div>
  );
}
