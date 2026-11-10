import { Base64 } from 'js-base64';

import { requestClient } from '#/api/request';

enum Api {
  CheckEntityExist = '/flow/base/app/checkEntityExist',
  Delete = '/flow/portal/cms/news/delete',
  GetFrontNewsPagerList = '/flow/portal/cms/news/getFrontNewsPagerList',
  GetNewsById = '/flow/portal/cms/news/getById',
  GetNewsDetailById = '/flow/portal/cms/news/getDetailById',
  GetNewsListByCount = '/flow/portal/cms/news/getNewsListByCount',
  GetPublishStatus = '/flow/portal/cms/news/getPublishStatus',
  Insert = '/flow/portal/cms/news/insert',
  NewsList = '/flow/portal/cms/news/list',
  NewsPageList = '/flow/portal/cms/news/getPagerModel',
  Publish = '/flow/portal/cms/news/publish',
  Update = '/flow/portal/cms/news/update',
}

export const getAllNews = (params) => {
  return requestClient.post(Api.NewsList, params).then((res: any) => {
    return res;
  });
};

export const getNewsById = (params) => {
  return requestClient
    .get(`${Api.GetNewsById}/${params.id}`)
    .then((res: any) => {
      return res;
    });
};

export const getNewsListByPage = (params) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = params || {};
  if (entity) {
    delete entity.pageNum;
    delete entity.pageSize;
  }
  const queryParam = { query, entity };
  return requestClient.post(Api.NewsPageList, params);
};

export const insert = (params) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.content = Base64.encode(params.content);
  return requestClient.post(Api.Insert, params);
};

export const publish = (params) =>
  requestClient.post(
    `${Api.Publish}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );

export const update = (params) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.content = Base64.encode(params.content);
  return requestClient.post(Api.Update, params);
};

export const checkEntityExist = (params) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);

export const deleteByIds = (params?: Array<string>) =>
  requestClient.post(Api.Delete, params, { responseReturn: 'body' });

export const getPublishStatus = () => requestClient.get(Api.GetPublishStatus);

/**
 * 按数量获取新闻列表（工作台轮播/动态使用）
 */
export const getNewsListByCount = (params: { count?: number }) => {
  return requestClient.post<any>(Api.GetNewsListByCount, params);
};

export const getNewsDetailById = (params: any) => {
  return requestClient.get(Api.GetNewsDetailById, { params });
};

export const getFrontNewsPagerList = (params: any) => {
  return requestClient.post(Api.GetFrontNewsPagerList, params);
};
