import { requestClient } from '#/api/request';
import { listToTree } from '#/utils/helper/treeHelper';
// import axios from 'axios';

enum Api {
  ApiInfoPageList = '/flow/simulate/apiInfo/getPagerModel',
  DeleteApiCategoryById = '/flow/simulate/apiCategory/delete',
  DeleteApiInfoById = '/flow/simulate/apiInfo/delete',
  GetApiCategoryListData = '/flow/simulate/apiCategory/getAll',
  GetApiInfoById = '/flow/simulate/apiInfo/getApiInfoById',
  GetApiInfoListData = '/flow/simulate/apiInfo/getAll',
  SaveOrUpdateApiCategory = '/flow/simulate/apiCategory/saveOrUpdate',
  SaveOrUpdateApiInfo = '/flow/simulate/apiInfo/saveOrUpdate',
}

export const apiTesting = async (params: any) => {
  const headers = {
    Accept: 'application/json, text/plain, */*',
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
    ...params.headers,
  };
  const reqConfig = {
    url: params.url,
    headers,
    method: params.method,
    data: params.requestBody,
    params: params.params,
    timeout: 30_000,
  };
  if (params.url.startsWith('http')) {
    // 外部地址（第三方接口）直接用 fetch，避免被项目 axios 拦截器处理
    const method = String(params.method || 'GET').toUpperCase();
    const body =
      method === 'GET' || method === 'HEAD'
        ? undefined
        : params.requestBody === undefined
          ? undefined
          : typeof params.requestBody === 'string'
            ? params.requestBody
            : JSON.stringify(params.requestBody);
    const response = await fetch(params.url, { body, headers, method });
    const text = await response.text();
    let data: any = text;
    try {
      data = JSON.parse(text);
    } catch {
      // 非 JSON 响应保持原文
    }
    return { data, status: response.status };
  }
  return requestClient.request(params.url, reqConfig);
};

export const getApiInfoListByPage = (params: any) => {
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

  return requestClient.post(Api.ApiInfoPageList, params);
};

export const getApiInfoTreeData = async (params?: any) => {
  const apiCategoryList = await getApiCategoryListData();
  const apiInfoList = await getApiInfoListData();

  apiCategoryList.forEach((item) => {
    item.title = item.name;
    item.type = 'category';
  });
  apiInfoList.forEach((item) => {
    item.pid = item.categoryId;
    item.title = item.name;
    item.type = 'api';
  });
  const result = [...apiCategoryList, ...apiInfoList];

  return result;
};

export const getApiCategoryListData = () => {
  return requestClient.post(Api.GetApiCategoryListData, {});
};

export const getApiInfoListData = () => {
  return requestClient.post(Api.GetApiInfoListData, {});
};

export const getApiCategoryTreeData = () => {
  return getApiCategoryListData().then((res) => {
    const treeData = listToTree(res);
    return treeData;
  });
};

export const saveOrUpdateApiInfo = (params: any) =>
  requestClient.post(Api.SaveOrUpdateApiInfo, params, {
    responseReturn: 'body',
  });

export const saveOrUpdateApiCategory = (params: any) =>
  requestClient.post(Api.SaveOrUpdateApiCategory, params, {
    responseReturn: 'body',
  });

export const deleteApiCategoryById = (id: any) =>
  requestClient.post(Api.DeleteApiCategoryById, [id], {
    responseReturn: 'body',
  });

export const deleteApiInfoById = (id: any) =>
  requestClient.post(Api.DeleteApiInfoById, [id], { responseReturn: 'body' });

export const getApiInfoById = (id: any) =>
  requestClient.post(Api.GetApiInfoById, { id }).then((res: any) => res);
