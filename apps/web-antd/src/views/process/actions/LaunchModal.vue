<script lang="ts" setup>
import { nextTick, ref, unref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { useUserStore } from '@vben/stores';

import {
  Affix,
  Button,
  Col,
  message,
  Modal,
  Row,
  Space,
  Tag,
} from 'ant-design-vue';

import {
  getProdModelInfoByModelKeyAndProcInstId,
  startCustomFormProcess,
} from '#/api/process/process';
import { changeURLPar } from '#/utils/domUtils';
import { EmpInfo } from '#/views/components/EmpInfo';
import BpmnMocker from '#/views/components/preview/bpmnMocker/index.vue';
import ApprovalHistory from '#/views/process/components/ApprovalHistory.vue';
import BaseActionButtons from '#/views/process/components/BaseActionButtons.vue';
import FormAiChat from '#/views/process/components/FormAiChat.vue';
import FormContainer from '#/views/process/components/FormContainer.vue';

const emit = defineEmits(['success']);
const userStore = useUserStore();

const flowBaseInfo = ref<any>({});
const processBaseInfo = ref({});
const bpmnMockerRef = ref();
const formContainerRef = ref();
const launchHeaderAfixed = ref(false);
const submitLoading = ref(false);
const saveLoading = ref(false);
const actionButtonsRef = ref();
const approvalHistoryVisible = ref(false);
// AI 助手仅在弹窗打开期间挂载，关闭即销毁（自动 abort 流式请求、重置会话）
const aiChatVisible = ref(false);
// launch/:modelKey/:procInstId/:bizId/:taskId/:formType
// const userStore = useUserStore();

function changeSubmitLoading(loading) {
  modalApi.setState({ loading, confirmLoading: loading });
  submitLoading.value = loading;
}

function changeLaunchUrl(modelKey, businessKey) {
  let newUrl = changeURLPar(window.location.href, 'modelKey', modelKey);
  newUrl = changeURLPar(newUrl, 'viewType', 'launch');
  newUrl = changeURLPar(newUrl, 'businessKey', businessKey);
  window.history.replaceState({ path: newUrl }, '', newUrl);
}

const [BasicModal, modalApi] = useVbenModal({
  draggable: false,
  closable: false,
  footer: false,
  fullscreen: true,
  fullscreenButton: false,
  onCancel() {
    changeLaunchUrl('', '');
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      if (values) {
        processBaseInfo.value = {
          formType: values.formType,
          modelKey: values.modelKey,
          procInstId: values.procInstId,
          // 对齐原项目：调用方传 businessKey，弹窗内部统一使用 bizId
          bizId: values.bizId ?? values.businessKey ?? '',
          taskId: values.taskId,
          viewType: values.viewType || 'view',
        };
        approvalHistoryVisible.value = !!values.procInstId;
        await initData();
        // 表单渲染完成后再挂载 AI 助手，避免读取不到 generateForm 实例
        aiChatVisible.value = true;
        modalApi.setState({ loading: false, confirmLoading: false });
      }
    } else {
      aiChatVisible.value = false;
      changeLaunchUrl('', '');
    }
  },
  onConfirm() {
    // await baseFormApi.submitForm();
    // handleSubmit();
  },
});

const approvalHistoryRef = ref<HTMLElement | null>(null);

/**
 * 获取表单当前数据供 AI 使用（generateForm.getData(false)）。
 * 含用户已填写的值，属运行时状态，后端无法推导，必须前端提供。
 */
async function getFormDataForAi() {
  const gf = unref(formContainerRef)?.getGenerateForm?.();
  if (!gf) return {};
  return await gf.getData(false);
}

/**
 * AI 回填表单：
 * 1) 用本地 getData(false) 的顶层 key 集合做白名单兜底，过滤 LLM 幻觉字段
 *    （setData 对未知路径静默跳过，不报错，问题会潜伏到提交才暴露，必须显式拦截）
 * 2) setData 原生支持点号路径，但数组容器（subform/table）在空数组时静默失败
 */
async function handleAiFill(data: Record<string, any>) {
  if (!data || typeof data !== 'object') return;
  try {
    const gf = unref(formContainerRef)?.getGenerateForm?.();
    if (!gf) return;
    const current = await gf.getData(false);
    const allowedRoots = new Set(Object.keys(current || {}));
    const safe: Record<string, any> = {};
    Object.keys(data).forEach((key) => {
      const root = key.split('.')[0] as string;
      if (allowedRoots.has(root)) {
        safe[key] = data[key];
      }
    });
    if (Object.keys(safe).length === 0) {
      message.warning('AI 未返回有效字段，无法回填');
      return;
    }
    await gf.setData(safe);
    message.success('数据已回填，请核对');
  } catch (error) {
    console.error('[LaunchModal] AI 回填失败', error);
    message.error('回填失败，请重试');
  }
}

function getUrlValue(val) {
  return String(val) === '0' ? '' : val;
}

function handleClose() {
  modalApi.close();
}

