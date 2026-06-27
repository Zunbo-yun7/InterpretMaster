import { Wand2, Loader2 } from 'lucide-react';

interface RecognizeButtonProps {
  onClick: () => void;
  disabled: boolean;
  isRecognizing: boolean;
}

export default function RecognizeButton({
  onClick,
  disabled,
  isRecognizing,
}: RecognizeButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || isRecognizing}
      className={`
        relative w-full py-4 px-6 rounded-xl font-semibold text-white text-base
        transition-all duration-300 transform
        ${
          disabled || isRecognizing
            ? 'opacity-60 cursor-not-allowed'
            : 'hover:scale-[1.02] hover:shadow-xl hover:shadow-primary-500/25 active:scale-[0.98]'
        }
        bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600
        dark:from-accent-500 dark:via-accent-400 dark:to-accent-500
        bg-[length:200%_100%] hover:bg-[length:100%_100%]
        shadow-lg shadow-primary-500/20 dark:shadow-accent-500/20
        overflow-hidden
      `}
    >
      <div className="flex items-center justify-center gap-2">
        {isRecognizing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>识别中...</span>
          </>
        ) : (
          <>
            <Wand2 className="w-5 h-5" />
            <span>开始识别</span>
          </>
        )}
      </div>
      
      {!disabled && !isRecognizing && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full hover:translate-x-full transition-transform duration-700" />
      )}
    </button>
  );
}
