<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { DeleteOutlined, UploadOutlined } from '@ant-design/icons-vue';
import {
  Button,
  Image,
  message,
  Modal,
  Space,
  Tooltip,
  Upload,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteByIds,
  getSystemConfigListByPage,
  saveOrUpdate,
} from '#/api/base/systemConfig';
import { PerEnum } from '#/enums/perEnum';

import { columns, searchFormSchema } from './systemConfig.data';
import SystemConfigModal from './SystemConfigModal.vue';

const PerPrefix = 'SystemConfig:';
const systemConfigModalRef = ref();
const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: true,
  stripe: false,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getSystemConfigListByPage({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function createActions(row: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        confirm: handleDelete.bind(null, row),
      },
      ifShow: showDelBtn.bind(null, row),
    },
  ];
}

const beforeUpload = (record, file) => {
  file.arrayBuffer().then((buffer) => {
    const fileByteArray = [...new Uint8Array(buffer)];
    saveOrUpdate({ id: record.id, image: fileByteArray }).then(() => {
      message.success('上传成功，按Ctrl+F5强制刷新页面才能生效');
      handleSuccess();
    });
  });
  return false;
};

const handleRemoveImg = (record: any) => {
  Modal.confirm({
    iconType: 'warning',
    title: '温馨提示',
    content: `确定要删除图片吗？`,
    okButtonProps: {
      danger: true,
    },
    onOk: async () => {
      try {
        const { success, msg, data } = await saveOrUpdate({
          id: record.id,
          image: [],
        });
        if (success) {
          message.success('删除成功，按Ctrl+F5强制刷新页面才能生效');
          handleSuccess();
        } else {
          message.error(msg);
        }
      } catch (error) {
        console.error(error);
      }
    },
  });
};

const getAccepts = (record: any) => {
  if (record.configSn === 'SYS_FAVICON_IMG') {
    return '.ico';
  }
  return '.png';
};

function handleCreate() {
  systemConfigModalRef.value.setData({});
  systemConfigModalRef.value.setState({
    title: '添加',
  });
  systemConfigModalRef.value.open();
}

function showDelBtn(record: Recordable<any>) {
  return !record.configSn.includes('SYS_');
}

function showUploadBtn(record: Recordable<any>) {
  return record.configSn.lastIndexOf('_IMG') !== -1;
}

function handleEdit(record: Recordable<any>) {
  systemConfigModalRef.value.setData(record);
  systemConfigModalRef.value.setState({
    title: '修改',
  });
  systemConfigModalRef.value.open();
}

async function handleDelete(record: Recordable<any>) {
  const { success, msg } = await deleteByIds([record.id]);
  if (success) {
    tableApi.reload();
    message.success(msg);
  } else {
    message.error(msg);
  }
}

function handleSuccess() {
  tableApi.reload();
}
</script>
<template>
  <Page auto-content-height>
    <BasicTable table-title="系统变量管理">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
          >
新增
</Button>
      </template>
      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>

      <template #image="{ row }">
        <div v-if="showUploadBtn(row)" class="view-img-wrapper">
          <!--          <TableImg :size="80" :simpleShow="true" :imgList="[row.imageBase64]"/>-->
          <div
            class="size-20 flex items-center justify-center m-auto"
            v-if="!row.configValue"
          >
            暂无图片
          </div>
          <Image
            v-else
            :src="row.configValue"
            class="!size-20 m-auto object-contain"
          />
          <div
            class="config-img-tool"
            v-access:code="PerPrefix + PerEnum.UPDATE"
          >
            <Space>
              <Upload
                name="file"
                :accept="getAccepts(row)"
                :multiple="false"
                :show-upload-list="false"
                :before-upload="beforeUpload.bind(null, row)"
              >
                <Tooltip title="上传图片">
                  <UploadOutlined class="img-tool-btn" style="color: #10aeff" />
                </Tooltip>
              </Upload>
              <Tooltip title="清除图片-使用默认配置">
                <DeleteOutlined
                  @click="handleRemoveImg(row)"
                  class="img-tool-btn"
                  style="color: red"
                />
              </Tooltip>
            </Space>
          </div>
        </div>
        <div v-else>暂无预览</div>
      </template>
    </BasicTable>
    <SystemConfigModal ref="systemConfigModalRef" @success="handleSuccess" />
  </Page>
</template>

<style lang="scss" scoped>
.view-img-wrapper {
  position: relative;
  overflow: hidden;

  .config-img-tool {
    position: absolute;
    bottom: -30px;
    width: 100%;
  }

  &:hover {
    .config-img-tool {
      bottom: 0;
    }
  }
}

.config-img-tool {
  .img-tool-btn {
    font-size: 18px;
    cursor: pointer;
  }
}
</style>
