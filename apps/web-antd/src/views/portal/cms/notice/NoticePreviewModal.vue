<script lang="ts" setup>
import { ref } from 'vue';

// import {getAllCommonFile} from "#/api/portal/cms/commonFile";
import { useVbenModal } from '@vben/common-ui';

import { formatToDate } from '#/utils/dateUtil';
const noticeInfo = ref({});
const noticeFiles = ref({});
const noticeTitle = ref({});
const noticeSubject = ref({});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      if (values) {
        // formApi.setValues(values);
        modalApi.setState({ loading: false, confirmLoading: false });
      }
    }
  },
  onConfirm() {
    // await formApi.submitForm();
    // handleSubmit();
  },
});

/* const [registerNoticePreviewModal, { setModalProps }] = useModalInner(async (data) => {
    setModalProps({ confirmLoading: false });

    // 临时预览，未保存的时候预览
    if (data.isTemp) {
      noticeInfo.value = data.record;
    } else {
      // 根据公文ID进行预览
      // 获取公文数据
      noticeInfo.value = await getNoticeById({ id: data.record.id });
      debugger;
      if (unref(noticeInfo).titleId) {
        // 获取套头数据
        noticeTitle.value = await getNoticeTitleById(unref(noticeInfo).titleId);
      }

      noticeSubject.value = await getNoticeSubjectById(unref(noticeInfo).subjectId);

      // 获取公文文件数据

      // noticeFiles.value = await getAllCommonFile({
      //   dataId: unref(noticeInfo).id, dataType: 'NOTICE'
      // });
    }
  });*/

/* export default defineComponent({
    name: 'NoticePreviewModal',
    components: { BasicModal },
    emits: ['success', 'register'],
    setup(_, { emit }) {


      return {
        registerNoticePreviewModal,
        noticeInfo,
        noticeTitle,
        noticeFiles,
        noticeSubject,
        formatToDate,
      };
    },
  });*/
defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-1/2">
    <div
      class="notice-wrapper m-auto [&_.notice-red-title]:m-auto [&_.notice-red-title]:h-[80px] [&_.notice-red-title]:w-[800px] [&_.notice-title]:text-center [&_.notice-title]:text-[20px] [&_.notice-title]:font-bold [&_.notice-content]:m-auto [&_.notice-content]:break-words [&_.notice-content]:whitespace-normal [&_.notice-footer]:relative [&_.notice-footer]:clear-both [&_.notice-footer]:float-right [&_.notice-footer]:mt-[80px] [&_.notice-footer]:h-[150px] [&_.notice-footer]:text-center [&_.notice-signatureImg]:relative [&_.notice-signatureImg]:top-[-120px] [&_.notice-signatureImg]:h-[200px] [&_.notice-signatureImg]:w-[200px] [&_.notice-files]:clear-both"
    >
      <div
        v-if="noticeTitle"
        class="notice-red-title"
        v-html="noticeTitle.titleSvg"
      ></div>

      <h1 class="notice-title">{{ noticeInfo?.title }}</h1>

      <div>
        发布部门：{{ noticeInfo.deptName }} 发布单位：{{
          noticeInfo.companyName
        }}
        签发人：{{ noticeInfo.signerName }}
      </div>

      <div class="notice-content" v-html="noticeInfo.content"></div>

      <div class="notice-footer">
        <div class="">{{ noticeInfo.subjectName }}</div>
        <div class="mt-2">
          {{ formatToDate(noticeInfo.publishTime, 'YYYY年MM月DD日') }}
        </div>
        <img class="notice-signatureImg" :src="noticeSubject.signatureImg" />
      </div>

      <div class="notice-files">
        附件：
        <div v-for="item in noticeFiles" :key="item.name || item.url">
          {{ item.name }}
        </div>
      </div>
    </div>
  </BasicModal>
</template>
