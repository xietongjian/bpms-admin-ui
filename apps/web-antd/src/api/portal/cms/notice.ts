// import { humpToLine } from '@/utils';
import { Base64 } from 'js-base64';

import { requestClient } from '#/api/request';

enum Api {
  CheckEntityExist = '/flow/base/app/checkEntityExist',
  Delete = '/flow/portal/cms/notice/delete',
  GetFrontNoticePagerList = '/flow/portal/cms/notice/getFrontNoticePagerList',
  GetNoticeListByCount = '/flow/portal/cms/notice/getNoticeListByCount',
  GetNoticeById = '/flow/portal/cms/notice/getById',
  GetSigner = '/flow/portal/cms/notice/getSigner',
  Insert = '/flow/portal/cms/notice/insert',
  NoticeList = '/flow/portal/cms/notice/list',
  NoticePageList = '/flow/portal/cms/notice/getPagerModel',
  Publish = '/flow/portal/cms/notice/publish',
  Sync = '/flow/portal/cms/notice/sync',
  Update = '/flow/portal/cms/notice/update',
}

export const getAllNotice = (params: any) => {
  return requestClient.post(Api.NoticeList, params).then((res: any) => {
    return res;
  });
};

export const getNoticeById = (params: any) => {
  return requestClient.get(`${Api.GetNoticeById}/${params.id}`);
};
// 获取签发人
export const getSigner = (params: any) => {
  return requestClient.post(Api.GetSigner, params);
};

export const getNoticeListByPage = (params: any) => {
  return requestClient.post(Api.NoticePageList, params);
};

export const insert = (params: any) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.content = Base64.encode(params.content);
  return requestClient.post(Api.Insert, params, { responseReturn: 'body' });
};

export const update = (params: any) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.content = Base64.encode(params.content);
  return requestClient.post(Api.Update, params, { responseReturn: 'body' });
};

export const publish = (params: any) =>
  requestClient.put(`${Api.Publish}?id=${params.id}`, params, {
    responseReturn: 'body',
  });

export const checkEntityExist = (params: any) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);

export const deleteByIds = (params: Array<string>) =>
  requestClient.delete(Api.Delete, { data: params, responseReturn: 'body' });

export const SyncNotice = () => requestClient.post(Api.Sync);

export const getFrontNoticePagerList = (params: any) => {
  return requestClient.post(Api.GetFrontNoticePagerList, params);
};

/** 工作台公告列表（旧项目 getNoticeListByCount） */
export const getNoticeListByCount = (params: any) => {
  return requestClient.post(Api.GetNoticeListByCount, params);
};
