import { AttachedFile, OllamaModel } from '../types';

export interface ModelRoutingResult {
  targetModelId: string;
  displayBadge: string;
  routeReason: 'vision' | 'coder' | 'general';
}

const CODE_EXTENSIONS = new Set([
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
  'go',
  'rs',
  'php',
  'html',
  'css',
  'scss',
  'sql',
  'json',
  'xml',
  'yaml',
  'yml',
  'toml',
  'dart',
  'flutter',
  'sh',
  'bash',
  'rb',
  'swift',
]);

const CODE_KEYWORDS = [
  'write code',
  'debug',
  'explain code',
  'optimize',
  'review code',
  'refactor',
  'find bug',
  'fix bug',
  'function',
  'class ',
  'import ',
  'export ',
  'return ',
  'async ',
  'await ',
  'const ',
  'let ',
  'var ',
  'def ',
  'pub fn',
  'fn ',
  'struct ',
  '#include',
  'SELECT ',
  'UPDATE ',
  'DELETE FROM',
  'CREATE TABLE',
  'react',
  'tauri',
  'typescript',
  'javascript',
  'python',
  'rust',
  'golang',
  'c++',
  'html',
  'css',
  'algorithm',
  'component',
  'api endpoint',
];

const VISION_KEYWORDS = [
  'ocr',
  'screenshot',
  'image',
  'picture',
  'photo',
  'diagram',
  'read text from image',
  'what is in this image',
  'visual analysis',
  'look at this image',
  'read visible text',
  'error shown',
];

export const formatModelBadge = (modelId: string): string => {
  const lower = modelId.toLowerCase();
  if (lower.includes('coder') || lower.includes('2.5-coder')) {
    return 'Qwen2.5 Coder 14B';
  }
  if (lower.includes('vl') || lower.includes('vision') || lower.includes('llava')) {
    return 'Qwen2.5 VL 7B';
  }
  if (lower.includes('qwen3')) {
    return 'Qwen3 14B';
  }
  // Generic formatting fallback
  return modelId.split(':')[0].toUpperCase();
};

export const routeModel = (
  prompt: string,
  attachedFiles: AttachedFile[] = [],
  availableModels: OllamaModel[] = [],
  fallbackSelectedModel: string = ''
): ModelRoutingResult => {
  const promptLower = prompt.toLowerCase();

  // 1. Check for Vision requirements (Image, Scanned PDF with page images, or visual prompt)
  const hasImage = attachedFiles.some(
    (f) =>
      f.type === 'image' ||
      !!f.base64Data ||
      f.isScanned ||
      (f.pageImages && f.pageImages.length > 0)
  );
  const asksVision = VISION_KEYWORDS.some((kw) => promptLower.includes(kw));

  if (hasImage || asksVision) {
    // Find best vision model (e.g. qwen2.5vl:7b)
    const visionModel = availableModels.find((m) => {
      const id = m.id.toLowerCase();
      const family = (m.family || '').toLowerCase();
      return (
        id.includes('qwen2.5vl') ||
        id.includes('vl') ||
        id.includes('vision') ||
        id.includes('llava') ||
        family.includes('vl') ||
        family.includes('vision')
      );
    });

    const targetId = visionModel
      ? visionModel.id
      : availableModels.find((m) => m.id.includes('qwen2.5vl'))?.id ||
        'qwen2.5vl:7b';

    return {
      targetModelId: availableModels.some((m) => m.id === targetId)
        ? targetId
        : fallbackSelectedModel || targetId,
      displayBadge: formatModelBadge(targetId),
      routeReason: 'vision',
    };
  }

  // 2. Check for Coding / Programming requirements
  const hasCodeFile = attachedFiles.some((f) => {
    if (f.type === 'code') return true;
    const ext = f.name.split('.').pop()?.toLowerCase() || '';
    return CODE_EXTENSIONS.has(ext);
  });

  const asksCoding =
    CODE_KEYWORDS.some((kw) => promptLower.includes(kw)) ||
    prompt.includes('```');

  if (hasCodeFile || asksCoding) {
    // Find best coder model (e.g. qwen2.5-coder:14b)
    const coderModel = availableModels.find((m) => {
      const id = m.id.toLowerCase();
      return (
        id.includes('qwen2.5-coder') ||
        id.includes('coder') ||
        id.includes('code')
      );
    });

    const targetId = coderModel
      ? coderModel.id
      : availableModels.find((m) => m.id.includes('qwen2.5-coder'))?.id ||
        'qwen2.5-coder:14b';

    return {
      targetModelId: availableModels.some((m) => m.id === targetId)
        ? targetId
        : fallbackSelectedModel || targetId,
      displayBadge: formatModelBadge(targetId),
      routeReason: 'coder',
    };
  }

  // 3. Default General Model (qwen3:14b or first installed model)
  const defaultModel = availableModels.find((m) => {
    const id = m.id.toLowerCase();
    return id.includes('qwen3') || id.includes('qwen3:14b');
  });

  const targetId = defaultModel
    ? defaultModel.id
    : fallbackSelectedModel ||
      (availableModels.length > 0 ? availableModels[0].id : 'qwen3:14b');

  return {
    targetModelId: targetId,
    displayBadge: formatModelBadge(targetId),
    routeReason: 'general',
  };
};
