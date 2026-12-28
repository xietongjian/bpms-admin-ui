<script setup lang="ts">
import type { Recordable } from '@vben/types';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, Empty, Input, message, Popconfirm } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  changeProcessInstanceVersion,
  getProcessInstanceVersions,
} from '#/api/flowoperation/processInst';
import { processVersionSelectionFormSchema } from '#/views/flowoperation/processInst/processInst.data';

defineOptions({ name: 'ProcessVersionSelectionModal' });

const emit = defineEmits<{ success: [] }>();

const processInstanceId = ref('');
const paramsList = ref<{ key: string; value: string }[]>([]);

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 100,
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: processVersionSelectionFormSchema,
  wrapperClass: 'grid-cols-1',
});

const [BasicModal, modalApi] = useVbenModal({
  class: 'w-[720px]',
  draggable: true,
  title: '版本切换',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) void loadData();
  },
  onConfirm() {
    void handleSubmit();
  },
});

/**
 * 对应旧项目 useModalInner：打开时重置表单、按实例 ID 拉取可选版本并回填下拉框
 */
async function loadData() {
  const data = modalApi.getData<Recordable<any>>() || {};
  const record = data.record || data;
  if (!record?.processInstanceId) return;

  modalApi.setState({
    title: '版本切换',
    loading: true,
    confirmLoading: false,
  });
  try {
    await formApi.resetForm();
    paramsList.value = [];
    processInstanceId.value = record.processInstanceId;

    // 目前返回的版本数组是纯数字数组
    const versions = await getProcessInstanceVersions(processInstanceId.value);
    const sorted = Array.isArray(versions)
      ? [...versions].toSorted((a, b) => Number(a) - Number(b))
      : [];

    await formApi.updateSchema([
      {
        fieldName: 'version',
        componentProps: {
          class: 'w-full',
          placeholder: '请选择流程版本',
          options: sorted.map((i) => ({ label: `v ${i}`, value: i })),
        },
      },
    ]);
  } catch (error) {
    console.error(error);
    message.error('获取流程版本失败');
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}

function updateFormField() {
  formApi.setValues({ params: paramsList.value });
}

function handleAppendParam() {
  paramsList.value.push({ key: '', value: '' });
  updateFormField();
}

function handleRemoveParam(idx: number) {
  paramsList.value.splice(idx, 1);
  updateFormField();
}

/** 对应旧项目 params 字段的 validator：Key 不能为空、不能重复 */
function validateParams(): string | undefined {
  const keysSet = new Set<string>();
  for (const item of paramsList.value) {
    const key = item.key?.trim();
    if (!key) return '参数的 Key 不能为空';
    if (keysSet.has(key)) return `参数 Key "${key}" 重复`;
    keysSet.add(key);
  }
  return undefined;
}

async function handleSubmit() {
  try {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const paramError = validateParams();
    if (paramError) {
      message.error(paramError);
      return;
    }

    modalApi.setState({ confirmLoading: true });
    const values = await formApi.getValues();
    const params: Record<string, string> = {};
    for (const cur of paramsList.value) {
      params[cur.key] = cur.value;
    }

    await changeProcessInstanceVersion(
      processInstanceId.value,
      values.version,
      params,
    );
    modalApi.close();
    emit('success');
  } catch (error) {
    console.error(error);
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal>
    <BasicForm>
      <!-- vben5 表单字段插槽名必须使用 fieldName（此处为 params） -->
      <template #params>
        <div
          class="params-grid-table grid w-full items-center [grid-template-columns:repeat(calc(var(--column-num)_-_1),minmax(0,1fr))_80px] [&_.params-grid-item]:flex [&_.params-grid-item]:h-[40px] [&_.params-grid-item]:w-full [&_.params-grid-item]:min-w-0 [&_.params-grid-item]:items-center [&_.params-grid-item]:overflow-hidden [&_.params-grid-item]:border-b [&_.params-grid-item]:border-[hsl(var(--border))] [&_.params-grid-item]:px-[8px] [&_.params-grid-header]:h-[40px] [&_.params-grid-header]:bg-[hsl(var(--accent))] [&_.params-grid-header]:px-[10px] [&_.params-grid-header]:font-semibold [&_.params-grid-header]:text-[hsl(var(--accent-foreground))] [&_.params-grid-empty]:col-[1_/_calc(var(--column-num)_+_1)] [&_.params-grid-empty]:p-[4px_8px] [&_.params-grid-empty]:text-center [&_.params-grid-empty]:text-[hsl(var(--muted-foreground))] [&_.params-grid-footer]:col-[1_/_calc(var(--column-num)_+_1)] [&_.params-grid-footer]:p-[4px_8px] [&_.params-grid-footer]:pt-[12px]"
          style="

--column-num: 3"
        >
          <div class="params-grid-item params-grid-header">Key</div>
          <div class="params-grid-item params-grid-header">Value</div>
          <div class="params-grid-item params-grid-header">操作</div>
          <template v-for="(p, idx) in paramsList" :key="idx">
            <div class="params-grid-item">
              <Input v-model:value="p.key" @input="updateFormField" />
            </div>
            <div class="params-grid-item">
              <Input v-model:value="p.value" @input="updateFormField" />
            </div>
            <div class="params-grid-item">
              <Popconfirm
                title="确定要删除这个参数吗？"
                ok-text="确定"
                cancel-text="取消"
                :ok-button-props="{ danger: true }"
                @confirm="handleRemoveParam(idx)"
              >
                <Button type="link" size="small" danger>移除</Button>
              </Popconfirm>
            </div>
          </template>

          <div v-show="!paramsList.length" class="params-grid-empty">
            <Empty description="暂无参数" />
          </div>
          <div class="params-grid-footer">
            <Button type="primary" block @click="handleAppendParam">
              添加参数
            </Button>
          </div>
        </div>
      </template>
    </BasicForm>
  </BasicModal>
</template>
