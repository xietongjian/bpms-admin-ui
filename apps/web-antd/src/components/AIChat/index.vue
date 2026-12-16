<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { marked } from 'marked';
import {
  Button,
  Input,
  Modal,
  Table,
  message,
} from 'ant-design-vue';
import {
  CloseOutlined,
  CustomerServiceOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons-vue';

import {
  cancelApprove,
  chatStream,
  confirmApprove,
  genMsgId,
} from '#/api/flow/chat';

defineOptions({ name: 'AIChat' });

const { TextArea } = Input;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  html?: string;
  tasks?: any[];
}

const messages = ref<ChatMessage[]>([]);
const inputText = ref('');
const loading = ref(false);
const instructionPrompt = ref('');
const instructionText = ref('');
const threadId = ref('');
const currentAssistantId = ref('');
const abortController = ref<AbortController | null>(null);
const selectedTaskIds = ref<string[]>([]);
const open = ref(false);
const messageListRef = ref<HTMLElement>();

const position = ref({ top: 0, right: 24 });
const dragging = ref(false);
const dragOffset = ref({ x: 0, y: 0 });
const storageKey = 'AI_CHAT_WIDGET';

const panelStyle = computed(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const top = Math.max(8, Math.min(position.value.top, vh - 680));
  const maxHeight = Math.min(620, Math.max(200, vh - top - 20));
  const rightAligned = position.value.right < vw / 2;
  return {
    top: `${top}px`,
    ...(rightAligned
      ? { left: `${position.value.right}px` }
      : { right: `${position.value.right}px` }),
    height: `${Math.max(400, maxHeight)}px`,
  };
});

const quickQuestions = [
  '发起一个请假流程',
  '帮我查询待办任务',
  '统计本月流程数据',
];

onMounted(() => {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      position.value = { ...position.value, ...JSON.parse(saved) };
    } else {
      position.value.top = window.innerHeight - 100;
    }
  } catch {
    position.value.top = window.innerHeight - 100;
  }
});

onUnmounted(() => {
  abortController.value?.abort();
});

function savePosition() {
  localStorage.setItem(storageKey, JSON.stringify(position.value));
}

function onDragStart(e: MouseEvent) {
  if (!open.value) {
    dragging.value = true;
    dragOffset.value = {
      x: e.clientX - (window.innerWidth - position.value.right),
      y: e.clientY - position.value.top,
    };
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
  }
}

function onDragMove(e: MouseEvent) {
  if (!dragging.value) return;
  position.value.top = Math.max(0, Math.min(e.clientY - dragOffset.value.y, window.innerHeight - 60));
  position.value.right = Math.max(
    0,
    Math.min(window.innerWidth - e.clientX + dragOffset.value.x, window.innerWidth - 60),
  );
}

function onDragEnd() {
  dragging.value = false;
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
  savePosition();
}

function toggleChat() {
  if (dragging.value) return;
  open.value = !open.value;
  if (open.value && messages.value.length === 0) {
    messages.value.push({
      id: genMsgId(),
      role: 'assistant',
      content: '您好，我是流程办公智能助手，有什么可以帮您？',
      html: renderMarkdown('您好，我是流程办公智能助手，有什么可以帮您？'),
    });
  }
  nextTick(scrollToBottom);
}

function renderMarkdown(text: string) {
  try {
    return marked.parse(text, { async: false }) as string;
  } catch {
    return text;
  }
}

function scrollToBottom() {
  messageListRef.value?.scrollTo({ top: messageListRef.value.scrollHeight, behavior: 'smooth' });
}

function resetState() {
  abortController.value?.abort();
  threadId.value = '';
  messages.value = [];
  instructionPrompt.value = '';
  instructionText.value = '';
  currentAssistantId.value = '';
  toggleChat();
  toggleChat();
}

async function sendMessage(content?: string) {
  const text = (content ?? inputText.value).trim();
  if (!text || loading.value) return;
  inputText.value = '';
  messages.value.push({ id: genMsgId(), role: 'user', content: text });
  await doChat(text);
}

