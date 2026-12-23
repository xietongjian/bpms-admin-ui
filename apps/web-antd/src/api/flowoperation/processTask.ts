import { requestClient } from '#/api/request';

enum Api {
  AfterAddSign = '/flow/operate/afterAddSign', // 后加签
  BackToStep = '/flow/operate/backToStep', // 驳回 => 流程干预
  BackToSubmitter = '/flow/operate/backToSubmitter', // 驳回到提交人
  BeforeAddSign = '/flow/operate/beforeAddSign', // 前加签
  ClaimTask = '/flow/operate/claimTask', // 签收
  Complete = '/flow/operate/complete', // 审批
  CompleteBackStage = '/flow/flowoperation/task/completeBackStage', // /{taskId}/{processInstanceId}

  DelegateTask = '/flow/operate/delegateTask', // 委派
  GetBackToStepNodes = '/flow/query/findBackNodesByTaskId',
  GetBizInfoVoByModelKey = '/flow/form/biz/getBizInfoByModelKey',
  GetCommentsByProcessInstanceId = '/flow/flowoperation/processinst/getCommentsByProcessInstanceId',

  GetCurrTaskApplyersByProcessInstanceId = '/flow/query/getCurrTaskApplyersByProcessInstanceId',
  GetCustomApproveSettings = '/flow/query/getUserTaskNextSequenceUser',
  GetCustomFormInfoVoByModelKeyAndBusinessKey = '/flow/form/custom/getCustomFormInfoVoByModelKeyAndBusinessKey',
  GetPagerModelHistoryTasks = '/flow/mongo/merge/task/pagerModel',
  GetPagerModelRunTasks = '/flow/flowoperation/task/getPagerModelRunTasks',
  GetProdModelInfoByModelKeyAndProcInstId = '/flow/flowoperation/task/getProdModelInfoByModelKeyAndProcInstId',
  GetVariablesByProcessInstanceId = '/flow/flowoperation/processinst/getVariablesByProcessInstanceId',
  HoldTask = '/flow/operate/holdTask', // 暂存
  RestartProcessInstance = '/flow/operate/restartProcessInstance', // 流程复活
  ReviewTask = '/flow/operate/transferTask', // 转阅
  SaveOrUpdateReadInfo = '/flow/flowoperation/task/saveOrUpdateReadInfo',

  StopProcess = '/flow/flowoperation/task/stopProcess', // /{taskId}/{processInstanceId}
  TurnTask = '/flow/operate/turnTask', // 转办
  UnClaimTask = '/flow/operate/unClaimTask', // 反签收
  UpdateAssignee = '/flow/flowoperation/task/updateAssignee', // /updateAssignee
}

/**
 * 查询分页
 * @param params
 */
export const getPagerModelRunTasks = (params) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };

  const entity = params || {};
  if (entity) {
    delete entity.pageNum;
    delete entity.pageSize;
  }
  if (params.field) {
    if (params.field === 'createTime') {
      query.sqlOrderBy = {
        't1.CREATE_TIME_': params.order === 'ascend' ? 'ASC' : 'DESC',
      };
    } else if (params.field === 'processStartTime') {
      query.sqlOrderBy = {
        't2.START_TIME_': params.order === 'ascend' ? 'ASC' : 'DESC',
      };
    }
    delete entity.field;
    delete entity.order;
  } else {
    query.sqlOrderBy = { 't1.CREATE_TIME_': 'DESC' };
  }
  const queryParam = { query, entity };
  return requestClient.post(Api.GetPagerModelRunTasks, queryParam);
};

/**
 * 查询分页（统一入口：运行中实例 / 全部实例）
 * @param params { query: {pageNum, pageSize}, entity: 表单查询值, procTaskDataType: 'running' | 'history', field?, order? }
 */
export const getPagerModelTasks = (params: any) => {
  const query: any = {
    pageNum: params?.query?.pageNum,
    pageSize: params?.query?.pageSize,
  };
  const procTaskDataType =
    params?.procTaskDataType ?? params?.entity?.procTaskDataType;
  const { name, assigneeIsNull, ...entity } = params?.entity || {};

  // 排序（兼容 vxe 的 asc/desc 与 antd 的 ascend/descend）
  if (params.field) {
    if (params.field === 'createTime') {
      query.sqlOrderBy = {
        't1.CREATE_TIME_':
          params.order === 'ascend' || params.order === 'asc' ? 'ASC' : 'DESC',
      };
    } else if (params.field === 'processStartTime') {
      query.sqlOrderBy = {
        't2.START_TIME_':
          params.order === 'ascend' || params.order === 'asc' ? 'ASC' : 'DESC',
      };
    }
  } else {
    query.sqlOrderBy = { 't1.CREATE_TIME_': 'DESC' };
  }

  if (procTaskDataType === 'running') {
    entity.name = name;
    entity.assigneeIsNull = assigneeIsNull === 1;
  } else {
    entity.activityName = name;
    delete entity.assigneeIsNull;
  }

  const url =
    procTaskDataType === 'running'
      ? Api.GetPagerModelRunTasks
      : Api.GetPagerModelHistoryTasks;
  return requestClient.post(url, { query, entity });
};

