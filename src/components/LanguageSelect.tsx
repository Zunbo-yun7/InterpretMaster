import { LANGUAGE_OPTIONS } from '@/types';

interface LanguageSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export default function LanguageSelect({
  value,
  onChange,
  disabled = false,
}: LanguageSelectProps) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
        识别语言：
      </label>
      <div className="flex bg-slate-100 dark:bg-slate-700/50 rounded-xl p-1">
        {LANGUAGE_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            disabled={disabled}
            className={`
              px-4 py-2 text-sm font-medium rounded-lg
              transition-all duration-200
              ${
                value === option.value
                  ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-accent-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
