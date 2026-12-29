import { requestClient } from '#/api/request';

enum Api {
  PageList = '/flow/log/sysOperRecord/getPagerModel',
  Delete = '/flow/log/sysOperRecord/delete',
}

// 调用方已组装 { query, entity }，这里直接透传
export const getListByPage = (params: any) => {
  return requestClient.post(Api.PageList, params);
};

export const deleteByIds = (params: Array<string>) =>
  requestClient.post(Api.Delete, params);