/**
 * 获取流程的审批记录
 * @param params
 * /getCommentsByProcessInstanceId/{processInstanceId}
 */
export const getCommentsByProcessInstanceId = (params: any) => {
  return requestClient.get(
    `${Api.GetCommentsByProcessInstanceId}/${params.processInstanceId}`,
  );
};

/**
 * 设置审批任务是否已读
 * @param params
 * /getCommentsByProcessInstanceId/{processInstanceId}
 */
export const saveOrUpdateReadInfo = (params: any) => {
  return requestClient.post(Api.SaveOrUpdateReadInfo, params);
};

/**
 * 后台执行任务
 * @param params
 */
export const completeBackStage = (params: any) => {
  return requestClient.post(
    `${Api.CompleteBackStage}/${params.taskId}/${params.processInstanceId}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 变更审批人
 * @param params
 */
export const updateAssignee = (params: any) => {
  return requestClient.post(Api.UpdateAssignee, params, {
    responseReturn: 'body',
  });
};

/**
 * 后台终止任务
 * @param params
 */
export const stopProcess = (params: any) => {
  // /stopProcess/{taskId}/{processInstanceId}
  return requestClient.post(Api.StopProcess, params, {
    responseReturn: 'body',
  });
};

/**
 * 获取流程变量
 * @param params
 * /getVariablesByProcessInstanceId/{processInstanceId}
 */
export const getVariablesByProcessInstanceId = (params: any) => {
  return requestClient.get(
    `${Api.GetVariablesByProcessInstanceId}/${params.processInstanceId}`,
  );
};

// #############################################################################
// 获取流程基本信息
export function getProdModelInfoByModelKeyAndProcInstId(params: any) {
  return requestClient.get(
    `${Api.GetProdModelInfoByModelKeyAndProcInstId}/${
      params.modelKey
    }?procInstId=${params.procInstId}&taskId=${params.taskId || ''}`,
  );
}

// 通过业务单据ID获取当前审批人
export function getCurrTaskApplyersByProcessInstanceId(params: any) {
  return requestClient.get(
    `${Api.GetCurrTaskApplyersByProcessInstanceId}/${params.procInstId}`,
  );
}

export function getCustomFormInfoVoByModelKeyAndBusinessKey(params: any) {
  const url = Api.GetCustomFormInfoVoByModelKeyAndBusinessKey;
  return requestClient.post(url, params, { responseReturn: 'body' });
}

export function getBizInfoVoByModelKey(params) {
  const url = Api.GetBizInfoVoByModelKey;
  return requestClient.get(
    `${url}/${params.modelKey}?businessKey=${params.bizId}&procInstId=${
      params.procInstId
    }`,
    { responseReturn: 'raw' },
  );
}
// 驳回 => 流程干预
export function backToStep(params: any) {
  return requestClient.post(Api.BackToStep, params, { responseReturn: 'body' });
}
// 流程复活
export function restartProcessInstance(
  processInstanceId: string,
  activityIds: string[],
) {
  return requestClient.post(
    `${Api.RestartProcessInstance}/${processInstanceId}`,
    activityIds,
    { successMessageMode: 'message', errorMessageMode: 'message' },
  );
}
// 驳回到提交人
export function backToSubmitter(params: any) {
  return requestClient.post(Api.BackToSubmitter, params, {
    responseReturn: 'body',
  });
}
// 获取可驳回的节点
export function getBackToStepNodes(params: any) {
  return requestClient.get(`${Api.GetBackToStepNodes}/${params.taskId}`);
}
// 委派
export function delegateTask(params: any) {
  return requestClient.post(Api.DelegateTask, params, {
    responseReturn: 'body',
  });
}
// 转办
export function turnTask(params: any) {
  return requestClient.post(Api.TurnTask, params, { responseReturn: 'body' });
}
// 前加签
export function afterAddSign(params: any) {
  return requestClient.post(Api.AfterAddSign, params, {
    responseReturn: 'body',
  });
}
// 后加签
export function beforeAddSign(params: any) {
  return requestClient.post(Api.BeforeAddSign, params, {
    responseReturn: 'body',
  });
}
// 转阅
export function reviewTask(params: any) {
  return requestClient.post(Api.ReviewTask, params, { responseReturn: 'body' });
}

// 审批
export function complete(params: any) {
  return requestClient.post(Api.Complete, params, { responseReturn: 'body' });
}

// 通过任务ID查询自定义审批配置项
export function getCustomApproveSettings(params: any) {
  return requestClient.get(`${Api.GetCustomApproveSettings}/${params.taskId}`, {
    responseReturn: 'body',
  });
}
// 反签收
export function unClaimTask(params: any) {
  return requestClient.post(Api.UnClaimTask, params, {
    responseReturn: 'body',
  });
}
// 签收
export function claimTask(params: any) {
  return requestClient.post(Api.ClaimTask, params, { responseReturn: 'body' });
}
// 暂存
export function holdTask(params: any) {
  return requestClient.post(Api.HoldTask, params, { responseReturn: 'body' });
}