let closePage = () => {
  if (
    navigator.userAgent.includes('Firefox') ||
    navigator.userAgent.includes('Chrome')
  ) {
    window.location.href = 'about:blank';
    window.close();
  } else {
    window.opener = null;
    window.open('', '_self');
    window.close();
  }
};

async function initData() {
  const { modelKey, procInstId, bizId } = unref(processBaseInfo);
  getProdModelInfoByModelKeyAndProcInstId({
    modelKey,
    procInstId: procInstId || '',
  }).then((res) => {
    flowBaseInfo.value = res;
    processBaseInfo.value.formType = res.formType;
    // 加载表单数据
    unref(formContainerRef).fetchFormData(unref(processBaseInfo));
  });

  await nextTick();
  setWindowProperties({ modelKey, procInstId, bizId });
}

function setWindowProperties(properties) {
  const { modelKey, procInstId, bizId } = properties;
  window.currentUser = userStore.userInfo;
  window.procInstId = procInstId;
  window.modelKey = modelKey;
  window.bizId = bizId;
  window.onSubmitSuccess = (res) => {
    countDown(res, () => {
      closePage();
      window.close();
    });
  };
  window.onSaveSuccess = (res) => {
    countDown(res, () => {
      closePage();
      window.close();
    });
  };
  window.onSubmitFail = (res) => {
    message.error((res && res.msg) || '提交表单失败，请稍后再试！');
  };
  window.onSaveFail = (res) => {
    message.error((res && res.msg) || '保存数据失败，请稍后再试！');
  };
}

// 自动关闭弹窗
const countDown = (res, onClose) => {
  let secondsToGo = 5;
  const modal = Modal.success({
    title: '提示！',
    content: `${(res && res.msg) || '操作成功！'}\n请在我发起的流程里面查看, ${secondsToGo} 秒后自动关闭。`,
    afterClose: onClose,
  });
  const interval = setInterval(() => {
    secondsToGo -= 1;
    modal.update({
      content: `${(res && res.msg) || '操作成功！'}\n请在我发起的流程里面查看, ${secondsToGo} 秒后自动关闭。`,
    });
  }, 1000);
  setTimeout(() => {
    clearInterval(interval);
    modal.destroy();
  }, secondsToGo * 1000);
};

// 提交/保存业务流程数据
async function startBizProcess(formData, status) {
  // 验证完成，直接触发。。。
  // 是业务表单，则执行业务保存方法
  // 触发表单内部事件进行保存数据
  // 判断是否存在动作

  const doSubmitResult = unref(formContainerRef).triggerEvent('doSubmitForm', {
    type: status === '2' ? 'SUBMIT' : 'SAVE',
    data: formData,
  });
  if (doSubmitResult === undefined) {
    message.error('未找到动作【doSubmitForm】');
    closeSubmitLoading();
    // return Promise.reject('未找到动作【doSubmitForm】。\n提示：\n1、请在表单中添加【doSubmitForm】动作；\n2、该动作需要返回【Promise.resolve({success: true, msg: \'提交成功\', code: \'100\'})】对象。')
  } else if (doSubmitResult instanceof Promise) {
    doSubmitResult
      .then((res) => {
        if (res.success) {
          countDown(res, () => {
            // 发起流程成功后关闭
            closeSubmitLoading();
            // go("/process/launched");
            // window.close();
          });
        } else {
          message.error(res.msg);
          closeSubmitLoading();
        }
      })
      .catch((error) => {
        console.error('调用表单动作【doSubmitForm】出现异常！原因：\n', error);
        message.error(error.msg || '提交表单异常！');
        closeSubmitLoading();
      });
  } else {
    closeSubmitLoading();
    throw new Error(
      "调用自定义表单中的动作，需要返回【Promise.resolve({success: true, msg: '提交成功', code: ''})】",
    );
  }
}

// 关闭加载状态
function closeSubmitLoading() {
  modalApi.setState({ loading: false, confirmLoading: false });
}
// 打开加载状态
function openFullLoading() {
  modalApi.setState({ loading: true, confirmLoading: true });
}
// 打开加载状态
function closeFullLoading() {
  modalApi.setState({ loading: false, confirmLoading: false });
}

// 如果有配置流程标题，则根据数据解析流程标题
function genProcessNameExp(form) {
  let processNameExp = flowBaseInfo.value.processNameExp;
  if (processNameExp) {
    // 遍历变量对象，并使用eval执行替换
    Object.keys(form).forEach((key) => {
      // 使用正则表达式匹配模板中的EL表达式
      let pattern = new RegExp(`\\$\\{form.${key}\\}`, 'g');
      // 执行替换
      processNameExp = processNameExp.replaceAll(pattern, form[key]);
    });
    return processNameExp;
  }
  return '';
}

// 提交/保存自定义流程数据
async function startCustomProcess(formData, status) {
  // 组装提交流程的数据结构
  const dataJson = {
    defaultFormDataVo: { code: unref(processBaseInfo).bizId },
    makFormDataVo: formData,
  };
  const data = {
    dataJson: JSON.stringify(dataJson),
    formDraftStatus: status,
    modelKey: unref(processBaseInfo).modelKey,
    processNameExp: genProcessNameExp(formData),
  };

  // 启动流程
  return startCustomFormProcess(data);
}

