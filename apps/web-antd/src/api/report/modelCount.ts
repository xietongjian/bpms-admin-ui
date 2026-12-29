import { requestClient } from '#/api/request';

enum Api {
  GetModelPagerModel = '/flow/report/model/getModelPagerModel',
}

export const getModelPagerModel = (params: any) => {
  // 调用方已组装 { query, entity }，这里仅按原项目转换部门树选择值
  const entity = params?.entity;
  if (
    entity?.deptId &&
    Array.isArray(entity.deptId) &&
    entity.deptId.length > 0
  ) {
    params.entity = { ...entity, deptId: entity.deptId[0].id };
  }
  return requestClient.post(Api.GetModelPagerModel, params);
};