async function doChat(content: string, instruct?: string) {
  loading.value = true;
  instructionPrompt.value = '';
  const assistantId = genMsgId();
  currentAssistantId.value = assistantId;
  messages.value.push({ id: assistantId, role: 'assistant', content: '' });
  abortController.value = new AbortController();

  try {
    await chatStream({
      threadId: threadId.value,
      content,
      instruct,
      signal: abortController.value.signal,
      onSessionId: (id) => {
        threadId.value = id;
      },
      onMessage: (chunk) => {
        const msg = messages.value.find((m) => m.id === assistantId);
        if (msg) {
          msg.content += chunk;
          msg.html = renderMarkdown(msg.content);
        }
        nextTick(scrollToBottom);
      },
      onInstruct: (prompt) => {
        instructionPrompt.value = prompt;
      },
      onResult: (result) => {
        const msg = messages.value.find((m) => m.id === assistantId);
        if (msg && result.action === 'approve_task') {
          const tasks = Array.isArray(result.data) ? result.data : result.data?.tasks || [];
          msg.tasks = tasks;
          selectedTaskIds.value = tasks
            .map((t: any) => t.id || t.taskId)
            .filter(Boolean);
        }
      },
      onError: (err) => {
        const msg = messages.value.find((m) => m.id === assistantId);
        if (msg && !msg.content) {
          msg.content = `请求失败：${err.message}`;
          msg.html = renderMarkdown(msg.content);
        }
      },
      onComplete: () => {
        currentAssistantId.value = '';
        nextTick(scrollToBottom);
      },
    });
  } catch (e: any) {
    message.error(e?.message || '请求失败');
  } finally {
    loading.value = false;
    currentAssistantId.value = '';
  }
}

async function submitInstruction() {
  const text = instructionText.value.trim();
  if (!text) return;
  instructionText.value = '';
  await doChat(text, text);
}

function rowSelectionFor(_msg: ChatMessage) {
  return {
    selectedRowKeys: selectedTaskIds.value,
    onChange: (keys: any[]) => {
      selectedTaskIds.value = keys as string[];
    },
    getCheckboxProps: (record: any) => ({
      disabled: !record.id && !record.taskId,
    }),
  };
}

async function handleConfirmApprove() {
  if (selectedTaskIds.value.length === 0) {
    message.warning('请先选择任务');
    return;
  }
  Modal.confirm({
    title: '确认审批',
    content: `确认对选中的 ${selectedTaskIds.value.length} 项任务执行审批通过？`,
    okText: '确认',
    cancelText: '取消',
    async onOk() {
      try {
        await confirmApprove(selectedTaskIds.value, {
          onMessage: () => {},
          onComplete: () => {
            message.success('审批确认成功');
            selectedTaskIds.value = [];
          },
        });
      } catch (e: any) {
        message.error(e?.message || '审批失败');
      }
    },
  });
}

async function handleCancelApprove() {
  Modal.confirm({
    title: '取消审批',
    content: '确定取消本次审批操作？',
    okText: '确认',
    cancelText: '返回',
    okButtonProps: { danger: true },
    async onOk() {
      try {
        const id = selectedTaskIds.value[0] || '';
        await cancelApprove(id, {
          onMessage: () => {},
          onComplete: () => {
            message.success('已取消审批');
            selectedTaskIds.value = [];
          },
        });
      } catch (e: any) {
        message.error(e?.message || '取消失败');
      }
    },
  });
}

const taskColumns = [
  { title: '流程名称', dataIndex: 'processName', key: 'processName' },
];
</script>

