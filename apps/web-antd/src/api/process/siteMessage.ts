import { requestClient } from '#/api/request';

enum Api {
  CountOnSiteMessage = '/flow/message/onSiteMessage/countOnSiteMessage',
  UpdateOnSiteMessageStatus = '/flow/message/onSiteMessage/updateOnSiteMessageStatus',
  PagerModelOnSiteMessage = '/flow/message/onSiteMessage/pagerModelOnSiteMessage',
  // /api/flow/query/pagerModelOnSiteMessage
}

export function updateOnSiteMessageStatus(params: any) {
  return requestClient.post(`${Api.UpdateOnSiteMessageStatus}/${params.id}`);
}

// 调用方已组装 { query, entity }，这里直接透传，不再重复组装
export function pagerModelOnSiteMessage(params: any) {
  return requestClient.post(Api.PagerModelOnSiteMessage, params);
}

export function countOnSiteMessage(params: any) {
  return requestClient.post(Api.CountOnSiteMessage, params);
}
