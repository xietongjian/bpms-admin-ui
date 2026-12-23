import { requestClient } from '#/api/request';

enum Api {
  FindHisProcessDefinitionPagerModel = '/flow/flowoperation/processdefinition/findHisProcessDefinitionPagerModel',
  ActivateProcessDefinition = '/flow/flowoperation/processdefinition/activateProcessDefinition',
  SuspendProcessDefinition = '/flow/flowoperation/processdefinition/suspendProcessDefinition',
  LoadXmlByProcessDefinitionId = '/flow/flowoperation/processdefinition/loadXmlByProcessDefinitionId',
  GetActivityFormItemDefs = '/flow/form/formInfoDef/getActivityFormItemDefsByProcDefIdAndActivityId',
  AddActivityFormItemDef = '/flow/form/formInfoDef/addActivityFormItemDef',
  DeleteActivityFormItemDef = '/flow/form/formInfoDef/deleteActivityFormItemDef',
}

// 查询节点的表单项权限配置（GET，参数放 query）
export const getActivityFormItemDefsByProcDefIdAndActivityId = (params: any) =>
  requestClient.get(Api.GetActivityFormItemDefs, { params });

// 新增/更新节点表单项权限（POST /addActivityFormItemDef/{procDefId}）
export const addActivityFormItemDef = (params: any) =>
  requestClient.post(
    `${Api.AddActivityFormItemDef}/${params.procDefId}`,
    params,
    {
      responseReturn: 'body',
    },
  );

// 删除节点表单项权限（恢复默认，POST /deleteActivityFormItemDef/{procDefId}）
export const deleteActivityFormItemDef = (params: any) =>
  requestClient.post(
    `${Api.DeleteActivityFormItemDef}/${params.procDefId}`,
    params,
    {
      responseReturn: 'body',
    },
  );

/**
 * 查询分页
 * @param params
 */
export const findHisProcessDefinitionPagerModel = (params: any) => {
  return requestClient.post(Api.FindHisProcessDefinitionPagerModel, params);
};

/**
 * 激活流程定义
 * @param params
 */
export const activateProcessDefinition = (params: any) =>
  requestClient.post(
    `${Api.ActivateProcessDefinition}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );

/**
 * 挂起流程定义
 * @param params
 */
export const suspendProcessDefinition = (params: any) =>
  requestClient.post(
    `${Api.SuspendProcessDefinition}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );

/**
 * 加载xml
 * @param params
 */
export const loadXmlByProcessDefinitionId = (params: any) =>
  requestClient.post(
    `${Api.LoadXmlByProcessDefinitionId}/${params.processDefinitionId}`,
    {},
  );
