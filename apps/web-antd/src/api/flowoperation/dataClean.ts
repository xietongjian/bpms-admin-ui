import { requestClient } from '#/api/request';

enum Api {
  CleanByModelKeys = '/flow/flowoperation/clear/deleteDatasByModelKey',
  SyncModel = '/flow/migrate/deModel',
  CleanByBizKeys = '/flow/flowoperation/clear/deleteDataByBusinessKey',
  CleanByProcInstIds = '/flow/flowoperation/clear/deleteDataByProcInstId',
  DeleteModelByModelKey = '/flow/flowoperation/clear/deleteModelByModelKey',
  UpdateApplyingTaskAssignee = '/flow/operate/updateApplyingTaskAssignee',
}

/**
 * 批量变更在途任务审批人
 */
export const updateApplyingTaskAssignee = (params: {
  oldAssignee: string;
  newAssignee: string;
}) => {
  return requestClient.post(
    `${Api.UpdateApplyingTaskAssignee}/${params.oldAssignee}/${params.newAssignee}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 根据modelKey进行清理 - modelKeys
 */
export const cleanByModelKeys = (params: any) => {
  return requestClient.post(
    `${Api.CleanByModelKeys}/${params.modelKeys}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 同步模型
 * @param params
 */
export const syncModel = (params: any) => {
  return requestClient.post(
    `${Api.SyncModel}/${params.modelType}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 根据bizKey进行清理 - bizKeys
 */
export const cleanByBizKeys = (params: any) => {
  return requestClient.post(
    `${Api.CleanByBizKeys}/${params.bizKeys}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 根据procInstId进行清理 - procInstIds
 */
export const cleanByProcInstIds = (params: any) => {
  return requestClient.post(
    `${Api.CleanByProcInstIds}/${params.procInstIds}`,
    {},
    { responseReturn: 'body' },
  );
};

/**
 * 根据modelKey删除模板
 */
export const deleteModelByModelKey = (params: any) => {
  return requestClient.post(
    `${Api.DeleteModelByModelKey}/${params.modelKey}`,
    {},
    { responseReturn: 'body' },
  );
};
