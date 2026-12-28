<script setup lang="ts">
import type { FormSchema } from '#/adapter/form';
import type { JobHandlerOption, JobInfoItem } from '#/api/base/job';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  AutoComplete,
  Input,
  InputNumber,
  message,
  RadioButton,
  RadioGroup,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createJob,
  getJobHandlers,
  updateJob,
} from '#/api/base/job';

import CronDesigner from './CronDesigner.vue';
import { JOB_STATUS_OPTIONS } from './job.data';

const emit = defineEmits<{
  onSuccess: [void];
}>();

const editingId = ref('');
const handlerOptions = ref<JobHandlerOption[]>([]);

const availableHandlerOptions = computed(() =>
  handlerOptions.value
    .filter((item) => !item.configured)
    .map((item) => ({
      value: item.jobCode,
      label: item.jobName ? `${item.jobCode} - ${item.jobName}` : item.jobCode,
    })),
);

const formSchema: FormSchema[] = [
  {
    fieldName: 'jobName',
    label: '任务名称',
    component: 'Input',
    required: true,
    componentProps: { placeholder: '请输入任务名称' },
  },
  {
    fieldName: 'jobCode',
    label: '任务编码',
    component: 'Input',
    required: true,
  },
  {
    fieldName: 'cronExpression',
    label: 'Cron 表达式',
    component: 'Input',
    required: true,
    formItemClass: 'col-span-2',
  },
  {
    fieldName: 'status',
    label: '状态',
    component: 'RadioGroup',
    componentProps: { options: JOB_STATUS_OPTIONS },
  },
  {
    fieldName: 'sort',
    label: '排序',
    component: 'InputNumber',
    componentProps: { min: 0, class: 'w-full' },
  },
  {
    fieldName: 'timeoutSeconds',
    label: '超时时间（秒）',
    component: 'InputNumber',
    componentProps: { min: 0, class: 'w-full' },
  },
  {
    fieldName: 'runHost',
    label: '指定执行实例',
    component: 'Input',
    componentProps: { placeholder: '留空表示所有实例都可执行' },
  },
  {
    fieldName: 'description',
    label: '任务说明',
    component: 'Textarea',
    componentProps: { rows: 3, placeholder: '简单说明任务用途' },
    formItemClass: 'col-span-2',
  },
  {
    fieldName: 'remark',
    label: '备注',
    component: 'Textarea',
    componentProps: { rows: 2 },
    formItemClass: 'col-span-2',
  },
];

const [BasicForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'vertical',
  wrapperClass: 'grid grid-cols-2 gap-x-4',
  schema: formSchema,
});

const [BasicModal, modalApi] = useVbenModal({
  class: 'w-[720px]',
  title: '新增定时任务',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const record = modalApi.getData<JobInfoItem | undefined>();
    editingId.value = record?.id || '';
    modalApi.setState({
      title: editingId.value ? '编辑定时任务' : '新增定时任务',
      confirmLoading: false,
    });
    formApi.resetForm();
    formApi.setValues({
      jobCode: '',
      jobName: '',
      cronExpression: '',
      status: 1,
      description: '',
      jobParams: '',
      sort: 0,
      timeoutSeconds: 0,
      runHost: '',
      remark: '',
      ...(record || {}),
      status: record?.status ?? 1,
      sort: record?.sort ?? 0,
      timeoutSeconds: record?.timeoutSeconds ?? 0,
    });
    if (!editingId.value) {
      void loadHandlerOptions();
    }
  },
  onConfirm() {
    void handleSubmit();
  },
});

function emptyForm(): JobInfoItem {
  return {
    jobCode: '',
    jobName: '',
    cronExpression: '',
    status: 1,
    description: '',
    jobParams: '',
    sort: 0,
    timeoutSeconds: 0,
    runHost: '',
    remark: '',
  };
}

async function loadHandlerOptions(): Promise<void> {
  try {
    handlerOptions.value = (await getJobHandlers()) || [];
  } catch {
    handlerOptions.value = [];
  }
  if (!availableHandlerOptions.value.length) {
    message.info('所有已注册任务都已配置，如需重建请先删除原任务');
    modalApi.close();
  }
}

function handleHandlerSelect(value: string): void {
  const handler = handlerOptions.value.find((item) => item.jobCode === value);
  if (!handler) return;
  formApi.setValues({
    jobName: handler.jobName || handler.jobCode,
    description: handler.description || '',
    sort: handler.defaultSort ?? 0,
  });
}

async function handleSubmit(): Promise<void> {
  const { valid } = await formApi.validate();
  if (!valid) return;
  const values = await formApi.getValues<JobInfoItem>();
  if (!values.jobCode?.trim() || !values.jobName?.trim()) {
    message.warning('请填写任务编码和任务名称');
    return;
  }
  if (!values.cronExpression?.trim()) {
    message.warning('请填写 Cron 表达式');
    return;
  }
  modalApi.setState({ confirmLoading: true });
  try {
    const payload: JobInfoItem = {
      ...emptyForm(),
      ...values,
      jobCode: values.jobCode.trim(),
      jobName: values.jobName.trim(),
      cronExpression: values.cronExpression.trim(),
    };
    if (editingId.value) {
      await updateJob(editingId.value, payload);
      message.success('定时任务已更新');
    } else {
      await createJob(payload);
      message.success('定时任务已创建');
    }
    modalApi.close();
    emit('onSuccess');
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[720px]">
    <BasicForm class="px-4 pt-2">
      <template #jobCode="{ componentField }">
        <AutoComplete
          v-if="!editingId"
          v-bind="componentField"
          :options="availableHandlerOptions"
          placeholder="选择已注册的任务编码"
          allow-clear
          @select="handleHandlerSelect"
        />
        <Input v-else v-bind="componentField" disabled />
        <div class="mt-1 text-xs leading-relaxed text-muted-foreground">
          只能选择后端已注册且尚未配置的任务编码；如需重建已配置任务，请先删除原任务
        </div>
      </template>
      <template #cronExpression="{ componentField }">
        <CronDesigner v-bind="componentField" />
      </template>
      <template #status="{ componentField }">
        <RadioGroup v-bind="componentField">
          <RadioButton
            v-for="option in JOB_STATUS_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </RadioButton>
        </RadioGroup>
      </template>
      <template #timeoutSeconds="{ componentField }">
        <InputNumber v-bind="componentField" :min="0" class="w-full" />
        <div class="mt-1 text-xs leading-relaxed text-muted-foreground">
          0 表示不限制，超过时间会中断任务并记录失败
        </div>
      </template>
      <template #runHost="{ componentField }">
        <Input v-bind="componentField" placeholder="留空表示所有实例都可执行" />
        <div class="mt-1 text-xs leading-relaxed text-muted-foreground">
          填写主机名后，只有该实例会执行定时任务；手动触发不受限制
        </div>
      </template>
    </BasicForm>
  </BasicModal>
</template>
