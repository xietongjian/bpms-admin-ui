import type { VbenFormSchema as FormSchema } from '@vben/common-ui';
import { z } from '#/adapter/form';
import { markRaw } from 'vue';
import Upload from '#/views/components/common/widgets/upload/index.vue';
import Esign from '#/views/components/common/widgets/esign/index.vue';
import ApproveMsgInput from '#/views/components/process/ApproveMsgInput.vue';
import CommonApproveMsgList from '#/views/components/process/CommonApproveMsgList.vue';

/**
 * 审批意见
 */
export const approveMsgSchemas: FormSchema[] = [
  {
    fieldName: 'attachmentList',
    modelPropName: 'value',
    defaultValue: [],
    disabledOnChangeListener: false,
    component: markRaw(Upload),
    wrapperClass: 'approve-attachment-wrapper',
    formItemClass: 'approve-attachment-form-item',
  },
  {
    fieldName: 'signImg',
    modelPropName: 'value',
    label: '',
    defaultValue: '',
    disabledOnChangeListener: false,
    component: markRaw(Esign),
    wrapperClass: 'approve-sign-wrapper',
    formItemClass: 'absolute bottom-[35px] right-[50px] z-10',
  },
  {
    fieldName: 'showPopoverFlag',
    label: '',
    component: 'Input',
    defaultValue: false,
    hide: true,
  },
  {
    fieldName: 'approveMsg',
    label: '',
    component: markRaw(ApproveMsgInput),
    modelPropName: 'value',
    dependencies: {
      componentProps(values, form) {
        return {
          autoSize: { minRows: 3, maxRows: 8 },
          popoverVisible: values.showPopoverFlag,
          'onUpdate:popoverVisible': (value: boolean) => {
            void form.setFieldValue('showPopoverFlag', value);
          },
        };
      },
      triggerFields: ['showPopoverFlag'],
    },
    rules: z
      .string({
        required_error: '审批意见不能为空！',
      })
      .min(1, '审批意见不能为空！')
      .max(4000, '字符长度不能大于4000！'),
    labelWidth: 0,
  },
  {
    fieldName: 'commonApproveMsg',
    modelPropName: 'value',
    label: '',
    defaultValue: '',
    disabledOnChangeListener: false,
    component: markRaw(CommonApproveMsgList),
    dependencies: {
      componentProps(_values, form) {
        return {
          onChange(item: any) {
            if (item.msg === '自定义意见') {
              void form.setFieldValue('showPopoverFlag', true);
            } else {
              const current = form.getFieldValue('approveMsg') || '';
              void form.setFieldValue('approveMsg', current + item.msg);
            }
          },
        };
      },
      triggerFields: ['commonApproveMsg'],
    },
    wrapperClass: '',
    formItemClass:
      'approve-common-approve-msg-wrapper absolute bottom-[35px] left-[10px] z-10',
  },
];

export const backToStepTableColumns = [
  {
    title: '节点名称',
    dataIndex: 'nodeName',
    align: 'left',
  },
  {
    title: '审批人姓名',
    dataIndex: 'userName',
    width: 120,
    align: 'left',
  },
  {
    title: '审批人工号',
    dataIndex: 'userCode',
    width: 120,
    align: 'left',
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入名称/标识',
      allowClear: true,
    },
    labelWidth: 60,
  },
];

export const approveActionFormSchema: FormSchema[] = [
  {
    fieldName: 'actionType',
    label: 'actionType',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'taskId',
    label: 'taskId',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'procInstId',
    label: 'procInstId',
    component: 'Input',
    hide: true,
  },

  {
    fieldName: 'actionPersonal',
    label: '选择操作人员',
    component: 'PersonalSelector',
    componentProps: {
      multiple: true,
      class: 'w-full',
    },
    rules: 'selectRequired',
  },
  {
    fieldName: 'signType',
    component: 'Checkbox',
    label: ' ',
    // suffix: () => h('span', {class: 'text-red-600'}, '加签审批完成之后是否流转到我审批'),
    renderComponentContent: () => {
      return {
        default: () => ['加签审批完成之后是否流转到我审批'],
      };
    },
    dependencies: {
      if: (values) => values.actionType === 'addsign',
      triggerFields: ['actionType'],
    },
  },
  {
    fieldName: 'attachmentList',
    modelPropName: 'value',
    defaultValue: [],
    disabledOnChangeListener: false,
    component: markRaw(Upload),
    wrapperClass:
      'approve-attachment-wrapper ![&_.ant-upload-select]:bottom-10',
    formItemClass:
      'approve-attachment-form-item pb-2 [&_.ant-upload-select]:!bottom-[25px]',
  },
  {
    fieldName: 'signImg',
    modelPropName: 'value',
    label: '',
    defaultValue: '',
    disabledOnChangeListener: false,
    component: markRaw(Esign),
    wrapperClass: 'approve-sign-wrapper',
    formItemClass: 'absolute bottom-[3px] right-[50px] z-10',
  },
  {
    fieldName: 'approveMsg',
    label: '审批意见',
    formItemClass: 'items-start',
    component: 'Textarea',
    componentProps: {
      placeholder: '请输入审批意见！',
      autoSize: {
        minRows: 3,
        maxRows: 5,
      },
      resizable: false,
    },
    rules: z
      .string({
        required_error: '审批意见不能为空！',
      })
      .min(1, '审批意见不能为空！')
      .max(4000, '字符长度不能大于4000！'),
  },
];
export const fetchBackMessageFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'id',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'taskId',
    label: 'taskId',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'message',
    label: '审批意见',
    component: 'Textarea',
    rules: z
      .string({ required_error: '审批意见不能为空！' })
      .min(1, { message: '审批意见不能为空！' })
      .max(4000, '字符长度不能大于4000！'),
    componentProps: {
      autoSize: {
        minRows: 2,
        maxRows: 10,
      },
    },
  },
];

export const approveBackToStepFormSchema: FormSchema[] = [
  {
    fieldName: 'actionType',
    label: 'actionType',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'taskId',
    label: 'taskId',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'procInstId',
    label: 'procInstId',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'backToStepNodeList',
    label: '选择驳回节点',
    component: 'Input',
    defaultValue: '0',
    formItemClass: '!items-start',
  },
  {
    fieldName: 'attachmentList',
    modelPropName: 'value',
    defaultValue: [],
    disabledOnChangeListener: false,
    component: markRaw(Upload),
    wrapperClass:
      'approve-attachment-wrapper ![&_.ant-upload-select]:bottom-10',
    formItemClass:
      'approve-attachment-form-item pb-2 [&_.ant-upload-select]:!bottom-[25px]',
  },
  {
    fieldName: 'signImg',
    modelPropName: 'value',
    label: '',
    defaultValue: '',
    disabledOnChangeListener: false,
    component: markRaw(Esign),
    wrapperClass: 'approve-sign-wrapper',
    formItemClass: 'absolute bottom-[3px] right-[50px] z-10',
  },
  {
    fieldName: 'approveMsg',
    label: '审批意见',
    formItemClass: 'items-start',
    component: 'Textarea',
    componentProps: {
      placeholder: '请输入审批意见！',
      autoSize: {
        minRows: 3,
        maxRows: 5,
      },
      resizable: false,
    },
    rules: z
      .string({
        required_error: '审批意见不能为空！',
      })
      .min(1, '审批意见不能为空！')
      .max(4000, '字符长度不能大于4000！'),
  },
];
