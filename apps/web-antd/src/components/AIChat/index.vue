<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';

import {
  CloseOutlined,
  CustomerServiceOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons-vue';
import { Button, Input, message, Modal, Table } from 'ant-design-vue';
import { marked } from 'marked';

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
  role: 'assistant' | 'user';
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
  position.value.top = Math.max(
    0,
    Math.min(e.clientY - dragOffset.value.y, window.innerHeight - 60),
  );
  position.value.right = Math.max(
    0,
    Math.min(
      window.innerWidth - e.clientX + dragOffset.value.x,
      window.innerWidth - 60,
    ),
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
  messageListRef.value?.scrollTo({
    top: messageListRef.value.scrollHeight,
    behavior: 'smooth',
  });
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
          const tasks = Array.isArray(result.data)
            ? result.data
            : result.data?.tasks || [];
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
  } catch (error: any) {
    message.error(error?.message || '请求失败');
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
      } catch (error: any) {
        message.error(error?.message || '审批失败');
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
      } catch (error: any) {
        message.error(error?.message || '取消失败');
      }
    },
  });
}

const taskColumns = [
  { title: '流程名称', dataIndex: 'processName', key: 'processName' },
];
</script>

<template>
  <div class="ai-chat-widget relative z-[1000]">
    <Transition
      enter-active-class="transition-all duration-250 ease-out"
      enter-from-class="translate-y-4 opacity-0"
      leave-active-class="transition-all duration-250 ease-in"
      leave-to-class="translate-y-4 opacity-0"
    >
      <div
        v-if="open"
        class="ai-chat-panel fixed flex max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[12px] bg-[hsl(var(--card))] shadow-[0_8px_32px_rgba(0,0,0,0.2)] w-[500px]"
        :style="panelStyle"
      >
        <div
          class="ai-chat-header flex items-center justify-between border-b border-[hsl(var(--border))] p-[12px_16px]"
        >
          <div class="flex items-center gap-2">
            <div
              class="ai-avatar flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[linear-gradient(135deg,#667eea,#764ba2)] text-white [&.small]:h-[28px] [&.small]:w-[28px] [&.small]:text-[12px]"
            >
              <CustomerServiceOutlined />
            </div>
            <div>
              <div class="font-semibold">流程办公智能体</div>
              <div class="text-xs text-green-500">在线</div>
            </div>
          </div>
          <div class="flex gap-3">
            <DeleteOutlined
              class="cursor-pointer"
              title="新建会话"
              @click="resetState"
            />
            <CloseOutlined
              class="cursor-pointer"
              title="关闭"
              @click="toggleChat"
            />
          </div>
        </div>

        <div
          ref="messageListRef"
          class="ai-chat-messages flex-1 overflow-y-auto p-[12px_16px] [&_.ai-msg-user]:flex [&_.ai-msg-user]:items-start [&_.ai-msg-user]:justify-end [&_.ai-msg-user]:gap-[8px] [&_.ai-msg-user]:mb-[12px] [&_.ai-msg-assistant]:flex [&_.ai-msg-assistant]:items-start [&_.ai-msg-assistant]:gap-[8px] [&_.ai-msg-assistant]:mb-[12px] [&_.ai-msg-wrapper]:flex [&_.ai-msg-wrapper]:max-w-[82%] [&_.ai-msg-wrapper]:flex-col [&_.ai-msg-wrapper]:gap-[8px] [&_.ai-msg-bubble]:max-w-[80%] [&_.ai-msg-bubble]:break-words [&_.ai-msg-bubble]:rounded-[12px] [&_.ai-msg-bubble]:px-[12px] [&_.ai-msg-bubble]:py-[8px] [&_.ai-msg-bubble]:leading-[1.6] [&_.ai-msg-bubble.user]:rounded-br-[2px] [&_.ai-msg-bubble.user]:bg-[#667eea] [&_.ai-msg-bubble.user]:text-white [&_.ai-msg-bubble.assistant]:rounded-bl-[2px] [&_.ai-msg-bubble.assistant]:bg-[hsl(var(--muted))] [&_.ai-typing]:flex [&_.ai-typing]:gap-[4px] [&_.ai-typing]:p-[10px] [&_.ai-typing_i]:h-[6px] [&_.ai-typing_i]:w-[6px] [&_.ai-typing_i]:animate-[ai-chat-bounce_1.2s_infinite] [&_.ai-typing_i]:rounded-full [&_.ai-typing_i]:bg-[#999] [&_.ai-typing_i:nth-child(2)]:[animation-delay:0.2s] [&_.ai-typing_i:nth-child(3)]:[animation-delay:0.4s] [&_.ai-quick-questions]:mt-[12px] [&_.ai-quick-questions]:flex [&_.ai-quick-questions]:flex-col [&_.ai-quick-questions]:gap-[6px] [&_.ai-quick-item]:cursor-pointer [&_.ai-quick-item]:rounded-[8px] [&_.ai-quick-item]:border [&_.ai-quick-item]:border-dashed [&_.ai-quick-item]:border-[#667eea] [&_.ai-quick-item]:px-[12px] [&_.ai-quick-item]:py-[8px] [&_.ai-quick-item]:text-[13px] [&_.ai-quick-item]:text-[#667eea] [&_.ai-quick-item:hover]:bg-[#667eea]/8 [&_.ai-task-table]:rounded-[8px] [&_.ai-task-table]:bg-[hsl(var(--card))] [&_.ai-task-table]:p-[8px]"
        >
          <template v-for="msg in messages" :key="msg.id">
            <div v-if="msg.role === 'user'" class="ai-msg-user">
              <div class="ai-msg-bubble user">{{ msg.content }}</div>
              <div class="ai-avatar small"><UserOutlined /></div>
            </div>
            <div v-else class="ai-msg-assistant">
              <div class="ai-avatar small"><CustomerServiceOutlined /></div>
              <div class="ai-msg-wrapper">
                <div
                  v-if="msg.html"
                  class="ai-msg-bubble assistant"
                  v-html="msg.html"
                ></div>
                <div
                  v-else-if="loading && msg.id === currentAssistantId"
                  class="ai-typing"
                >
                  <i></i><i></i><i></i>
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
                    <Button size="small" @click="handleCancelApprove">
