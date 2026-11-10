import { requestClient } from '#/api/request';

enum Api {
  BatchSaveByModel = '/flow/ai/personModelApply/batchSaveByModel',
  Delete = '/flow/ai/personModelApply/deleteById',
  DeleteByModelKey = '/flow/ai/personModelApply/deleteByModelKey',
  GetConfigByModelKey = '/flow/ai/personModelApply/getConfigByModelKey',
  Page = '/flow/ai/personModelApply/page',
  SaveOrUpdate = '/flow/ai/personModelApply/saveOrUpdate',
}

/**
 * 智能审批配置分页（按模型分组，返回各模型下配置的人员与组织）
 */
export const getPersonModelApplyPage = (params: any) => {
  const query = params
    ? { pageNum: params.pageNum, pageSize: params.pageSize }
    : {};
  const entity: Record<string, any> = { ...params };
  delete entity.pageNum;
  delete entity.pageSize;
  // 关键词按模型名称模糊匹配
  if (entity.keyword) {
    entity.modelName = entity.keyword;
    delete entity.keyword;
  }
  return requestClient.post<any>(Api.Page, { entity, query });
};

/**
 * 新增或更新单条智能审批关联
 */
export const saveOrUpdatePersonModelApply = (params: any) => {
  return requestClient.post<any>(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
};

/**
 * 根据编号删除智能审批关联
 */
export const deletePersonModelApply = (id: string) => {
  return requestClient.get<any>(`${Api.Delete}/${id}`);
};

/**
 * 按模板维度批量配置（覆盖式：后端先删除该模型已有配置再整体重建）
 */
export const batchSaveByModelPersonModelApply = (params: any) => {
  return requestClient.post<any>(Api.BatchSaveByModel, params, {
    responseReturn: 'body',
  });
};

/**
 * 根据模板（modelKey）查询已配置的人员与组织
 */
export const getPersonModelApplyConfigByModelKey = (modelKey: string) => {
  return requestClient.get<any>(Api.GetConfigByModelKey, {
    params: { modelKey },
  });
};

/**
 * 按模板（modelKey）删除该模板对应的全部智能审批配置
 */
export const deletePersonModelApplyByModelKey = (modelKey: string) => {
  return requestClient.post<any>(
    `${Api.DeleteByModelKey}/${modelKey}`,
    {},
    { responseReturn: 'body' },
  );
};