// 提交流程
async function doSubmit(status) {
  try {
    changeSubmitLoading(true);
    // 是否进行表单数据验证
    const validate = status === '2';
    const formData = await unref(formContainerRef).getFormData(validate);

    let res = null;
    // 数据获取成功后，判断表单类型，0自定义/1业务表单
    if (unref(flowBaseInfo).formType === 0) {
      res = await startCustomProcess(formData, status);
    } else if (unref(flowBaseInfo).formType === 1) {
      res = await startBizProcess(formData, status);
    } else {
      message.error('未知的表单类型！');
      return;
    }
    const { success, msg, data } = res;
    if (success) {
      changeSubmitLoading(false);
      message.success(msg);
      // status=1 为存档：保留弹窗继续编辑；status=2 为提交：成功后关闭
      if (status === '2') {
        await modalApi.close();
        emit('success');
      }
    } else {
      message.error(msg);
      console.error(`表单发起失败，原因：${msg}`);
      changeSubmitLoading(false);
    }
  } catch (error) {
    console.error(error);
  } finally {
    changeSubmitLoading(false);
  }
}

function doBack() {
  modalApi.close();
}

async function doSimulation() {
  // unref(actionButtonsRef).setActionLoading(true);
  openFullLoading();
  await unref(formContainerRef)
    .getFormData(true)
    .then((res) => {
      bpmnMockerRef.value
        .setData({
          modelKey: unref(processBaseInfo).modelKey,
          formData: res,
        })
        .open();
    })
    .finally(() => {
      closeFullLoading();
    });
}

function handleAffixChange(affixed) {
  launchHeaderAfixed.value = affixed;
}

function doLaunch() {
  doSubmit('2');
}

function doSave() {
  saveLoading.value = true;
  doSubmit('1').finally(() => {
    saveLoading.value = false;
  });
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-full">
    <template #title>
      <Row>
        <Col span="16">
          <Space>
            <span class="launch-header-title">{{
              flowBaseInfo?.procInstName || flowBaseInfo?.name
            }}</span>
            <BaseActionButtons
              :form-type="flowBaseInfo.formType"
              :model-key="processBaseInfo.modelKey"
              :biz-id="processBaseInfo.bizId"
              :proc-inst-id="processBaseInfo.procInstId"
              :task-id="processBaseInfo.taskId"
            />
          </Space>
        </Col>
        <Col span="8" class="text-right">
          <!--          <action-buttons
            ref="actionButtonsRef"
            @do-close="handleClose"
            @do-launch="doLaunch"
            @do-save="doSave"
            @do-simulation="doSimulation"
          />-->
          <Space>
            <Button @click="doSimulation"> 模拟 </Button>
            <Button type="primary" @click="doLaunch" :loading="submitLoading">
              提交
            </Button>
            <Button
              @click="doSave"
              :disabled="submitLoading"
              :loading="saveLoading"
            >
              存档
            </Button>
            <!--    <PopConfirmButton v-if="canStop" type="error" title="确定要作废该流程吗？" @confirm="doStop"  > 作废 </PopConfirmButton>-->
            <Button @click="doBack"> 取消</Button>
          </Space>
        </Col>
      </Row>
    </template>
    <Affix :offset-top="0" style="width: 100%" @change="handleAffixChange">
      <div class="launch-header" :class="{ affixed: launchHeaderAfixed }">
        <div
          v-show="!launchHeaderAfixed"
          class="p-2 launch-header-desc"
          style="padding-top: 0"
        >
          <Tag>归属部门：{{ flowBaseInfo.ownDeptName || '-' }}</Tag>
          <Tag>
            流程BP：
            <EmpInfo
              :no="flowBaseInfo.processDockingNo"
              :name="flowBaseInfo.processDockingName"
            >
              {{ flowBaseInfo.processDockingName || '-' }}
            </EmpInfo>
          </Tag>
        </div>
      </div>
    </Affix>
    <FormContainer
      ref="formContainerRef"
      :form-type="flowBaseInfo.formType"
      :model-key="processBaseInfo.modelKey"
      :biz-id="processBaseInfo.bizId"
      :proc-inst-id="processBaseInfo.procInstId"
      :task-id="processBaseInfo.taskId"
      :view-type="processBaseInfo.viewType || 'launch'"
    />

    <div class="mt-2 desc-wrap" v-if="approvalHistoryVisible">
      <ApprovalHistory ref="approvalHistoryRef" />
    </div>

    <BpmnMocker ref="bpmnMockerRef" />

    <!-- AI 填表助手：仅自定义表单(formType=0)且弹窗打开时显示 -->
    <FormAiChat
      v-if="aiChatVisible && flowBaseInfo.formType === 0"
      :model-key="processBaseInfo.modelKey"
      :get-form-data="getFormDataForAi"
      @fill="handleAiFill"
    />
  </BasicModal>
</template>

<style lang="scss"></style>