<template>
  <div class="ai-chat-widget">
    <Transition name="ai-slide">
      <div v-if="open" class="ai-chat-panel" :style="panelStyle">
        <div class="ai-chat-header">
          <div class="flex items-center gap-2">
            <div class="ai-avatar"><CustomerServiceOutlined /></div>
            <div>
              <div class="font-semibold">流程办公智能体</div>
              <div class="text-xs text-green-500">在线</div>
            </div>
          </div>
          <div class="flex gap-3">
            <DeleteOutlined class="cursor-pointer" title="新建会话" @click="resetState" />
            <CloseOutlined class="cursor-pointer" title="关闭" @click="toggleChat" />
          </div>
        </div>

        <div ref="messageListRef" class="ai-chat-messages">
          <template v-for="msg in messages" :key="msg.id">
            <div v-if="msg.role === 'user'" class="ai-msg-user">
              <div class="ai-msg-bubble user">{{ msg.content }}</div>
              <div class="ai-avatar small"><UserOutlined /></div>
            </div>
            <div v-else class="ai-msg-assistant">
              <div class="ai-avatar small"><CustomerServiceOutlined /></div>
              <div class="ai-msg-wrapper">
                <div v-if="msg.html" class="ai-msg-bubble assistant" v-html="msg.html" />
                <div v-else-if="loading && msg.id === currentAssistantId" class="ai-typing">
                  <i /><i /><i />
                </div>
                <div v-if="msg.tasks?.length" class="ai-task-table">
                  <Table
                    :columns="taskColumns"
                    :data-source="msg.tasks"
                    :row-selection="rowSelectionFor(msg)"
                    :pagination="false"
                    size="small"
                    row-key="id"
                  />
                  <div class="mt-2 flex justify-end gap-2">
                    <Button size="small" @click="handleCancelApprove">取消</Button>
                    <Button size="small" type="primary" @click="handleConfirmApprove">
                      确认审批（已选 {{ selectedTaskIds.length }} 项）
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <div v-if="messages.length <= 1" class="ai-quick-questions">
            <div
              v-for="q in quickQuestions"
              :key="q"
              class="ai-quick-item"
              @click="sendMessage(q)"
            >
              {{ q }}
            </div>
          </div>
        </div>

        <div v-if="instructionPrompt" class="ai-instruct-box">
          <div class="flex items-start gap-1 text-sm">
            <InfoCircleOutlined class="mt-1 text-orange-500" />
            <span>{{ instructionPrompt }}</span>
          </div>
          <TextArea v-model:value="instructionText" :rows="2" placeholder="请输入补充指令" class="mt-2" />
          <Button type="primary" size="small" class="mt-2" @click="submitInstruction">确认指令</Button>
        </div>

        <div class="ai-chat-input">
          <TextArea
            v-model:value="inputText"
            :rows="2"
            placeholder="请输入您的问题，Enter 发送"
            :disabled="loading"
            @keydown.enter.exact.prevent="sendMessage()"
          />
          <Button
            type="primary"
            shape="circle"
            :loading="loading"
            :disabled="!inputText.trim()"
            class="ai-send-btn"
            @click="sendMessage()"
          >
            <template #icon><SendOutlined /></template>
          </Button>
        </div>
      </div>
    </Transition>

    <div
      class="ai-chat-trigger"
      :style="{ top: `${position.top}px`, right: `${position.right}px` }"
      @mousedown.prevent="onDragStart"
      @click="toggleChat"
    >
      <CloseOutlined v-if="open" class="text-xl" />
      <CustomerServiceOutlined v-else class="text-xl" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-chat-widget {
  position: relative;
  z-index: 1000;
}
.ai-chat-trigger {
  position: fixed;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.5);
  user-select: none;
  &:active { cursor: grabbing; }
}
.ai-chat-panel {
  position: fixed;
  width: 500px;
  max-width: calc(100vw - 32px);
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: hsl(var(--card));
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}
.ai-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid hsl(var(--border));
}
.ai-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  &.small { width: 28px; height: 28px; font-size: 12px; }
}
.ai-chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
}
.ai-msg-user, .ai-msg-assistant {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  align-items: flex-start;
}
.ai-msg-user { justify-content: flex-end; }
.ai-msg-bubble {
  max-width: 80%;
  padding: 8px 12px;
  border-radius: 12px;
  line-height: 1.6;
  word-break: break-word;
  &.user { background: #667eea; color: #fff; border-bottom-right-radius: 2px; }
  &.assistant { background: hsl(var(--muted)); border-bottom-left-radius: 2px; }
}
.ai-msg-wrapper { display: flex; flex-direction: column; gap: 8px; max-width: 82%; }
.ai-typing {
  display: flex; gap: 4px; padding: 10px;
  i {
    width: 6px; height: 6px; border-radius: 50%; background: #999;
    animation: bounce 1.2s infinite;
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
}
@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-6px); }
}
.ai-quick-questions { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.ai-quick-item {
  padding: 8px 12px;
  border: 1px dashed #667eea;
  border-radius: 8px;
  color: #667eea;
  cursor: pointer;
  font-size: 13px;
  &:hover { background: rgba(102, 126, 234, 0.08); }
}
.ai-instruct-box {
  margin: 0 16px 8px;
  padding: 10px;
  border-radius: 8px;
  background: rgba(255, 167, 38, 0.1);
}
.ai-chat-input {
  position: relative;
  padding: 12px 16px;
  border-top: 1px solid hsl(var(--border));
  .ai-send-btn { position: absolute; right: 24px; bottom: 20px; }
}
.ai-task-table { padding: 8px; border-radius: 8px; background: hsl(var(--card)); }
.ai-slide-enter-active, .ai-slide-leave-active { transition: all 0.25s ease; }
.ai-slide-enter-from, .ai-slide-leave-to { opacity: 0; transform: translateY(16px); }
</style>
