import { requestClient } from '#/api/request';

enum Api {
  CheckEntityExist = '/flow/base/app/checkEntityExist',
  Delete = '/flow/base/app/delete',
  GetAll = '/flow/base/app/getApps',
  GetAppDetail = '/flow/base/app/getAppDetail',
  PageList = '/flow/base/app/getPagerModel',
  RefreshSecretKey = '/flow/base/app/refreshSecretKey',
  RefreshCallbackSecretKey = '/flow/base/app/refreshCallbackSecretKey',
  SaveOrUpdate = '/flow/base/app/saveOrUpdate',
}

// 生成/重新生成回调密钥
export async function refreshCallbackSecretKey(id: string) {
  return requestClient.post<string>(`${Api.RefreshCallbackSecretKey}/${id}`);
}

/**
 * 查询所有应用
 * @param params
 */
export async function getAll(params?: any) {
  return requestClient.post(Api.GetAll, { ...params });
}

/**
 * 查询应用详情（列表密钥脱敏，编辑时单独获取完整密钥）
 */
export function getAppDetail(id: string) {
  return requestClient.post(`${Api.GetAppDetail}/${id}`, {});
}

/**
 * 批量删除应用
 * @param data
 */
export async function deleteByIds(data: Array<string>) {
  return requestClient.post(Api.Delete, data, { responseReturn: 'body' });
}

/**
 * 查询应用分页
 * @param params
 */
export async function getAppListByPage(params: any) {
  return requestClient.post(Api.PageList, params);
}

export async function saveOrUpdate(params: any) {
  return requestClient.post(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
}
export async function checkEntityExist(params: any) {
  return requestClient.post(Api.CheckEntityExist, params);
}

/**
 * 更新应用密钥
 * @param params
 */
export async function refreshSecretKey(params: string) {
  return requestClient.post(
    `${Api.RefreshSecretKey}/${params}`,
    {},
    { responseReturn: 'body' },
  );
}
