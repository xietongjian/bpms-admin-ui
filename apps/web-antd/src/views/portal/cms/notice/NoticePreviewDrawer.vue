<script lang="ts" setup>
import { ref, unref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { getNoticeById } from '#/api/portal/cms/notice';
import { getNoticeSubjectById } from '#/api/portal/cms/noticeSubject';
import { getNoticeTitleById } from '#/api/portal/cms/noticeTitle';
import { downloadFile } from '#/api/sys/download';
import { COS_PREVIEW_SUPPORTED_FORMATS, formatFileSize } from '#/utils';
import { formatToDate } from '#/utils/dateUtil';
import { downloadByOnlineUrl } from '#/utils/file/download';
import FileIcon from '#/views/components/common/widgets/fileIcon/index.vue';
import FilePreviewDrawer from '#/views/components/common/widgets/fileViewer/FilePreviewDrawer.vue';
import NoticeRedTitle from '#/views/components/common/widgets/portal/NoticeRedTitle.vue';

const noticeInfo = ref<any>({});
const noticeTitle = ref<any>({});
const noticeSubject = ref<any>({});
const filePreviewDrawerRef = ref();

function filePreview(fileName: string, filePath: string) {
  const fileType = fileName.split('.').pop()?.toUpperCase() ?? '';
  if (!COS_PREVIEW_SUPPORTED_FORMATS.includes(fileType)) {
    message.warning(`暂不支持预览 ${fileType} 格式的文件`);
    return;
  }
  filePreviewDrawerRef.value?.setData({ fileName, filePath, fileType });
  filePreviewDrawerRef.value?.open();
}

function doDownload(fileName: string, filePath: string) {
  const fileType = fileName.split('.').pop()?.toUpperCase() ?? '';
  if (['BMP', 'GIF', 'JPEG', 'JPG', 'PNG'].includes(fileType)) {
    downloadByOnlineUrl(filePath, fileName);
  } else {
    downloadFile({ path: filePath, name: fileName });
  }
}

const [BasicDrawer, drawerApi] = useVbenDrawer({
  showConfirmButton: false,
  closeOnClickModal: true,
  closeOnPressEscape: true,
  destroyOnClose: true,
  cancelText: '关闭',
  onCancel() {
    drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = drawerApi.getData() as Record<string, any> | undefined;
      if (values) {
        drawerApi.setState({ loading: true, confirmLoading: true });

        // 临时预览，未保存的时候预览
        if (values.isTemp) {
          noticeInfo.value = values;
          if (unref(noticeInfo).titleId) {
            // 获取套头数据
            noticeTitle.value = await getNoticeTitleById(
              unref(noticeInfo).titleId,
            );
          }
        } else {
          // 根据公文ID进行预览
          // 获取公文数据
          noticeInfo.value = await getNoticeById({ id: values.id });
          if (unref(noticeInfo).titleId) {
            // 获取套头数据
            noticeTitle.value = await getNoticeTitleById(
              unref(noticeInfo).titleId,
            );
          }

          noticeSubject.value = await getNoticeSubjectById(
            unref(noticeInfo).subjectId,
          );
        }
      }
      drawerApi.setState({ loading: false, confirmLoading: false });
    }
  },
  onConfirm() {
    // handleSubmit();
  },
});
defineExpose(drawerApi);
</script>
<template>
  <BasicDrawer class="w-1/2">
    <div class="relative mx-auto w-[720px] max-w-full">
      <div
        class="grid w-full grid-cols-3 items-center p-4 text-sm text-secondary-foreground/60"
      >
        <div class="text-left">
          发布人：{{ noticeInfo.personalName || noticeInfo.deptName || '-' }}
        </div>
        <div class="text-center">
          发布时间：{{
            noticeInfo.publishTime ||
            formatToDate(new Date(), 'YYYY-MM-DD HH:mm:ss')
          }}
        </div>
        <div class="text-right">阅读量：{{ noticeInfo.visitCount || 0 }}</div>
      </div>

      <NoticeRedTitle :red-title="noticeTitle.title" />

      <h1 class="w-full p-2 text-center text-xl font-bold">
        {{ noticeInfo?.title || '无标题' }}
      </h1>

      <div class="text-center">
        {{ noticeInfo.noticeNo }}
      </div>

      <div
        class="mt-10 w-full break-words whitespace-normal text-justify [&_*]:!text-card-foreground"
        v-html="noticeInfo.content"
      ></div>

      <div class="clear-both relative float-right mt-20 h-[150px] text-center">
        <div>{{ noticeInfo.subjectName }}</div>
        <div v-if="noticeInfo.publishTime" class="mt-2">
          {{ formatToDate(noticeInfo.publishTime, 'YYYY年MM月DD日') }}
        </div>
        <img
          v-if="noticeSubject && noticeSubject.signatureImg"
          class="relative -top-[120px] mx-auto h-[200px] w-[200px] object-contain"
          :src="noticeSubject.signatureImg"
        />
      </div>

      <div v-if="noticeInfo?.attachments?.length > 0" class="clear-both mt-4">
        附件：
        <div class="mt-3 flex flex-row flex-wrap gap-2">
          <div
            v-for="(file, index) in noticeInfo.attachments"
            :key="index"
            class="relative flex w-[250px] flex-row items-center rounded-md border border-dotted border-blue-200"
          >
            <div
              class="mr-2 h-10 w-10 text-center text-[32px] leading-10 text-gray-600"
            >
              <FileIcon :file-type="file.fileType" :file-path="file.filePath" />
            </div>
            <div
              class="flex w-full min-w-0 flex-1 flex-col flex-wrap overflow-hidden"
            >
              <div
                class="w-full overflow-hidden text-ellipsis whitespace-nowrap break-keep text-[12px] leading-[18px]"
              >
                <a
                  v-if="file.filePath"
                  :title="file.fileName"
                  @click="filePreview(file.fileName, file.filePath)"
                  >{{ file.fileName }}</a>
                <span v-else :title="file.fileName">{{ file.fileName }}</span>
              </div>
              <div class="text-[12px]">
                <span>{{ file.fileType }}</span>
                <span class="ml-2">{{ formatFileSize(file.fileSize) }}</span>
                <a
                  href="javascript:void(0)"
                  class="ml-4"
                  @click="doDownload(file.fileName, file.filePath)"
                  >下载</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <FilePreviewDrawer ref="filePreviewDrawerRef" />
  </BasicDrawer>
</template>
