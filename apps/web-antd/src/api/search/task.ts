import { requestClient } from '#/api/request';

enum Api {
  PageList = '/flow/search/task/getPagerModel',
}

function normalizeAssignee(entity: Record<string, any>) {
  const assignee = entity.assignee;
  if (Array.isArray(assignee) && assignee.length > 0) {
    entity.assignee = assignee[0]?.label ?? assignee[0]?.name ?? assignee[0];
  }
  return entity;
}

/**
 * 任务查询（全局搜索-任务）
 */
export const getListByPage = (params?: Record<string, any>) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = normalizeAssignee({ ...params });
  delete entity.pageNum;
  delete entity.pageSize;
  return requestClient.post<any>(Api.PageList, { entity, query });
};
