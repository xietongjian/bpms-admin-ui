import { Base64 } from 'js-base64';

import { requestClient } from '#/api/request';
import { listToTree } from '#/utils/helper/treeHelper';

enum Api {
  GetFormCategoryListData = '/flow/form/category/getCategories',
  GetFormTemplateList = '/flow/form/template/getPagerModel',
  SaveOrUpdate = '/flow/form/template/saveOrUpdate',
  Delete = '/flow/form/template/delete',
  CheckEntityExist = '/flow/form/template/checkEntityExist',
  CheckTemplateCategoryEntityExist = '/flow/form/category/checkEntityExist',
  UpdateStatusById = '/flow/form/template/updateStatusById',
  GetFormTemplateById = '/flow/form/template/getById',

  SaveOrUpdateFormCategory = '/flow/form/category/saveOrUpdate',
  DeleteFormCategoryById = '/flow/form/category/delete',
}

export const getFormCategoryListData = () => {
  return requestClient.post(Api.GetFormCategoryListData, {});
};

export const getFormCategoryTreeData = () => {
  return getFormCategoryListData().then((res) => {
    const treeData = listToTree(res);
    return treeData;
  });
};

// 调用方已组装 { query, entity }，这里直接透传
export const getFormTemplateList = (params: any) => {
  return requestClient.post(Api.GetFormTemplateList, params);
};

export const saveOrUpdate = (params: any) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.formJson = Base64.encode(params.formJson);
  return requestClient.post(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
};

export const checkEntityExist = (params: any) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);

export const checkTemplateCategoryEntityExist = (params: any) =>
  requestClient.post<boolean>(Api.CheckTemplateCategoryEntityExist, params);

export const deleteById = (params: Array<string>) =>
  requestClient.post(Api.Delete, params);

export const updateStatusById = (id: string, status: string) =>
  requestClient.post(Api.UpdateStatusById, { id, status });

export const getFormTemplateById = (id: string) =>
  requestClient.get(`${Api.GetFormTemplateById}/${id}`);

export const saveOrUpdateFormCategory = (params: any) =>
  requestClient.post(Api.SaveOrUpdateFormCategory, params, {
    responseReturn: 'body',
  });

export const deleteFormCategoryById = (id: any) =>
  requestClient.post(Api.DeleteFormCategoryById, [id], {
    responseReturn: 'body',
  });
