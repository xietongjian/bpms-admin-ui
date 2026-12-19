<script lang="ts" setup>
import { ref, unref } from 'vue';
import { useVbenModal } from '@vben/common-ui';
import { Divider, message } from 'ant-design-vue';
import dayjs from 'dayjs';

import { getNoticeById } from '#/api/portal/cms/notice';
import { getNoticeTitleById } from '#/api/portal/cms/noticeTitle';
import { getNoticeSubjectById } from '#/api/portal/cms/noticeSubject';
import { downloadFile } from '#/api/sys/download';
import { COS_PREVIEW_SUPPORTED_FORMATS, formatFileSize } from '#/utils';
import { downloadByOnlineUrl } from '#/utils/file/download';
import FileIcon from '#/views/components/common/widgets/fileIcon/index.vue';
import FilePreviewDrawer from '#/views/components/common/widgets/fileViewer/FilePreviewDrawer.vue';
import NoticeRedTitle from '#/views/components/common/widgets/portal/NoticeRedTitle.vue';

defineOptions({ name: 'NoticePreviewModal' });

const noticeInfo = ref<any>({});
const noticeTitle = ref<any>({});
const noticeSubject = ref<any>({});
const filePreviewDrawerRef = ref();

/**
 * 数字转中文（支持 0~99），用于公文日期：
 * 0→〇，10→十，21→二十一，30→三十
 */
const numberToChinese = (num: number): string => {
  const digits: string[] = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (num < 10) return digits[num] ?? '';
  if (num === 10) return '十';
  if (num < 20) return `十${digits[num - 10]}`;
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  return `${digits[tens]}十${ones ? digits[ones] : ''}`;
};

const dateChinaConvert = (dateStr?: string) => {
  if (!dateStr) return '-';
  let date: string[];
  if (dateStr.length === 10 && dateStr.includes('-')) {
    date = dateStr.slice(0, 10).split('-');
  } else {
    const d = dayjs(dateStr);
    date = [d.format('YYYY'), d.format('MM'), d.format('DD')];
  }
  const [yy = '', mm = '', dd = ''] = date;
  const yearStr = `${yy.split('').map((c) => numberToChinese(Number(c))).join('')}年`;
  const monthStr = `${numberToChinese(Number(mm))}月`;
  const dayStr = `${numberToChinese(Number(dd))}日`;
  return yearStr + monthStr + dayStr;
};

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

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      noticeInfo.value = {};
      return;
    }
    modalApi.setState({ loading: true, confirmLoading: true });
    try {
      const values = modalApi.getData() || {};
      noticeInfo.value = (await getNoticeById({ id: values.id })) || {};
      if (unref(noticeInfo).titleId) {
        noticeTitle.value = (await getNoticeTitleById(unref(noticeInfo).titleId)) || {};
      }
      if (unref(noticeInfo).subjectId) {
        noticeSubject.value = (await getNoticeSubjectById(unref(noticeInfo).subjectId)) || {};
      }
    } catch (e) {
      console.error(e);
    } finally {
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[800px]">
    <div class="min-h-[400px]">
      <div v-if="noticeInfo && Object.keys(noticeInfo).length > 0" class="mx-auto w-[720px] max-w-full">
        <div class="grid w-full grid-cols-3 items-center p-4 text-sm text-secondary-foreground/60">
          <div class="text-left">
            发布人：{{ noticeInfo.personalName || noticeInfo.deptName || '-' }}
          </div>
          <div class="text-center">
            发布时间：{{ noticeInfo.publishTime || '-' }}
          </div>
          <div class="text-right">阅读量：{{ noticeInfo.visitCount || 0 }}</div>
        </div>

        <div v-if="noticeInfo.titleId" class="text-center">
          <NoticeRedTitle :red-title="noticeTitle.title || noticeInfo.titleName || ''" />
          <div class="mt-10 font-bold font-fangsong text-lg">{{ noticeInfo.noticeNo }}</div>
          <Divider class="!mt-0 !h-1 !bg-red-600" />
        </div>

        <div class="mt-2 text-center">
          <h1 class="w-full p-2 text-xl font-bold font-fangsong">
            {{ noticeInfo.title }}
          </h1>
        </div>

        <div
          class="mt-10 w-full break-words whitespace-normal text-justify [&_*]:!text-card-foreground"
          v-html="noticeInfo.content"
        ></div>

        <div class="clear-both relative float-right mt-20 h-[150px] text-center text-xl font-fangsong">
          <div style="display: block; height: 200px; padding: 0 15px">
            <div class="mb-[100px] mt-[52px] float-right h-12 text-center">
              <div>{{ noticeInfo.subjectName || '-' }}</div>
              <div id="notice_publish_time" class="mt-1">
                {{ dateChinaConvert(noticeInfo.publishTime) }}
              </div>
              <img
                v-if="noticeSubject && noticeSubject.signatureImg"
                alt=""
                class="-mt-[106px] mx-auto w-[150px]"
                :src="noticeSubject.signatureImg"
              />
            </div>
          </div>
        </div>

        <div v-if="noticeInfo.attachments && noticeInfo.attachments.length > 0" class="clear-both mt-4">
          附件：
          <div class="mt-3 flex flex-row flex-wrap gap-2">
            <div
              v-for="(file, index) in noticeInfo.attachments"
              :key="index"
              class="relative flex w-[250px] flex-row items-center rounded-md border border-dotted border-blue-200"
            >
              <div class="mr-2 h-10 w-10 text-center text-[32px] leading-10 text-gray-600">
                <FileIcon :file-type="file.fileType" :file-path="file.filePath" />
              </div>
              <div class="flex w-full min-w-0 flex-1 flex-col flex-wrap overflow-hidden">
                <div class="w-full overflow-hidden text-ellipsis whitespace-nowrap break-keep text-[12px] leading-[18px]">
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

      <div v-else class="text-center text-2xl opacity-50">暂无数据或公告已被删除</div>
    </div>
    <FilePreviewDrawer ref="filePreviewDrawerRef" />
  </BasicModal>
</template>
