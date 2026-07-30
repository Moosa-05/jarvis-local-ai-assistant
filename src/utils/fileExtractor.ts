import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { AttachedFile, FileType } from '../types';

// Set pdfjs worker source locally or via cdn fallback if needed
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '3.11.174'}/pdf.worker.min.js`;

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

  try {
    if (type === 'image') {
      const dataUrl = await readAsDataURL(file);
      // Remove header prefix like 'data:image/png;base64,'
      base64Data = dataUrl.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
      contentPreview = `[Image: ${file.name} (${size})]`;
    } else if (type === 'pdf') {
      contentPreview = await extractTextFromPdf(file);
    } else if (type === 'doc') {
      contentPreview = await extractTextFromDocx(file);
    } else {
      // Code, plain text, markdown, json, csv
      contentPreview = await readAsText(file);
    }
  } catch (err: any) {
    contentPreview = `[Error reading file ${file.name}: ${err.message || String(err)}]`;
  }

  return {
    id,
    name: file.name,
    size,
    type,
    contentPreview,
    base64Data,
    mimeType: file.type || 'application/octet-stream',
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
  return result.value.trim() || `[No readable text found in ${file.name}]`;
};

const extractTextFromPdf = async (file: File): Promise<string> => {
  const arrayBuffer = await readAsArrayBuffer(file);
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += `--- Page ${i} ---\n${pageText}\n\n`;
  }

  return fullText.trim() || `[No readable text found in PDF ${file.name}]`;
};
