import { requestClient } from '#/api/request';

enum Api {
  Delete = '/flow/base/motivateInfo/deleteById',
  PageList = '/flow/base/motivateInfo/getPagerModel',
  SaveOrUpdate = '/flow/base/motivateInfo/saveOrUpdate',
}

/**
 * 组装分页参数：后端要求 { query: { pageNum, pageSize }, entity }
 * 页面传入的是 vben 的 { pageIndex, pageSize, entity } 结构
 */
function buildPageParams(params: any) {
  const query = params?.query || {
    pageNum: (params?.pageIndex ?? params?.pageNum ?? 0) + 1,
    pageSize: params?.pageSize || 10,
  };
  const entity = { ...(params?.entity || params) };
  delete entity.pageIndex;
  delete entity.pageNum;
  delete entity.pageSize;
  delete entity.entity;
  delete entity.query;
  return { entity, query };
}

/**
 * 获取激励信息分页
 * @param params
 */
export async function getMotivateInfoPage(params: any) {
  return requestClient.post(Api.PageList, buildPageParams(params));
}

/**
 * 保存或更新激励信息
 * @param params
 */
export async function saveOrUpdateMotivateInfo(params: any) {
  return requestClient.post(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
}

/**
 * 删除激励信息
 * @param params
 */
export async function deleteMotivateInfo(params: { id: string }) {
  return requestClient.post(
    `${Api.Delete}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );
}
