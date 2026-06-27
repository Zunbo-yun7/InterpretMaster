import { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, X, FileText } from 'lucide-react';

interface ImageUploaderProps {
  onImageSelected: (imageData: string) => void;
  currentImage: string | null;
  onClear: () => void;
}

export default function ImageUploader({
  onImageSelected,
  currentImage,
  onClear,
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        onImageSelected(result);
      };
      reader.readAsDataURL(file);
    },
    [onImageSelected]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleFile(file);
            break;
          }
        }
      }
    },
    [handleFile]
  );

  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  if (currentImage) {
    return (
      <div className="relative w-full h-full group">
        <img
          src={currentImage}
          alt="预览"
          className="w-full h-full object-contain rounded-xl"
        />
        <button
          onClick={onClear}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-black/80"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={handleClick}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`
        w-full h-full flex flex-col items-center justify-center
        border-2 border-dashed rounded-2xl cursor-pointer
        transition-all duration-300
        ${
          isDragging
            ? 'border-primary-500 bg-primary-500/5 scale-[1.01]'
            : 'border-slate-300 dark:border-slate-600 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-900/20'
        }
      `}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
      />
      
      <div
        className={`
        w-20 h-20 rounded-2xl flex items-center justify-center mb-5
        transition-all duration-300
        ${
          isDragging
            ? 'bg-primary-100 dark:bg-primary-900/50 scale-110'
            : 'bg-slate-100 dark:bg-slate-700/50'
        }
      `}
      >
        <Upload
          className={`w-9 h-9 transition-colors duration-300 ${
            isDragging
              ? 'text-primary-600 dark:text-primary-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        />
      </div>

      <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
        上传手写图片
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-xs">
        拖拽图片到此处，或点击选择文件
        <br />
        也可以直接粘贴图片 (Ctrl+V)
      </p>

      <div className="flex items-center gap-4 mt-6">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>JPG, PNG, GIF</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
          <FileText className="w-3.5 h-3.5" />
          <span>支持中英文</span>
        </div>
      </div>
    </div>
  );
}
