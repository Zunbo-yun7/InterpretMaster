import { Trash2, Clock, Languages } from 'lucide-react';
import type { HistoryItem as HistoryItemType } from '@/types';
import { formatDate } from '@/utils/storage';

interface HistoryItemProps {
  item: HistoryItemType;
  onClick: () => void;
  onDelete: () => void;
}

export default function HistoryItem({ item, onClick, onDelete }: HistoryItemProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div
      onClick={onClick}
      className="group relative glass rounded-2xl p-4 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/5 hover:-translate-y-0.5 animate-fade-in-up"
    >
      <div className="flex gap-4">
        <div className="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700/50">
          <img
            src={item.imageData}
            alt="缩略图"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-3 leading-relaxed mb-2">
            {item.text || '无识别结果'}
          </p>
          
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDate(item.createdAt)}
            </span>
            <span className="flex items-center gap-1">
              <Languages className="w-3.5 h-3.5" />
              {item.language === 'chi_sim'
                ? '中文'
                : item.language === 'eng'
                ? '英文'
                : '中英混合'}
            </span>
            {item.confidence > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                {item.confidence.toFixed(0)}%
              </span>
            )}
          </div>
        </div>

        <button
          onClick={handleDelete}
          className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-100 dark:hover:bg-red-900/40"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
