import { requestClient } from '#/api/request';

enum Api {
  PageList = '/flow/search/execution/getPagerModel',
}

function normalizeApprover(entity: Record<string, any>) {
  const approver = entity.approver;
  if (Array.isArray(approver) && approver.length > 0) {
    entity.approver = approver[0]?.label ?? approver[0]?.name ?? approver[0];
  }
  return entity;
}

/**
 * 流程实例查询（全局搜索-执行）
 */
export const getListByPage = (params?: Record<string, any>) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = normalizeApprover({ ...params });
  delete entity.pageNum;
  delete entity.pageSize;
  return requestClient.post<any>(Api.PageList, { entity, query });
};
