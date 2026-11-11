import { requestClient } from '#/api/request';

enum Api {
  GetAllExternalApi = '/flow/external/api/getAll',
  PagerExternalApi = '/flow/external/api/getPagerModel',
  DeleteExternalApiById = '/flow/external/api/deleteById/',
  SaveOrUpdateExternalApi = '/flow/external/api/saveOrUpdate',
  GetApiById = '/flow/external/api/getById/',
  GetCategoryList = '/flow/external/category/getAll',
  SaveOrUpdateCategory = '/flow/external/category/saveOrUpdate',
  DeleteCategoryById = '/flow/external/category/deleteById/',
  TestApi = '/flow/external/api/test/saveAndRunExternalApi',
}

export const getAllExternalApi = () => {
  return requestClient.post(Api.GetAllExternalApi);
};

export const pagerExternalApi = (params: any) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = { ...(params || {}) };
  delete entity.pageNum;
  delete entity.pageSize;
  return requestClient.post(Api.PagerExternalApi, { entity, query });
};

export const deleteExternalApi = (id: number) => {
  return requestClient.post(Api.DeleteExternalApiById + id, {});
};

export const saveOrUpdateExternalApi = (params: any) => {
  return requestClient.post(Api.SaveOrUpdateExternalApi, params);
};

export const getApiById = (id: number) => {
  return requestClient.post(Api.GetApiById + id);
};

/** 接口分类列表 */
export const getExternalApiCategoryList = () => {
  return requestClient.post(Api.GetCategoryList);
};

/** 保存/更新接口分类 */
export const saveOrUpdateExternalApiCategory = (params: any) => {
  return requestClient.post(Api.SaveOrUpdateCategory, params);
};

/** 删除接口分类 */
export const deleteExternalApiCategory = (id: number) => {
  return requestClient.post(Api.DeleteCategoryById + id, {});
};

/** 保存并测试接口 */
export const saveAndTestExternalApi = (params: any) => {
  return requestClient.post(Api.TestApi, params);
};