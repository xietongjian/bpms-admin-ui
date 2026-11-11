<template>
  <div
    class="form-ai-chat"
    :class="{ dragging }"
    :style="{ left: `${posX}px`, top: `${posY}px` }"
  >
    <!-- 悬浮机器人入口：可拖拽，松开若未移动则点击展开 -->
    <div
      v-show="!opened"
      class="ai-launcher"
      title="AI 填表助手（可拖拽）"
      @mousedown="onLauncherDown"
      @click="onLauncherClick"
    >
      <RobotOutlined />
    </div>

    <!-- 对话面板：通过标题栏拖拽 -->
    <div v-show="opened" class="ai-panel">
      <div class="ai-panel-header" @mousedown="onHeaderDown">
        <span class="header-title"><RobotOutlined /> AI 填表助手</span>
        <CloseOutlined class="header-close" @click="close" @mousedown.stop />
      </div>

      <div ref="bodyRef" class="ai-panel-body">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="msg-row"
          :class="msg.role"
        >
          <div class="bubble" v-html="renderMarkdown(msg.content || '...')"></div>
        </div>
        <div v-if="pending" class="msg-row assistant">
          <div class="bubble typing"><span></span><span></span><span></span></div>
        </div>
      </div>

      <div class="ai-panel-footer">
        <Textarea
          v-model:value="inputText"
          :rows="3"
          placeholder="描述你要办理的内容，例如：帮我填写出差申请，去北京 3 天"
          @keydown.enter.exact.prevent="send"
        />
        <div class="footer-actions">
          <span class="tip">Enter 发送 / Shift+Enter 换行</span>
          <Button
            :disabled="!inputText.trim()"
            :loading="pending"
            size="small"
            type="primary"
            @click="send"
          >
            发送
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue';

import { nextTick, onMounted, onUnmounted, ref } from 'vue';

import { CloseOutlined, RobotOutlined } from '@ant-design/icons-vue';
import { Button, Textarea, message } from 'ant-design-vue';
import { marked } from 'marked';

import { chatStream, genMsgId } from '#/api/flow/chat';

interface ChatMessage {
  content: string;
  id: string;
  role: 'assistant' | 'user';
}

const props = defineProps({
  /**
   * 由父组件注入：获取表单当前数据（generateForm.getData(false)）。
   * 该数据含用户已填写的值，属于运行时状态，后端无法推导，必须由前端提供。
   */
  getFormData: {
    default: undefined,
    type: Function as PropType<() => Promise<Record<string, any>>>,
  },
  /** 流程定义 key，后端据此加载表单结构 */
  modelKey: { default: '', type: String },
});

const emit = defineEmits<{
  /** 后端返回组装好的表单数据，交由父组件回填 */
  (e: 'fill', data: Record<string, any>): void;
}>();

const STORAGE_KEY = 'form-ai-chat-position';
/** 拖拽位移阈值：小于此值视为点击（避免误触） */
const DRAG_THRESHOLD = 4;

const opened = ref(false);
const pending = ref(false);
const inputText = ref('');
const bodyRef = ref<HTMLElement>();
const messages = ref<ChatMessage[]>([]);

/** 悬浮按钮/面板位置（fixed 定位，left/top） */
const posX = ref(0);
const posY = ref(0);
const dragging = ref(false);

let controller: AbortController | null = null;
let threadId = '';

let dragStart = { posX: 0, posY: 0, x: 0, y: 0 };
let hasMoved = false;
let savedLauncherPos = { x: 0, y: 0 };

function getSize() {
  return opened.value ? { h: 520, w: 380 } : { h: 52, w: 52 };
}

function clamp(x: number, y: number) {
  const { h, w } = getSize();
  return {
    x: Math.max(8, Math.min(x, window.innerWidth - w - 8)),
    y: Math.max(8, Math.min(y, window.innerHeight - h - 8)),
  };
}

function initPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
      const c = clamp(saved.x, saved.y);
      posX.value = c.x;
      posY.value = c.y;
      return;
    }
  } catch {
    // 忽略存储解析失败
  }
  const { h, w } = getSize();
  posX.value = window.innerWidth - w - 28;
  posY.value = window.innerHeight - h - 96;
}

function onDragMove(e: MouseEvent) {
  if (!dragging.value) return;
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
    hasMoved = true;
  }
  const c = clamp(dragStart.posX + dx, dragStart.posY + dy);
  posX.value = c.x;
  posY.value = c.y;
}

function onDragEnd() {
  if (!dragging.value) return;
  dragging.value = false;
  if (hasMoved) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ x: posX.value, y: posY.value }),
      );
    } catch {
      // 忽略存储失败
    }
  }
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
}

