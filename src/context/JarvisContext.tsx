import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
  Conversation,
  Message,
  NavTab,
  AppSettings,
  OllamaModel,
  AttachedFile,
  MemoryNode,
} from '../types';
import { isVisionModel } from '../utils/fileExtractor';
import { routeModel } from '../utils/modelRouter';

const DEFAULT_ENDPOINT = 'http://127.0.0.1:11434';

const INITIAL_SETTINGS: AppSettings = {
  ollamaEndpoint: localStorage.getItem('jarvis_ollama_endpoint') || DEFAULT_ENDPOINT,
  selectedModel: localStorage.getItem('jarvis_selected_model') || '',
  temperature: 0.7,
  systemPrompt: '',
  streamResponse: true,
  autoSave: true,
  soundEffects: true,
  halftoneBackground: true,
  ragEnabled: true,
  topK: 5,
};

interface OllamaCheckResult {
  is_connected: boolean;
  endpoint: string;
  models: OllamaModel[];
  error?: string;
}

interface JarvisContextType {
  conversations: Conversation[];
  activeConversationId: string;
  activeConversation: Conversation | undefined;
  activeTab: NavTab;
  isOllamaConnected: boolean;
  availableModels: OllamaModel[];
  settings: AppSettings;
  files: AttachedFile[];
  memories: MemoryNode[];
  sidebarCollapsed: boolean;
  lastOllamaError: string | null;

  // Actions
  sendMessage: (content: string, attachedFiles?: AttachedFile[]) => void;
  createNewConversation: () => void;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  togglePinConversation: (id: string) => void;
  setActiveTab: (tab: NavTab) => void;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  addMemoryNode: (node: Omit<MemoryNode, 'id' | 'lastUpdated'>) => void;
  deleteMemoryNode: (id: string) => void;
  uploadFiles: (files: AttachedFile[]) => void;
  deleteFile: (id: string) => void;
  toggleSidebar: () => void;
  clearCurrentChat: () => void;
  setSelectedModel: (modelId: string) => void;
  retryConnection: () => void;
}

const JarvisContext = createContext<JarvisContextType | undefined>(undefined);

const isTauriEnvironment = () =>
  typeof window !== 'undefined' &&
  ('__TAURI__' in window || '__TAURI_INTERNALS__' in window);

