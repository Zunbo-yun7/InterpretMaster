import { useState, useCallback } from 'react';
import type { OCRResult } from '@/types';
import getAPIBase from '@/utils/api';

function extractBase64(imageData: string): string {
  return imageData.replace(/^data:image\/\w+;base64,/, '');
}

function mapLanguage(lang: string): string {
  switch (lang) {
    case 'chi_sim':
      return 'zh';
    case 'eng':
      return 'en';
    case 'chi_sim+eng':
      return 'auto';
    default:
      return 'zh';
  }
}

interface UseOCRProps {
  onProgress?: (progress: number, status: string) => void;
}

interface UseOCRReturn {
  recognize: (imageData: string, language: string) => Promise<OCRResult>;
  isRecognizing: boolean;
  progress: number;
  status: string;
  error: string | null;
}

export function useOCR({ onProgress }: UseOCRProps = {}): UseOCRReturn {
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognize = useCallback(
    async (imageData: string, language: string): Promise<OCRResult> => {
      setIsRecognizing(true);
      setProgress(0);
      setError(null);
      setStatus('准备请求...');

      try {
        const base64Image = extractBase64(imageData);
        const langType = mapLanguage(language);

        setProgress(30);
        setStatus('发送识别请求...');
        onProgress?.(30, '发送识别请求...');

        const apiBase = await getAPIBase();
        const response = await fetch(`${apiBase}/api/ocr`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imageBase64: base64Image,
            languageType: langType,
          }),
        });

        setProgress(70);
        setStatus('解析结果...');
        onProgress?.(70, '解析结果...');

        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await response.text();
          console.error('OCR API 返回非 JSON:', text.substring(0, 200));
          throw new Error(`服务器返回错误 (HTTP ${response.status})，请检查后端服务`);
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        setProgress(100);
        setStatus('识别完成');
        onProgress?.(100, '识别完成');

        return {
          text: data.text || '',
          confidence: data.confidence || 0,
        };
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '识别失败';
        setError(errorMessage);
        throw err;
      } finally {
        setIsRecognizing(false);
      }
    },
    [onProgress]
  );

  return {
    recognize,
    isRecognizing,
    progress,
    status,
    error,
  };
}
