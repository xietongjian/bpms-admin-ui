<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';

const emit = defineEmits<{
  success: [params: { selectedRows: any[] }];
}>();

const roles = ref<any[]>([]);

const columns: VxeGridProps['columns'] = [
  {
    type: 'checkbox',
    width: 50,
  },
  {
    title: '名称',
    field: 'name',
    align: 'left',
    minWidth: 180,
  },
  {
    title: '标识',
    field: 'sn',
    width: 180,
    align: 'left',
  },
  {
    title: '备注',
    field: 'note',
    align: 'left',
    minWidth: 160,
  },
];

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  actionWrapperClass: 'pl-2 !justify-end',
  resetButtonOptions: {
    show: false,
  },
  schema: [
    {
      fieldName: 'keyword',
      label: '关键字',
      component: 'Input',
      componentProps: {
        placeholder: '请输入名称/标识',
        allowClear: true,
      },
    },
  ],
};

const gridOptions: VxeGridProps<any> = {
  columns,
  border: true,
  stripe: true,
  height: 400,
  pagerConfig: { enabled: false },
  rowConfig: { keyField: 'sn', isHover: true },
  checkboxConfig: { highlight: true },
  proxyConfig: {
    autoLoad: false,
    ajax: {
      query: async (_params, formValues) => {
        const list = Array.isArray(roles.value) ? roles.value : [];
        const keyword = String(formValues?.keyword || '')
          .trim()
          .toLowerCase();
        return keyword
          ? list.filter(
              (role) =>
                String(role.name || '')
                  .toLowerCase()
                  .includes(keyword) ||
                String(role.sn || '')
                  .toLowerCase()
                  .includes(keyword),
            )
          : list;
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

const [BasicModal, modalApi] = useVbenModal({
  title: '导出数据',
  okText: '下载模板',
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>() || {};
      roles.value = Array.isArray(values.roles) ? values.roles : [];
      modalApi.setState({ loading: false, confirmLoading: false });
      nextTick(() => {
        tableApi.grid.loadData(roles.value);
      });
    }
  },
  onConfirm() {
    const selectedRows = tableApi.grid.getCheckboxRecords();
    if (!selectedRows || selectedRows.length <= 0) {
      message.warn('请选择要导出的角色！');
      return;
    }
    emit('success', { selectedRows });
    modalApi.close();
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[800px]">
    <BasicTable />
  </BasicModal>
</template>