取消
</Button>
                    <Button
                      size="small"
                      type="primary"
                      @click="handleConfirmApprove"
                    >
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

        <div
          v-if="instructionPrompt"
          class="ai-instruct-box mx-[16px] mb-[8px] rounded-[8px] bg-[#ffa726]/10 p-[10px]"
        >
          <div class="flex items-start gap-1 text-sm">
            <InfoCircleOutlined class="mt-1 text-orange-500" />
            <span>{{ instructionPrompt }}</span>
          </div>
          <TextArea
            v-model:value="instructionText"
            :rows="2"
            placeholder="请输入补充指令"
            class="mt-2"
          />
          <Button
            type="primary"
            size="small"
            class="mt-2"
            @click="submitInstruction"
            >
确认指令
</Button>
        </div>

        <div
          class="ai-chat-input relative border-t border-[hsl(var(--border))] p-[12px_16px] [&_.ai-send-btn]:absolute [&_.ai-send-btn]:bottom-[20px] [&_.ai-send-btn]:right-[24px]"
        >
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
      class="ai-chat-trigger fixed flex h-[48px] w-[48px] cursor-grab select-none items-center justify-center rounded-full bg-[linear-gradient(135deg,#667eea,#764ba2)] text-white shadow-[0_4px_16px_rgba(102,126,234,0.5)] active:cursor-grabbing"
      :style="{ top: `${position.top}px`, right: `${position.right}px` }"
      @mousedown.prevent="onDragStart"
      @click="toggleChat"
    >
      <CloseOutlined v-if="open" class="text-xl" />
      <CustomerServiceOutlined v-else class="text-xl" />
    </div>
  </div>
</template>
