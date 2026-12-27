<script lang="ts" setup>
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue';

import {
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  message,
  Modal,
  Popconfirm,
  Popover,
  Textarea,
  Tooltip,
  TypographyLink,
} from 'ant-design-vue';

import {
  deleteApprovalMessageById,
  getApprovalMessageListByLoginUser,
  saveOrUpdateApprovalMessage,
} from '#/api/process/process';

const props = defineProps({
  autoSize: {
    type: Object,
    default: () => ({ minRows: 4, maxRows: 8 }),
  },
  popoverVisible: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['update:popoverVisible']);

// 审批意见文本，通过 v-model:value 与表单绑定
const messageText = defineModel<string>('value', { default: '' });

const approvalMessageList = ref<any[]>([]);
const approvalMessageListLoading = ref(false);
const inputValue = ref('');

const open = computed({
  get: () => props.popoverVisible,
  set: (value: boolean) => emit('update:popoverVisible', value),
});

onMounted(() => {
  window.addEventListener('click', handleClickOutside);
  queryApprovalMessageListByLoginUser();
});

onBeforeUnmount(() => {
  window.removeEventListener('click', handleClickOutside);
});

// 监听点击事件，关闭弹出框
function handleClickOutside(e: MouseEvent) {
  const target = e.target as HTMLElement;
  if (
    !target.closest('.ant-popover') &&
    !target.closest('textarea') &&
    !target.closest('.add-opinion-modal')
  ) {
    closePopover();
  }
}

function closePopover() {
  emit('update:popoverVisible', false);
}

// 获取当前登录用户的常用审批意见列表
function queryApprovalMessageListByLoginUser() {
  approvalMessageListLoading.value = true;
  getApprovalMessageListByLoginUser({})
    .then((res) => {
      approvalMessageList.value = res || [];
    })
    .finally(() => {
      approvalMessageListLoading.value = false;
    });
}

function insertText(msg: string) {
  messageText.value = (messageText.value || '') + msg;
  closePopover();
}

function addOpinion() {
  openOpinionModal();
}

function editOpinion(item: any) {
  openOpinionModal(item);
}

// Vben5 浮层层级会随抽屉/弹窗递增，常用意见弹窗需高于当前自定义意见气泡
function getOpinionModalZIndex() {
  const popoverZIndexes = [...document.querySelectorAll('.ant-popover')].map(
    (el) => Number(getComputedStyle(el).zIndex) || 0,
  );
  return Math.max(2000, ...popoverZIndexes) + 10;
}

function openOpinionModal(item?: any) {
  const isEdit = Boolean(item?.id);
  inputValue.value = item?.approvalMsg || '';

  Modal.confirm({
    class: 'add-opinion-modal',
    width: 600,
    zIndex: getOpinionModalZIndex(),
    title: isEdit ? '编辑常用意见' : '添加常用意见',
    content: () =>
      h('div', [
        h('p', '请输入常用意见'),
        h(Textarea, {
          style: 'width: 100%; margin: 10px 0;',
          autoSize: { minRows: 3, maxRows: 5 },
          resizable: false,
          maxlength: 255,
          showCount: true,
          rows: 3,
          value: inputValue.value,
          onInput: (e: any) => {
            inputValue.value = e.target.value;
          },
          placeholder: '请输入常用意见',
        }),
      ]),
    onOk: async () => {
      if (!inputValue.value.trim()) {
        message.warning('请输入内容！');
        throw new Error('请输入内容！');
      }
      const res = await saveOrUpdateApprovalMessage({
        approvalMsg: inputValue.value,
        ...(item?.id ? { id: item.id } : {}),
      });
      if (res?.success) {
        message.success(isEdit ? '修改成功！' : '添加成功！');
        inputValue.value = '';
        queryApprovalMessageListByLoginUser();
        return;
      }
      const errorMsg = res?.msg || (isEdit ? '修改失败！' : '添加失败！');
      message.error(errorMsg);
      throw new Error(errorMsg);
    },
    onCancel: () => {
      inputValue.value = '';
    },
  });
}

// 删除意见
async function doDelete(item: any) {
  if (!item.id) {
    return false;
  }
  try {
    const res = await deleteApprovalMessageById({ id: item.id });
    if (res?.success) {
      message.success('删除成功！');
      queryApprovalMessageListByLoginUser();
      return true;
    }
    const errorMsg = res?.msg || '删除失败！';
    message.error(errorMsg);
    throw new Error(errorMsg);
  } catch (error) {
    console.error(error);
    throw error;
  }
}
</script>

<template>
  <Popover v-model:open="open" trigger="focus" placement="top">
    <template #content>
      <div class="opinion-box">
        <div class="opinion-list" v-loading="approvalMessageListLoading">
          <div
            v-for="item in approvalMessageList"
            :key="item.id"
            class="opinion-item hover:bg-blue-500/10"
          >
            <div
              class="min-w-0 flex-1 overflow-hidden text-nowrap text-ellipsis"
              @click="insertText(item.approvalMsg)"
              :title="item.approvalMsg"
            >
              {{ item.approvalMsg }}
            </div>
            <div class="w-20 text-right">
              <Tooltip title="编辑">
                <Button
                  v-if="item.userCode"
                  type="link"
                  class="font-size-[12px]"
                  @click="editOpinion(item)"
                >
                  <template #icon><EditOutlined /></template>
                </Button>
              </Tooltip>
              <Popconfirm
                title="确认删除该意见吗？"
                placement="left"
                :ok-button-props="{ danger: true }"
                ok-text="确定"
                cancel-text="取消"
                @confirm="doDelete(item)"
              >
                <Tooltip title="删除">
                  <Button
                    v-if="item.userCode"
                    type="link"
                    danger
                    class="font-size-[12px]"
                  >
                    <template #icon><DeleteOutlined /></template>
                  </Button>
                </Tooltip>
              </Popconfirm>
            </div>
          </div>
        </div>
        <Button
          type="link"
          class="add-opinion-btn font-size-[12px]"
          @click="addOpinion"
        >
          <template #icon><PlusCircleOutlined /></template>
          添加常用意见
        </Button>
        <TypographyLink>
          <span class="close" title="关闭" @click.stop="closePopover">
            <CloseOutlined />
          </span>
        </TypographyLink>
      </div>
    </template>
    <div class="ant-input-affix-wrapper rounded-1 bg-white w-full">
      <Textarea
        v-model:value="messageText"
        placeholder="请输入审批意见"
        :auto-size="autoSize"
        :resizable="false"
      />
    </div>
  </Popover>
</template>

<style lang="scss" scoped>
.opinion-box {
  position: relative;
  width: 54vw;
  padding-top: 15px;
  padding-bottom: 30px;

  .opinion-list {
    min-height: 50px;
    max-height: 200px;
    overflow-y: auto;

    .opinion-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      height: 37px;
      padding: 2px 12px;
      font-size: 12px;
      border-bottom: 1px solid #f0f0f0;

      div:first-child {
        display: block;
        flex: 1;
        cursor: pointer;
      }

      &:last-child {
        border-bottom: none;
      }
    }
  }

  .add-opinion-btn {
    position: absolute;
    bottom: -5px;
    width: 100%;
    font-size: 12px;
    text-align: center;
  }

  .close {
    position: absolute;
    top: -8px;
    right: -3px;
    cursor: pointer;

    &:hover {
      color: var(--primary-1);
    }
  }
}
</style>
