import { requestClient } from '#/api/request';

enum Api {
  GetInterfaceCategoryListData = '/flow/external/category/getAll',
  GetSystemAndCategoryListData = '/flow/external/category/getSystemCategoryList',
  SaveOrUpdateInterfaceCategory = '/flow/external/category/saveOrUpdate',
  DeleteInterfaceCategoryById = '/flow/external/category/deleteById/',

  GetInterfaceListData = '/flow/external/api/getPagerModel',
  SaveOrUpdateInterface = '/flow/external/api/save',
  GetInterfaceDetailsById = '/flow/bpmnDesigner/prod/api/getExternalApiById/',
  DeleteInterfaceById = '/flow/external/api/deleteById/',
  DeleteParamById = '/flow/external/api/deleteApiItemById/',

  GetTokenListData = '/flow/bpmnDesigner/prod/api/getBusinessTokenByType',
  ParseSqlToInputOutputParams = '/flow/external/dbInfo/buildInputOutput',
  SaveAndTestApi = '/flow/external/api/test/saveAndRunExternalApi',
}

/** 获取接口分类列表 */
export const getExternalApiCategoryList = () => {
  return requestClient.post(Api.GetInterfaceCategoryListData);
};

/** 获取系统 + 分类树列表 */
export const getSystemAndCategoryListData = () => {
  return requestClient.get(Api.GetSystemAndCategoryListData);
};

/** 保存/更新接口分类 */
export const saveOrUpdateExternalApiCategory = (params: any) => {
  return requestClient.post(Api.SaveOrUpdateInterfaceCategory, params, {
    responseReturn: 'body',
  });
};

/** 删除接口分类 */
export const deleteExternalApiCategory = (id: number | string) => {
  return requestClient.post(
    Api.DeleteInterfaceCategoryById + id,
    {},
    {
      responseReturn: 'body',
    },
  );
};

/** 接口分页列表 */
export const pagerExternalApi = (params: any) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = { ...params };
  delete entity.pageNum;
  delete entity.pageSize;
  return requestClient.post(Api.GetInterfaceListData, { entity, query });
};

/** 获取接口详情（原始响应体） */
export const getApiById = (id: number | string) => {
  return requestClient.get(Api.GetInterfaceDetailsById + id, {
    responseReturn: 'body',
  });
};

/** 保存/更新接口 */
export const saveOrUpdateExternalApi = (params: any) => {
  return requestClient.post(Api.SaveOrUpdateInterface, params, {
    responseReturn: 'body',
  });
};

/** 删除接口 */
export const deleteExternalApi = (id: number | string) => {
  return requestClient.post(
    Api.DeleteInterfaceById + id,
    {},
    {
      responseReturn: 'body',
    },
  );
};

/** 删除接口参数项 */
export const deleteParamById = (id: number | string) => {
  return requestClient.post(
    Api.DeleteParamById + id,
    {},
    {
      responseReturn: 'body',
    },
  );
};

/** 获取令牌列表 */
export const getBusinessTokenByType = (type: 'rest' | 'sc') => {
  return requestClient.get(`${Api.GetTokenListData}/${type}`);
};

/** 解析 SQL 为输入输出参数 */
export const parseSqlToInputOutput = (params: any) => {
  return requestClient.post(Api.ParseSqlToInputOutputParams, params, {
    responseReturn: 'body',
  });
};

/** 保存并测试接口 */
export const saveAndTestExternalApi = (params: any) => {
  return requestClient.post(Api.SaveAndTestApi, params, {
    responseReturn: 'body',
  });
};
