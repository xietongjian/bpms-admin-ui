<script lang="ts" setup>
import type { UploadChangeParam } from 'ant-design-vue';

import { ref, watch } from 'vue';

import { useAccessStore } from '@vben/stores';

import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  FormOutlined,
  LoadingOutlined,
  PaperClipOutlined,
  StopOutlined,
} from '@ant-design/icons-vue';
import {
  Avatar,
  Button,
  message,
  Popconfirm,
  Tag,
  Textarea,
  Tooltip,
  TypographyLink,
  Upload,
} from 'ant-design-vue';

import {
  deleteCommentAttachmentById,
  processHistoryDeleteById,
  removeFileByFileId,
  updateCommentNoteById,
} from '#/api/process/process';
import { downloadFile } from '#/api/sys/download';
import {
  COS_PREVIEW_SUPPORTED_FORMATS,
  formatFileSize,
  getFormatCode,
} from '#/utils';
import DurationWidget from '#/views/components/common/widgets/duration/index.vue';
import FileIcon from '#/views/components/common/widgets/fileIcon/index.vue';
import FilePreviewDrawer from '#/views/components/common/widgets/fileViewer/FilePreviewDrawer.vue';
import { EmpInfo } from '#/views/components/EmpInfo';

import ActivityMarker from './ActivityMarker.vue';

