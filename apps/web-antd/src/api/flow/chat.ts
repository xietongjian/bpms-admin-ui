import { useAccessStore } from '@vben/stores';

import { useAppConfig } from '@vben/hooks';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

enum Api {
  /** 流程办公智能体流式对话 */
  WorkAgentChat = '/flow/ai/work/chat',
  /** AI 填表（按 modelKey 加载表单结构 + 前端当前值） */
  FormChatModel = '/flow/api/form/chatModel',
}

/** 生成消息唯一 id */
let idCounter = 0;
export function genMsgId() {
  return `msg_${Date.now()}_${++idCounter}`;
}

function buildHeaders() {
  const accessStore = useAccessStore();
  const token = accessStore.accessToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    // 后端兼容旧版请求头
    headers.flowtoken = token;
  }
  return headers;
}

function resolveUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${apiURL}${path}`;
}

export interface ChatStreamOptions {
  /** 会话 id */
  threadId: string;
  /** 用户输入 */
  content: string;
  /** 流程定义 key，后端据此加载表单结构 */
  modelKey?: string;
  /** 表单当前数据（含用户已填值），后端无法推导，必须前端传入 */
  formData?: Record<string, any>;
  /** 流式文本回调 */
  onMessage: (text: string) => void;
  /** 后端一次性返回的组装好的表单数据 */
  onFormData?: (data: Record<string, any>) => void;
  onError?: (error: Error) => void;
  onComplete?: () => void;
  signal?: AbortSignal;
  /** 接口路径，默认流程办公智能体；AI 填表传 FormChatModel */
  apiPath?: string;
}

/**
 * 流式对话：解析 NDJSON / SSE 数据流。
 *
 * 后端每行可能是 {content} 文本片段、{formData} 结构化表单数据，
 * 或 {status:'COLLECTING'|'COMPLETE'} 状态对象，这里统一用大括号状态机切分 JSON 对象。
 */
export async function chatStream(options: ChatStreamOptions): Promise<void> {
  const headers = buildHeaders();
  const body: Record<string, unknown> = {
    threadId: options.threadId,
    content: options.content,
  };
  if (options.modelKey) {
    body.modelKey = options.modelKey;
  }
  if (options.formData) {
    body.formData = options.formData;
  }

  const response = await fetch(
    resolveUrl(options.apiPath || Api.WorkAgentChat),
    {
      body: JSON.stringify(body),
      headers,
      method: 'POST',
      signal: options.signal,
    },
  );

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  function processObject(obj: string) {
    let text = obj;
    if (text.startsWith('data:')) {
      text = text.slice(5).trim();
    }
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object') {
        if (parsed.status === 'COLLECTING') {
          options.onMessage(String(parsed.message ?? ''));
          return;
        }
        if (parsed.status === 'COMPLETE') {
          if (parsed.data && typeof parsed.data === 'object') {
            options.onFormData?.(parsed.data);
          }
          options.onMessage(String(parsed.message ?? ''));
          return;
        }
        // 表单数据是一次性完整结构，优先于 content 判断
        if (parsed.formData != null && typeof parsed.formData === 'object') {
          options.onFormData?.(parsed.formData);
          return;
        }
        if (parsed.content != null) {
          options.onMessage(String(parsed.content));
          return;
        }
      }
      return;
    } catch {
      // 非 JSON，按原始文本交付
    }
    if (obj.trim()) {
      options.onMessage(obj.trim());
    }
  }

  try {
    let readResult = await reader.read();
    while (!readResult.done) {
      buffer += decoder.decode(readResult.value, { stream: true });

      let depth = 0;
      let inString = false;
      let escaped = false;
      let objStart = -1;
      let processedUpTo = 0;

      for (let i = 0; i < buffer.length; i++) {
        const ch = buffer[i];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === '\\' && inString) {
          escaped = true;
          continue;
        }
        if (ch === '"') {
          inString = !inString;
          continue;
        }
        if (inString) continue;
        if (ch === '{') {
          if (depth === 0) objStart = i;
          depth++;
        } else if (ch === '}') {
          depth--;
          if (depth === 0 && objStart >= 0) {
            processObject(buffer.slice(objStart, i + 1));
            processedUpTo = i + 1;
            objStart = -1;
          }
        }
      }

      buffer = buffer.slice(processedUpTo);
      readResult = await reader.read();
    }
    if (buffer.trim()) {
      processObject(buffer);
    }
  } catch (error) {
    if (error instanceof Error && error.name !== 'AbortError') {
      options.onError?.(error);
    }
    return;
  }

  options.onComplete?.();
}

export { Api as ChatApi };