export const JarvisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<NavTab>('chat');
  const [isOllamaConnected, setIsOllamaConnected] = useState<boolean>(false);
  const [availableModels, setAvailableModels] = useState<OllamaModel[]>([]);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [memories, setMemories] = useState<MemoryNode[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [lastOllamaError, setLastOllamaError] = useState<string | null>(null);

  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  // Dynamic Ollama check via native Tauri Rust IPC if available, or fetch fallback
  const checkOllama = useCallback(async () => {
    if (isTauriEnvironment()) {
      try {
        const result = await invoke<OllamaCheckResult>('check_ollama', {
          endpoint: settings.ollamaEndpoint,
        });

        if (result.is_connected) {
          setIsOllamaConnected(true);
          setLastOllamaError(null);
          if (result.endpoint && result.endpoint !== settings.ollamaEndpoint) {
            setSettings((prev) => ({ ...prev, ollamaEndpoint: result.endpoint }));
            localStorage.setItem('jarvis_ollama_endpoint', result.endpoint);
          }

          if (result.models && result.models.length > 0) {
            setAvailableModels(result.models);
            const savedModel = localStorage.getItem('jarvis_selected_model');
            let selectedId = '';
            if (savedModel && result.models.some((m) => m.id === savedModel)) {
              selectedId = savedModel;
            } else {
              const qwen3Model = result.models.find(
                (m) => m.id.includes('qwen3:14b') || m.id.includes('qwen3')
              );
              selectedId = qwen3Model ? qwen3Model.id : result.models[0].id;
            }
            setSelectedModel(selectedId);
          } else {
            setAvailableModels([]);
            setSettings((prev) => ({ ...prev, selectedModel: '' }));
          }
        } else {
          setIsOllamaConnected(false);
          setLastOllamaError(result.error || 'Native Rust connection check returned offline state.');
        }
      } catch (err: any) {
        setIsOllamaConnected(false);
        setLastOllamaError(`IPC Check Invocation Error: ${err.message || String(err)}`);
      }
    } else {
      // Browser fallback logic
      const endpointsToTry = [
        settings.ollamaEndpoint,
        DEFAULT_ENDPOINT,
        'http://localhost:11434',
      ];

      let connectedEp = null;
      let rawModels: any[] = [];

      for (const ep of Array.from(new Set(endpointsToTry))) {
        try {
          const res = await fetch(`${ep}/api/tags`);
          if (res.ok) {
            connectedEp = ep;
            const data = await res.json();
            rawModels = data.models || [];
            break;
          }
        } catch (e: any) {
          setLastOllamaError(`Fetch error for ${ep}: ${e.message}`);
        }
      }

      if (connectedEp) {
        setIsOllamaConnected(true);
        setLastOllamaError(null);
        if (rawModels.length > 0) {
          const fetchedModels: OllamaModel[] = rawModels.map((m: any) => ({
            id: m.name,
            name: m.name,
            size: m.size ? `${(m.size / (1024 * 1024 * 1024)).toFixed(1)} GB` : 'Local',
            parameterSize: m.details?.parameter_size || 'Local',
            family: m.details?.family || 'ollama',
            isDownloaded: true,
            description: `Local model (${m.details?.format || 'gguf'})`,
          }));
          setAvailableModels(fetchedModels);

          const savedModel = localStorage.getItem('jarvis_selected_model');
          let selectedId = '';
          if (savedModel && fetchedModels.some((m) => m.id === savedModel)) {
            selectedId = savedModel;
          } else {
            const qwen3Model = fetchedModels.find(
              (m) => m.id.includes('qwen3:14b') || m.id.includes('qwen3')
            );
            selectedId = qwen3Model ? qwen3Model.id : fetchedModels[0].id;
          }
          setSelectedModel(selectedId);
        } else {
          setAvailableModels([]);
          setSettings((prev) => ({ ...prev, selectedModel: '' }));
        }
      } else {
        setIsOllamaConnected(false);
      }
    }
  }, [settings.ollamaEndpoint]);

  useEffect(() => {
    checkOllama();
    const interval = setInterval(checkOllama, 6000);
    return () => clearInterval(interval);
  }, [checkOllama]);

  const selectConversation = (id: string) => {
    setActiveConversationId(id);
    setActiveTab('chat');
  };

  const createNewConversation = () => {
    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      title: 'New Chat',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      updatedAt: 'Just now',
      model: settings.selectedModel,
      messages: [],
    };
    setConversations([newConv, ...conversations]);
    setActiveConversationId(newId);
    setActiveTab('chat');
  };

  const deleteConversation = (id: string) => {
    const filtered = conversations.filter((c) => c.id !== id);
    setConversations(filtered);
    if (activeConversationId === id) {
      if (filtered.length > 0) {
        setActiveConversationId(filtered[0].id);
      } else {
        setActiveConversationId('');
      }
    }
  };

  const togglePinConversation = (id: string) => {
    setConversations(
      conversations.map((c) => (c.id === id ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const sendMessage = async (content: string, attachedFiles?: AttachedFile[]) => {
    if (!content.trim() && (!attachedFiles || attachedFiles.length === 0)) return;

    if (!isOllamaConnected && availableModels.length === 0) {
      alert('No Ollama models detected. Please start Ollama (`ollama serve`) and ensure models are installed.');
      return;
    }

    // Evaluate Intelligent Automatic Model Routing
    const routingResult = routeModel(
      content,
      attachedFiles || [],
      availableModels,
      settings.selectedModel
    );

    const routedModelId = routingResult.targetModelId;

    // Embed extracted document text directly into full prompt string so content is NEVER lost
    let fullPromptContent = content.trim();
    if (attachedFiles && attachedFiles.length > 0) {
      const textContexts: string[] = [];
      for (const f of attachedFiles) {
        if (f.contentPreview && f.type !== 'image') {
          if (f.type === 'code') {
            const ext = f.name.split('.').pop() || '';
            textContexts.push(`[Attached Source Code File: ${f.name}]\n\`\`\`${ext}\n${f.contentPreview}\n\`\`\``);
          } else if (f.type === 'pdf' || f.type === 'doc') {
            textContexts.push(`[Attached Document: ${f.name} (${f.type.toUpperCase()})]\n--- BEGIN FILE CONTENT ---\n${f.contentPreview}\n--- END FILE CONTENT ---`);
          } else {
            textContexts.push(`[Attached Text File: ${f.name}]\n${f.contentPreview}`);
          }
        }
      }
      if (textContexts.length > 0) {
        fullPromptContent = `${textContexts.join('\n\n')}\n\n${fullPromptContent}`;
      }
    }

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      content: fullPromptContent,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachedFiles,
    };

    let targetConvId = activeConversationId;
    let currentConv = conversations.find((c) => c.id === activeConversationId);

    if (!currentConv) {
      const newId = `conv-${Date.now()}`;
      const newTitle = content.trim().slice(0, 30) || 'New Chat';
      currentConv = {
        id: newId,
        title: newTitle,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        updatedAt: 'Just now',
        model: routedModelId,
        messages: [userMessage],
      };
      setConversations([currentConv, ...conversations]);
      setActiveConversationId(newId);
      targetConvId = newId;
    } else {
      const isFirst = currentConv.messages.length === 0;
      const updatedMessages = [...currentConv.messages, userMessage];
      const updatedTitle = isFirst ? (content.trim().slice(0, 30) || 'New Chat') : currentConv.title;

      setConversations(
        conversations.map((c) =>
          c.id === currentConv!.id
            ? { ...c, messages: updatedMessages, title: updatedTitle, updatedAt: 'Just now' }
            : c
        )
      );
    }

    const assistantMsgId = `msg-${Date.now() + 1}`;
    const initialAssistantMessage: Message = {
      id: assistantMsgId,
      sender: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: routedModelId,
      isThinking: true,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetConvId
          ? { ...c, messages: [...c.messages, initialAssistantMessage] }
          : c
      )
    );

    // Check vision capabilities for routed model
    const routedModelObj = availableModels.find((m) => m.id === routedModelId);
    const hasVisionSupport = isVisionModel(routedModelId, routedModelObj?.family);
    const hasImageAttachments = (attachedFiles || []).some(
      (f) => f.type === 'image' || !!f.base64Data || f.isScanned || (f.pageImages && f.pageImages.length > 0)
    );

    if (hasImageAttachments && !hasVisionSupport) {
      const noVisionNotice = `The current model (\`${routedModelId}\`) does not support vision capabilities.\n\nPlease switch to a vision-enabled model (such as **qwen2.5vl:7b**, **Qwen2.5-VL**, **Qwen2-VL**, or **Llava**) to analyze images.`;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: noVisionNotice, isThinking: false }
                    : m
                ),
              }
            : c
        )
      );
      return;
    }

    const existingMessages = (currentConv ? currentConv.messages : []).concat(userMessage);
    const ollamaMessages = [];

    if (settings.systemPrompt && settings.systemPrompt.trim()) {
      ollamaMessages.push({ role: 'system', content: settings.systemPrompt });
    }

    for (const m of existingMessages) {
      if (m.isThinking) continue;
      let msgContent = m.content;
      const images: string[] = [];

      if (m.attachedFiles && m.attachedFiles.length > 0) {
        for (const f of m.attachedFiles) {
          if (f.type === 'image' && f.base64Data) {
            const cleanBase64 = f.base64Data.includes(',') ? f.base64Data.split(',')[1] : f.base64Data;
            images.push(cleanBase64);
          }
          if (f.pageImages && f.pageImages.length > 0) {
            for (const pImg of f.pageImages) {
              const cleanBase64 = pImg.includes(',') ? pImg.split(',')[1] : pImg;
              images.push(cleanBase64);
            }
          }
        }
      }

      if (images.length > 0 && !msgContent.trim()) {
        msgContent = 'Analyze the attached image(s) or scanned document in detail and extract all visible text and details.';
      }

      const msgObj: any = {
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: msgContent,
      };

      if (images.length > 0) {
        msgObj.images = images;
      }

      ollamaMessages.push(msgObj);
    }

    // Diagnostic Pipeline Trace Logging
    console.log(`[Jarvis Payload Trace] Routed Model: ${routedModelId}`);
    console.log(`[Jarvis Payload Trace] Message Count: ${ollamaMessages.length}`);
    const lastMsg = ollamaMessages[ollamaMessages.length - 1];
    console.log(
      `[Jarvis Payload Trace] Last Message Role: ${lastMsg?.role} | Content Length: ${lastMsg?.content?.length || 0} | Images Attached: ${lastMsg?.images?.length || 0}`
    );

    const payload = {
      model: routedModelId,
      messages: ollamaMessages,
      stream: settings.streamResponse,
      options: {
        temperature: settings.temperature,
      },
    };

    // Use native Tauri Rust IPC if running in desktop app
    if (isTauriEnvironment()) {
      const streamId = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      let accumulatedText = '';
      let startTime = Date.now();
      let tokenCount = 0;
      let unlisten: (() => void) | null = null;
      let updateTimer: any = null;

      const flushUpdate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        const tps = elapsed > 0 ? +(tokenCount / elapsed).toFixed(1) : 0;

        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content: accumulatedText,
                          isThinking: false,
                          stats: {
                            promptTokens: 0,
                            completionTokens: tokenCount,
                            totalTokens: tokenCount,
                            tokensPerSecond: tps,
                          },
                        }
                      : m
                  ),
                }
              : c
          )
        );
      };

      try {
        unlisten = await listen<string>(`ollama-chunk-${streamId}`, (event) => {
          if (event.payload) {
            accumulatedText += event.payload;
            tokenCount += event.payload.length;

            if (!updateTimer) {
              updateTimer = setTimeout(() => {
                flushUpdate();
                updateTimer = null;
              }, 30);
            }
          }
        });

        const fullResponse = await invoke<string>('send_ollama_chat', {
          endpoint: settings.ollamaEndpoint,
          payload,
          streamId,
        });

        if (updateTimer) {
          clearTimeout(updateTimer);
          updateTimer = null;
        }

        // Ensure final content is synced
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content: fullResponse || accumulatedText,
                          isThinking: false,
                        }
                      : m
                  ),
                }
              : c
          )
        );
      } catch (err: any) {
        if (updateTimer) {
          clearTimeout(updateTimer);
          updateTimer = null;
        }

        // If we already received streamed content, keep the response instead of showing a false error
        if (accumulatedText.trim().length > 0) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? { ...m, content: accumulatedText, isThinking: false }
                        : m
                    ),
                  }
                : c
            )
          );
        } else {
          const errorMsg = `Native Rust IPC Error connecting to Ollama at ${settings.ollamaEndpoint}.\n\nDetails: ${err.message || String(err)}`;
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? { ...m, content: errorMsg, isThinking: false }
                        : m
                    ),
                  }
                : c
            )
          );
        }
      } finally {
        if (unlisten) unlisten();
      }
    } else {
      // Browser fallback fetch
      try {
        const response = await fetch(`${settings.ollamaEndpoint}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        if (settings.streamResponse && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let streamedText = '';
          let buffer = '';
          let startTime = Date.now();
          let tokenCount = 0;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.trim()) continue;
              try {
                const parsed = JSON.parse(line);
                if (parsed.message?.content) {
                  streamedText += parsed.message.content;
                  tokenCount++;
                  const elapsed = (Date.now() - startTime) / 1000;
                  const tps = elapsed > 0 ? +(tokenCount / elapsed).toFixed(1) : 0;

                  setConversations((prev) =>
                    prev.map((c) =>
                      c.id === targetConvId
                        ? {
                            ...c,
                            messages: c.messages.map((m) =>
                              m.id === assistantMsgId
                                ? {
                                    ...m,
                                    content: streamedText,
                                    isThinking: false,
                                    stats: {
                                      promptTokens: parsed.prompt_eval_count || 0,
                                      completionTokens: tokenCount,
                                      totalTokens: (parsed.prompt_eval_count || 0) + tokenCount,
                                      tokensPerSecond: tps,
                                    },
                                  }
                                : m
                            ),
                          }
                        : c
                    )
                  );
                }
              } catch {
                // Ignore chunk parse error
              }
            }
          }
        } else {
          const data = await response.json();
          const rawContent = data.message?.content || '';
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? { ...m, content: rawContent, isThinking: false }
                        : m
                    ),
                  }
                : c
            )
          );
        }
      } catch (err: any) {
        const errorContent = `Could not connect to Ollama at ${settings.ollamaEndpoint}.\n\nPlease check if Ollama is running locally (\`ollama serve\`) and model \`${routedModelId}\` is installed. (${err.message || 'Network Error'})`;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: errorContent, isThinking: false }
                      : m
                  ),
                }
              : c
          )
        );
      }
    }
  };

  const clearCurrentChat = () => {
    if (!activeConversationId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversationId ? { ...c, messages: [] } : c))
    );
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      if (newSettings.ollamaEndpoint) {
        localStorage.setItem('jarvis_ollama_endpoint', newSettings.ollamaEndpoint);
      }
      return updated;
    });
  };

  const setSelectedModel = (modelId: string) => {
    setSettings((prev) => ({ ...prev, selectedModel: modelId }));
    if (modelId) {
      localStorage.setItem('jarvis_selected_model', modelId);
    }
  };

  const retryConnection = () => {
    checkOllama();
  };

  const addMemoryNode = (node: Omit<MemoryNode, 'id' | 'lastUpdated'>) => {
    const newNode: MemoryNode = {
      ...node,
      id: `mem-${Date.now()}`,
      lastUpdated: 'Just now',
    };
    setMemories([newNode, ...memories]);
  };

  const deleteMemoryNode = (id: string) => {
    setMemories(memories.filter((m) => m.id !== id));
  };

  const uploadFiles = (newFiles: AttachedFile[]) => {
    setFiles([...newFiles, ...files]);
  };

  const deleteFile = (id: string) => {
    setFiles(files.filter((f) => f.id !== id));
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <JarvisContext.Provider
      value={{
        conversations,
        activeConversationId,
        activeConversation,
        activeTab,
        isOllamaConnected,
        availableModels,
        settings,
        files,
        memories,
        sidebarCollapsed,
        lastOllamaError,
        sendMessage,
        createNewConversation,
        selectConversation,
        deleteConversation,
        togglePinConversation,
        setActiveTab,
        updateSettings,
        addMemoryNode,
        deleteMemoryNode,
        uploadFiles,
        deleteFile,
        toggleSidebar,
        clearCurrentChat,
        setSelectedModel,
        retryConnection,
      }}
    >
      {children}
    </JarvisContext.Provider>
  );
};

export const useJarvis = () => {
  const context = useContext(JarvisContext);
  if (!context) throw new Error('useJarvis must be used within a JarvisProvider');
  return context;
};