function onLauncherDown(e: MouseEvent) {
  dragging.value = true;
  hasMoved = false;
  dragStart = { posX: posX.value, posY: posY.value, x: e.clientX, y: e.clientY };
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function onLauncherClick() {
  if (hasMoved) return;
  open();
}

function onHeaderDown(e: MouseEvent) {
  dragging.value = true;
  hasMoved = false;
  dragStart = { posX: posX.value, posY: posY.value, x: e.clientX, y: e.clientY };
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function onResize() {
  const c = clamp(posX.value, posY.value);
  posX.value = c.x;
  posY.value = c.y;
}

function renderMarkdown(text: string): string {
  if (!text) return '';
  return marked.parse(text, { async: false }) as string;
}

function open() {
  savedLauncherPos = { x: posX.value, y: posY.value };
  opened.value = true;
  const c = clamp(posX.value, posY.value);
  posX.value = c.x;
  posY.value = c.y;
  if (messages.value.length === 0) {
    messages.value.push({
      content: '你好，我是 AI 填表助手。告诉我你要办理的内容，我来帮你填写表单。',
      id: genMsgId(),
      role: 'assistant',
    });
  }
  scrollToBottom();
}

function close() {
  opened.value = false;
  const c = clamp(savedLauncherPos.x, savedLauncherPos.y);
  posX.value = c.x;
  posY.value = c.y;
  abort();
}

function abort() {
  if (controller) {
    controller.abort();
    controller = null;
  }
  pending.value = false;
}

async function scrollToBottom() {
  await nextTick();
  if (bodyRef.value) {
    bodyRef.value.scrollTop = bodyRef.value.scrollHeight;
  }
}

function appendToLast(chunk: string) {
  const last = messages.value.at(-1);
  if (last && last.role === 'assistant') {
    last.content += chunk;
    scrollToBottom();
  }
}

async function send() {
  const text = inputText.value.trim();
  if (!text || pending.value) return;

  inputText.value = '';
  messages.value.push({ content: text, id: genMsgId(), role: 'user' });
  messages.value.push({ content: '', id: genMsgId(), role: 'assistant' });
  scrollToBottom();

  pending.value = true;
  controller = new AbortController();
  if (!threadId) {
    threadId = `form-ai-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  // 表单当前值（含用户已填），后端拿不到，必须随请求带上
  let formData: Record<string, any> = {};
  try {
    formData = (await props.getFormData?.()) || {};
  } catch (error) {
    console.error('[FormAiChat] 获取表单数据失败', error);
    message.error('获取表单数据失败，无法发送请求');
    pending.value = false;
    controller = null;
    return;
  }

  try {
    await chatStream({
      apiPath: '/flow/api/form/chatModel',
      content: text,
      formData,
      modelKey: props.modelKey,
      onComplete: () => {
        pending.value = false;
        controller = null;
        scrollToBottom();
      },
      onError: (error) => {
        message.error(`请求失败：${error.message}`);
        appendToLast(`\n\n请求失败：${error.message}`);
        pending.value = false;
        controller = null;
      },
      onFormData: (data) => {
        // 结构化数据一次性到达，立即交父组件回填，不等流结束
        emit('fill', data);
      },
      onMessage: (chunk) => appendToLast(chunk),
      signal: controller.signal,
      threadId,
    });
  } catch (error) {
    const err = error as Error;
    message.error(`请求异常：${err.message}`);
    appendToLast(`\n\n请求异常：${err.message}`);
    pending.value = false;
    controller = null;
  }
}

onMounted(() => {
  initPosition();
  window.addEventListener('resize', onResize);
});

onUnmounted(() => {
  abort();
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
  window.removeEventListener('resize', onResize);
});
</script>

<style lang="scss" scoped>
.form-ai-chat {
  position: fixed;
  z-index: 1200;

  &.dragging {
    * {
      transition: none !important;
      user-select: none !important;
    }
  }
}

.ai-launcher {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  font-size: 26px;
  color: #fff;
  cursor: grab;
  background: linear-gradient(135deg, #166aff, #7c4dff);
  border-radius: 50%;
  box-shadow: 0 4px 16px rgb(22 106 255 / 40%);
  transition: transform 0.2s;

  &:hover {
    transform: scale(1.08);
  }

  &:active {
    cursor: grabbing;
  }
}

.ai-panel {
  display: flex;
  flex-direction: column;
  width: 380px;
  height: 520px;
  overflow: hidden;
  color: hsl(var(--foreground));
  background: hsl(var(--card));
  border-radius: 12px;
  box-shadow: 0 8px 32px rgb(0 0 0 / 18%);
}

.ai-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  font-size: 15px;
  font-weight: 500;
  color: #fff;
  cursor: grab;
  user-select: none;
  background: linear-gradient(135deg, #166aff, #7c4dff);

  &:active {
    cursor: move;
  }

  .header-title {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .header-close {
    padding: 4px;
    cursor: pointer;
    opacity: 0.85;

    &:hover {
      opacity: 1;
    }
  }
}

.ai-panel-body {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
  background: hsl(var(--background-deep, 0 0% 97%));
}

.msg-row {
  display: flex;
  margin-bottom: 12px;

  &.user {
    justify-content: flex-end;
  }

  &.assistant {
    justify-content: flex-start;
  }
}

.bubble {
  max-width: 85%;
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
  white-space: normal;
  background: hsl(var(--card));
  border-radius: 8px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 8%);

  :deep(p) {
    margin: 0 0 6px;
  }

  :deep(p:last-child) {
    margin-bottom: 0;
  }

  :deep(pre) {
    padding: 8px;
    overflow-x: auto;
    background: hsl(var(--background-deep, 0 0% 97%));
    border-radius: 4px;
  }

  :deep(code) {
    padding: 1px 4px;
    background: hsl(var(--background-deep, 0 0% 97%));
    border-radius: 3px;
  }
}

.user .bubble {
  color: #fff;
  background: #166aff;

  :deep(code),
  :deep(pre) {
    background: rgb(255 255 255 / 20%);
  }
}

.typing {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 12px;

  span {
    width: 6px;
    height: 6px;
    background: #166aff;
    border-radius: 50%;
    animation: blink 1.4s infinite both;

    &:nth-child(2) {
      animation-delay: 0.2s;
    }

    &:nth-child(3) {
      animation-delay: 0.4s;
    }
  }
}

@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.3;
  }

  40% {
    opacity: 1;
  }
}

.ai-panel-footer {
  padding: 10px 12px;
  background: hsl(var(--card));
  border-top: 1px solid hsl(var(--border));

  .footer-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
  }

  .tip {
    font-size: 12px;
    color: hsl(var(--muted-foreground));
  }
}
</style>
