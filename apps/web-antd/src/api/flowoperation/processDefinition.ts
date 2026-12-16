import { requestClient } from '#/api/request';

enum Api {
  FindHisProcessDefinitionPagerModel = '/flow/flowoperation/processdefinition/findHisProcessDefinitionPagerModel',
  ActivateProcessDefinition = '/flow/flowoperation/processdefinition/activateProcessDefinition',
  SuspendProcessDefinition = '/flow/flowoperation/processdefinition/suspendProcessDefinition',
  LoadXmlByProcessDefinitionId = '/flow/flowoperation/processdefinition/loadXmlByProcessDefinitionId',
  GetActivityFormItemDefs = '/flow/flowoperation/processdefinition/getActivityFormItemDefsByProcDefIdAndActivityId',
  AddActivityFormItemDef = '/flow/flowoperation/processdefinition/addActivityFormItemDef',
  DeleteActivityFormItemDef = '/flow/flowoperation/processdefinition/deleteActivityFormItemDef',
}

// 查询节点的表单项权限配置
export const getActivityFormItemDefsByProcDefIdAndActivityId = (params: any) =>
  requestClient.post<any>(Api.GetActivityFormItemDefs, params);

// 新增/更新节点表单项权限
export const addActivityFormItemDef = (params: any) =>
  requestClient.post<any>(Api.AddActivityFormItemDef, params, { responseReturn: 'body' });

// 删除节点表单项权限（恢复默认）
export const deleteActivityFormItemDef = (params: any) =>
  requestClient.post<any>(Api.DeleteActivityFormItemDef, params, { responseReturn: 'body' });

/**
 * 查询分页
 * @param params
 */
export const findHisProcessDefinitionPagerModel = (params: any) => {
  return requestClient.post<any>(Api.FindHisProcessDefinitionPagerModel, params);
};

/**
 * 激活流程定义
 * @param params
 */
export const activateProcessDefinition = (params: any) =>
  requestClient.post<any>(
    Api.ActivateProcessDefinition + '/' + params.id, {},
    { responseReturn: 'body' },
  );

/**
 * 挂起流程定义
 * @param params
 */
export const suspendProcessDefinition = (params: any) =>
  requestClient.post<any>(Api.SuspendProcessDefinition + '/' + params.id, {},
    { responseReturn: 'body' },
  );

/**
 * 加载xml
 * @param params
 */
export const loadXmlByProcessDefinitionId = (params: any) =>
  requestClient.post<any>(Api.LoadXmlByProcessDefinitionId + '/' + params.processDefinitionId, {});
