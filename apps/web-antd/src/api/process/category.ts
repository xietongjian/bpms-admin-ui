import { requestClient } from '#/api/request';

enum Api {
  GetCategories = '/flow/base/category/getCategories',
  GetCategorysByLoginUser = '/flow/form/modelInfo/getCategorysByLoginUser',
}

export function getCategoriesList(params?: any) {
  // 后端 getCategories 要求 POST body 至少为 {}，无 body 会返回 400
  return requestClient.post(Api.GetCategories, params ?? {});
}

export function getCategorysByLoginUser(params?: any) {
  return requestClient.get(Api.GetCategorysByLoginUser, params);
}
