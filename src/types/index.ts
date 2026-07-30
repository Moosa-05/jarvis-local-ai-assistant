export type Sender = 'user' | 'assistant' | 'system';

export type FileType = 'pdf' | 'code' | 'doc' | 'image' | 'text';

export interface AttachedFile {
  id: string;
  name: string;
  size: string;
  type: FileType;
  path?: string;
  contentPreview?: string;
  base64Data?: string;
  mimeType?: string;
  isScanned?: boolean;
  pageImages?: string[];
}

export interface TokenStats {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  tokensPerSecond: number;
}

export interface Message {
  id: string;
  sender: Sender;
  content: string;
  timestamp: string;
  attachedFiles?: AttachedFile[];
  model?: string;
  stats?: TokenStats;
  isThinking?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  isPinned?: boolean;
  model: string;
  systemPrompt?: string;
  summary?: string;
}

export interface MemoryNode {
  id: string;
  key: string;
  value: string;
  category: 'user_preference' | 'system_fact' | 'code_snippet' | 'project_context';
  confidence: number;
  lastUpdated: string;
}

export interface OllamaModel {
  id: string;
  name: string;
  size: string;
  parameterSize: string;
  family: string;
  isDownloaded: boolean;
  description: string;
}

export type NavTab = 'chat' | 'files' | 'memory' | 'history' | 'settings';

export interface AppSettings {
  ollamaEndpoint: string;
  selectedModel: string;
  temperature: number;
  systemPrompt: string;
  streamResponse: boolean;
  autoSave: boolean;
  soundEffects: boolean;
  halftoneBackground: boolean;
  ragEnabled: boolean;
  topK: number;
}
