import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import { AttachedFile, FileType } from '../types';

// Set pdfjs worker source locally from Vite bundled asset
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export const getFileType = (fileName: string): FileType => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (['pdf'].includes(ext)) {
    return 'pdf';
  }
  if (['doc', 'docx'].includes(ext)) {
    return 'doc';
  }
  if (
    [
      'py',
      'js',
      'ts',
      'tsx',
      'jsx',
      'cpp',
      'c',
      'h',
      'hpp',
      'cs',
      'java',
      'kt',
      'rs',
      'go',
      'html',
      'css',
      'scss',
      'json',
      'xml',
      'yaml',
      'yml',
      'sql',
      'sh',
      'bash',
      'toml',
      'rb',
      'php',
    ].includes(ext)
  ) {
    return 'code';
  }
  return 'text';
};

export const isVisionModel = (modelName: string, family?: string): boolean => {
  const name = (modelName || '').toLowerCase();
  const fam = (family || '').toLowerCase();
  const keywords = [
    'vl',
    'vision',
    'llava',
    'bakllava',
    'moondream',
    'qwen2.5-vl',
    'qwen2.5vl',
    'qwen2-vl',
    'llama3.2-vision',
    'llama-vision',
    'minicpm-v',
    'mllama',
    'multimodal',
    'cogvlm',
    'yi-vl',
    'smolvlm',
    'pixtral',
  ];
  return keywords.some((k) => name.includes(k) || fam.includes(k));
};

export const extractFile = async (file: File, id: string): Promise<AttachedFile> => {
  const type = getFileType(file.name);
  const size = `${(file.size / 1024).toFixed(1)} KB`;

  let contentPreview = '';
  let base64Data: string | undefined = undefined;
  let isScanned = false;
  let pageImages: string[] | undefined = undefined;

  try {
    if (type === 'image') {
      const dataUrl = await readAsDataURL(file);
      base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      contentPreview = `[Image Attached: ${file.name} (${size})]`;
    } else if (type === 'pdf') {
      const pdfResult = await extractTextFromPdf(file);
      contentPreview = pdfResult.text;
      isScanned = pdfResult.isScanned;
      if (pdfResult.pageImages.length > 0) {
        pageImages = pdfResult.pageImages;
      }
    } else if (type === 'doc') {
      contentPreview = await extractTextFromDocx(file);
    } else {
      // Code, plain text, markdown, json, csv
      contentPreview = await readAsText(file);
    }
  } catch (err: any) {
    console.error(`[Jarvis FileExtractor Error] Failed to extract ${file.name}:`, err);
    contentPreview = `[Error reading file ${file.name}: ${err.message || String(err)}]`;
  }

  console.log(
    `[Jarvis FileExtractor Pipeline] File: ${file.name} | Type: ${type} | Extracted Characters: ${contentPreview.length} | IsScanned: ${isScanned}`
  );

  return {
    id,
    name: file.name,
    size,
    type,
    contentPreview,
    base64Data,
    mimeType: file.type || 'application/octet-stream',
    isScanned,
    pageImages,
  };
};

const readAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, 'UTF-8');
  });
};

const readAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
};

const readAsArrayBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
};

const extractTextFromDocx = async (file: File): Promise<string> => {
  const arrayBuffer = await readAsArrayBuffer(file);
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value.trim();
  console.log(`[Jarvis DOCX Extractor] Successfully parsed DOCX (${text.length} chars)`);
  return text || `[No readable text found in ${file.name}]`;
};

const extractTextFromPdf = async (
  file: File
): Promise<{ text: string; isScanned: boolean; pageImages: string[] }> => {
  const arrayBuffer = await readAsArrayBuffer(file);
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  let fullText = '';
  let totalExtractedLength = 0;
  const pageImages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ')
      .trim();

    totalExtractedLength += pageText.length;

    // If page has very little or no extractable text (Scanned PDF page), render to image for vision OCR
    if (pageText.length < 15) {
      try {
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
          await page.render({ canvasContext: context, viewport, canvas: canvas as any }).promise;
          const imgDataUrl = canvas.toDataURL('image/png');
          const base64Str = imgDataUrl.includes(',')
            ? imgDataUrl.split(',')[1]
            : imgDataUrl;
          pageImages.push(base64Str);
        }
      } catch (renderErr) {
        console.warn(`[Jarvis PDF Render Warning] Failed to render page ${i}:`, renderErr);
      }
      fullText += `--- Page ${i} (Scanned Image Page) ---\n[Scanned Page ${i} rendered for Vision OCR]\n\n`;
    } else {
      fullText += `--- Page ${i} ---\n${pageText}\n\n`;
    }
  }

  const isScanned = pageImages.length > 0 || totalExtractedLength < 30;
  console.log(
    `[Jarvis PDF Extractor] Parsed ${pdf.numPages} pages (${totalExtractedLength} chars text, ${pageImages.length} scanned images)`
  );

  return {
    text: fullText.trim() || `[No text extracted from PDF ${file.name}]`,
    isScanned,
    pageImages,
  };
};
