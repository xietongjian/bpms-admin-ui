import { requestClient } from '#/api/request';

enum Api {
  LoginLogPageList = '/flow/privilege/loginLog/getPagerModel',
  SaveOrUpdate = '/flow/privilege/loginLog/saveOrUpdate',
  Delete = '/flow/privilege/loginLog/delete',
}

// 调用方已组装 { query, entity }，这里直接透传
export const getLoginLogListByPage = (params: any) => {
  return requestClient.post(Api.LoginLogPageList, params);
};

export const saveOrUpdate = (params: any) =>
  requestClient.post(Api.SaveOrUpdate, params);

export const deleteByIds = (params: Array<string>) =>
  requestClient.post(Api.Delete, params, { responseReturn: 'body' });