const props = defineProps({
  historyList: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  showDel: {
    type: Boolean,
    default: false,
  },
  showEdit: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits<{
  reload: [item?: any];
}>();

const accessStore = useAccessStore();
const token = accessStore.accessToken || '';
const headers = {
  accept: 'application/json, text/plain, */*',
  Authorization: `Bearer ${token}`,
  flowtoken: token,
};
const fileUploadDtpJson = ref(
  JSON.stringify({ dataType: 'comment', appSn: 'flow' }),
);

const displayHistoryList = ref<any[]>([]);
const approvalHistoryLoading = ref(false);
const filePreviewDrawerRef = ref<any>(null);

watch(
  () => props.historyList,
  () => {
    const res = (props.historyList || []) as any[];
    const result: any[] = [];
    for (let i = 0; i < res.length; i++) {
      const item = res[i];
      result.push(item);
      if (item.type === 'LCZZ' || item.type === 'SPJS') {
        break;
      }
    }
    displayHistoryList.value = result;
  },
  { immediate: true },
);

watch(
  () => props.loading,
  () => {
    approvalHistoryLoading.value = props.loading;
  },
);

async function doDownload(file: any) {
  try {
    file.downloading = true;
    await downloadFile({ path: file.filePath, name: file.fileName });
  } catch (error) {
    console.error(error);
  } finally {
    file.downloading = false;
  }
}

function handleChange(info: UploadChangeParam) {
  if (info.file.status === 'done') {
    message.success(`上传成功：${info.file.name}`);
  } else if (info.file.status === 'error') {
    message.error(`上传失败：${info.file.name}`);
  }
}

function handleRemove(file: any) {
  const id = file?.response?.data?.id;
  if (id) {
    removeFileByFileId({ id }).catch((error) => {
      console.error(error);
    });
  }
}

function filePreview(fileName: string, filePath: string) {
  const fileType = fileName.split('.').pop()?.toUpperCase() || '';
  if (!COS_PREVIEW_SUPPORTED_FORMATS.includes(fileType)) {
    message.warning(`不支持预览 ${fileType} 格式的文件`);
    return;
  }
  filePreviewDrawerRef.value?.setData({ fileName, filePath, fileType });
  filePreviewDrawerRef.value?.open();
}

function doDelete(item: any) {
  approvalHistoryLoading.value = true;
  processHistoryDeleteById({ id: item.id })
    .then((res) => {
      if (res?.success) {
        message.success('删除成功，正在刷新');
        emit('reload', item);
      }
    })
    .finally(() => {
      setTimeout(() => {
        approvalHistoryLoading.value = false;
      }, 800);
    });
}

function doDeleteCommentFile(item: any) {
  approvalHistoryLoading.value = true;
  deleteCommentAttachmentById({ id: item.id })
    .then((res) => {
      if (res?.success) {
        message.success('删除成功，正在刷新');
        emit('reload', item);
      }
    })
    .finally(() => {
      setTimeout(() => {
        approvalHistoryLoading.value = false;
      }, 800);
    });
}

function doEdit(item: any) {
  item.editMessage = true;
  item.messageText = item.message || '';
}

async function handleSaveMessage(item: any) {
  item.loading = true;
  let commentAttachmentList: any[] = [];
  if (item.fileList) {
    commentAttachmentList = item.fileList.map((file: any) => {
      const fileItem = file.response.data;
      return {
        fileId: fileItem.id,
        fileName: fileItem.fileName,
        filePath: fileItem.filePath,
        fileType: fileItem.fileName.split('.').pop().toUpperCase(),
        fileSize: fileItem.fileSize,
      };
    });
  }

  try {
    const res = await updateCommentNoteById({
      id: item.id,
      message: item.messageText,
      commentAttachmentList,
    });
    if (res.success) {
      const commentInfo = res.data;
      if (commentAttachmentList.length > 0) {
        const attachmentList = commentInfo?.commentAttachmentList || [];
        commentAttachmentList.forEach((ca) => {
          const match = attachmentList.find(
            (att: any) => att.filePath === ca.filePath,
          );
          if (match) ca.id = match.id;
        });
      }
      message.success(res.msg || '保存成功');
      item.editMessage = false;
      item.message = item.messageText;
      item.fileList = [];
      item.commentAttachmentList = [
        ...(item.commentAttachmentList ?? []),
        ...commentAttachmentList,
      ];
      emit('reload', item);
    } else {
      message.error(res.msg || '保存失败');
    }
  } catch (error) {
    console.error(error);
    message.error('保存失败');
  } finally {
    item.loading = false;
  }
}

function handleCancelMessage(item: any) {
  item.editMessage = false;
  item.messageText = item.message || '';
}
</script>
<template>
  <div
    class="history mt-2 [&_.del]:absolute [&_.del]:top-[-6px] [&_.del]:flex [&_.del]:h-[24px] [&_.del]:w-[24px] [&_.del]:cursor-pointer [&_.del]:items-center [&_.del]:justify-center [&_.del]:rounded-full [&_.del]:border [&_.del]:border-[#ddd] [&_.del]:bg-white [&_.del]:text-center [&_.del:hover]:border-[#ff7c99] [&_.edit]:absolute [&_.edit]:top-[-6px] [&_.edit]:flex [&_.edit]:h-[24px] [&_.edit]:w-[24px] [&_.edit]:cursor-pointer [&_.edit]:items-center [&_.edit]:justify-center [&_.edit]:rounded-full [&_.edit]:border [&_.edit]:border-[#ddd] [&_.edit]:bg-white [&_.edit]:text-center [&_.edit:hover]:border-[#1890ff] [&_.message-ipt]:ml-[48px] [&_.message-ipt]:w-[80%] [&_.message-ipt_.ant-upload-list]:mb-[5px] [&_.message-ipt_.ant-upload-list]:flex [&_.message-ipt_.ant-upload-list]:flex-wrap [&_.message-ipt_.ant-upload-list-item-container]:mr-[8px] [&_.message-ipt_.ant-upload-list-item-container]:mb-[8px] [&_.message-ipt_.ant-upload-list-item-container]:h-auto! [&_.message-ipt_.ant-upload-list-item-container]:rounded-[4px] [&_.message-ipt_.ant-upload-list-item-container]:border [&_.message-ipt_.ant-upload-list-item-container]:border-black/15 [&_.message-ipt_.ant-upload-list-item-container]:p-[2px] [&_.message-ipt_.ant-upload-select]:absolute [&_.message-ipt_.ant-upload-select]:bottom-[40px] [&_.message-ipt_.ant-upload-select]:right-[8px] [&_.message-ipt_.ant-upload-select]:z-[9]"
    v-loading="approvalHistoryLoading"
  >
    <div
      v-for="item in displayHistoryList"
      :key="item.id"
      class="history-wrapper1 relative mb-2 rounded-md border border-gray-500/30 p-3"
      :class="{
        'bg-[#e6f4ff] border-[#91caff] dark:bg-[#1890ff26] dark:border-[#1890ff66]':
          item.type === 'SPZ',
        'bg-black/5 border-black/15 dark:bg-white/5 dark:border-white/15':
          item.type === 'WSP',
      }"
    >
      <ActivityMarker :marker="item.activityMarker" />
      <div class="history-item flex">
        <div class="w-12 text-center">
          <div class="avatar">
            <div class="text-center relative top-[4px]">
              <div v-if="item.type === 'SPJS'">
                <Avatar style="background-color: #00d7b7">
                  <template #icon>
                    <CheckOutlined />
                  </template>
                </Avatar>
              </div>
              <div v-else-if="item.type === 'LCZZ'">
                <Avatar style="background-color: #ff4d4f">
                  <template #icon>
                    <StopOutlined />
                  </template>
                </Avatar>
              </div>

              <EmpInfo v-else :no="item.personalCode" :name="item.personalName">
                <Avatar
                  v-if="item.personalHeadImg"
                  :size="38"
                  :src="item.personalHeadImg"
                >
                  {{ item.personalName || '-' }}
                </Avatar>
                <Avatar
                  v-else
                  :size="38"
                  style="line-height: 32px; background-color: #0569ff"
                >
                  {{ item.personalName?.substr(-2) || '-' }}
                </Avatar>
              </EmpInfo>
            </div>
          </div>
        </div>
        <div class="flex-1">
          <div class="flex">
            <div class="flex h-10 flex-1 items-center">
              <div class="w-3/4 font-bold">
                <span v-if="!['LCZZ', 'SPJS'].includes(item.type)">
                  {{ item.personalName || '-' }}
                </span>
                <span
                  v-if="item.activityName"
                  class="pl-2 font-normal text-gray-500"
                >
                  {{ item.activityName }}
                </span>
              </div>
              <div class="w-1/4">
                <Tag v-if="['LCZZ', 'BH'].includes(item.type)" color="error">
                  {{ item.typeName || '未知' }}
                </Tag>
                <Tag v-else-if="item.type === 'SPZ'" color="processing">
                  {{ item.typeName || '未知' }}
                </Tag>
                <Tag v-else-if="item.type === 'WSP'">
                  {{ item.typeName || '未知' }}
                </Tag>
                <Tag v-else color="success">
                  {{ item.typeName || '未知' }}
                </Tag>
              </div>
            </div>
            <div class="h-11 w-45 text-right">
              <div>{{ item.time }}</div>
              <div v-if="item.duration">
                <DurationWidget :duration="item.duration" prefix="耗时：" />
              </div>
              <img
                v-if="item.signatureImg"
                :title="item.personalName"
                :src="item.signatureImg"
                class="signature-img h-8 w-25 object-contain"
              />
            </div>
          </div>
          <div>
            <div v-if="item.type !== 'SPJS' && item.type !== 'WSP'">
              <div v-if="item.editMessage" class="message-ipt relative !ml-0">
                <Upload
                  v-model:file-list="item.fileList"
                  :multiple="true"
                  name="file"
                  action="/flow/api/public/flowUploadFile"
                  :headers="headers"
                  :data="{ dtoJson: fileUploadDtpJson }"
                  @change="handleChange"
                  @remove="handleRemove"
                >
                  <TypographyLink>
                    <Tooltip title="上传附件">
                      <PaperClipOutlined />
                    </Tooltip>
                  </TypographyLink>
                  <template #itemRender="{ file, actions }">
                    <div
                      class="group relative flex w-[250px] flex-row items-center"
                    >
                      <div
                        class="mr-2 h-10 min-w-10 w-10 text-center text-[32px] leading-10 text-gray-600"
                      >
                        <LoadingOutlined v-show="file.status === 'uploading'" />
                        <a
                          v-show="file.status !== 'uploading'"
                          href="javascript: void(0);"
                          @click="
                            filePreview(
                              file.name,
                              file.response?.data?.url ||
                                file.response?.data?.filePath,
                            )
                          "
                        >
                          <FileIcon
                            :file-type="
                              file.name.split('.').pop().toUpperCase()
                            "
                            :file-path="file.response?.data?.url"
                          />
                        </a>
                      </div>
                      <div
                        class="flex w-full flex-1 flex-col flex-wrap overflow-hidden"
                      >
                        <div
                          class="w-full overflow-hidden break-keep whitespace-nowrap text-ellipsis"
                          :style="file.status === 'error' ? 'color: red' : ''"
                        >
                          <a
                            v-if="file.response"
                            :title="file.name"
                            href="javascript:void(0);"
                            @click="
                              filePreview(
                                file.name,
                                file.response?.data?.url ||
                                  file.response?.data?.filePath,
                              )
                            "
                            >{{ file.name }}</a>
                          <span v-else :title="file.name">{{ file.name }}</span>
                        </div>
                        <div class="text-[12px]">
                          <span
                            v-if="file.status === 'uploading'"
                            class="text-red-500"
                          >
                            上传进度 {{ Math.floor(file.percent) }}%
                          </span>
                          <span v-else>{{
                            file.name.split('.').pop().toUpperCase()
                          }}</span>
                          <span class="ml-2">{{
                            formatFileSize(file.size)
                          }}</span>
                          <a
                            href="javascript:void(0)"
                            class="ml-4"
                            @click="
                              doDownload({
                                name: file.name,
                                filePath:
                                  file.response?.data?.url ||
                                  file.response?.data?.filePath,
                              })
                            "
                            >下载</a>
                        </div>
                        <div
                          class="absolute -right-1 -top-2 hidden group-hover:block"
                        >
                          <a href="javascript:;" @click="actions.remove">
                            <CloseOutlined />
                          </a>
                        </div>
                      </div>
                    </div>
                  </template>
                </Upload>
                <Textarea
                  v-model:value="item.messageText"
                  class="w-full"
                  :auto-size="{ minRows: 3, maxRows: 8 }"
                  placeholder="请输入审批意见"
                />
                <Button
                  size="small"
                  class="mr-2 mt-2"
                  @click="handleCancelMessage(item)"
                >
                  取消
                </Button>
                <Button
                  type="primary"
                  size="small"
                  class="mt-2"
                  :loading="item.loading"
                  @click="handleSaveMessage(item)"
                >
                  确定
                </Button>
              </div>
              <div
                v-else
                class="message break-all opacity-80"
                v-html="getFormatCode(item.message || '无')"
              ></div>
            </div>

            <div
              v-if="
                item.commentAttachmentList && item.commentAttachmentList.length
              "
              class="approval-files mt-3 flex flex-row flex-wrap gap-2"
            >
              <div
                v-for="(file, index) in item.commentAttachmentList"
                :key="index"
                class="group relative flex w-[250px] flex-row items-center rounded-md border border-dotted border-blue-200 p-1 hover:bg-blue-200/30"
              >
                <div
                  class="mr-2 h-10 w-10 text-center text-[32px] leading-10 text-gray-600"
                >
                  <FileIcon
                    :file-type="file.fileType"
                    :file-path="file.filePath"
                  />
                </div>
                <div
                  class="flex w-full flex-1 flex-col flex-wrap overflow-hidden"
                >
                  <div
                    class="w-full overflow-hidden break-keep whitespace-nowrap text-ellipsis text-[12px] leading-[18px]"
                  >
                    <a
                      v-if="file.filePath"
                      :title="file.fileName"
                      href="javascript:void(0);"
                      @click="filePreview(file.fileName, file.filePath)"
                      >{{ file.fileName }}</a>
                    <span v-else :title="file.fileName">{{
                      file.fileName
                    }}</span>
                  </div>
                  <div class="text-[12px]">
                    <span>{{ file.fileType }}</span>
                    <span class="ml-2">{{
                      formatFileSize(file.fileSize)
                    }}</span>
                    <TypographyLink
                      class="ml-4"
                      href="javascript:void(0)"
                      :disabled="!!file.downloading"
                      @click="doDownload(file)"
                    >
                      下载
                    </TypographyLink>
                  </div>
                </div>
                <div
                  v-if="item.editMessage"
                  class="absolute -right-1 -top-2 hidden group-hover:block"
                >
                  <Popconfirm
                    title="删除后不可恢复，确定删除吗？"
                    :ok-button-props="{ danger: true }"
                    ok-text="确定"
                    cancel-text="取消"
                    @confirm="doDeleteCommentFile(file)"
                  >
                    <a href="javascript:;">
                      <CloseOutlined />
                    </a>
                  </Popconfirm>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 删除 & 编辑 -->
      <div
        v-if="showEdit && item.type !== 'SPJS' && !item.editMessage"
        class="edit !right-[40px] !-top-2"
        title="编辑"
        @click="doEdit(item)"
      >
        <FormOutlined :style="{ fontSize: '13px', color: '#1890ff' }" />
      </div>
      <Popconfirm
        title="确定删除该审批记录吗？"
        :ok-button-props="{ danger: true }"
        ok-text="确定"
        cancel-text="取消"
        @confirm="doDelete(item)"
      >
        <div v-if="showDel" class="del !right-[10px] !-top-2" title="删除">
          <DeleteOutlined :style="{ fontSize: '13px', color: '#ff4d4f' }" />
        </div>
      </Popconfirm>
    </div>

    <FilePreviewDrawer ref="filePreviewDrawerRef" />
  </div>
</template>
