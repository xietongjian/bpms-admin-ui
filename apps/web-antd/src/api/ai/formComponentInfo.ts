import { requestClient } from '#/api/request';

enum Api {
  DeleteById = '/flow/ai/formComponentInfo/deleteById',
  GetById = '/flow/ai/formComponentInfo/getById',
  PageList = '/flow/ai/formComponentInfo/page',
  SaveOrUpdate = '/flow/ai/formComponentInfo/saveOrUpdate',
}

/**
 * 分页查询表单组件信息（调用方已组装 { query, entity }）
 */
export const getFormComponentInfoPage = (params: any) => {
  return requestClient.post(Api.PageList, params);
};

/**
 * 根据 ID 查询表单组件信息
 */
export const getFormComponentInfoById = (id: string) => {
  return requestClient.get(`${Api.GetById}/${id}`);
};

/**
 * 保存或更新表单组件信息
 */
export const saveOrUpdateFormComponentInfo = (params: any) => {
  return requestClient.post(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
};

/**
 * 根据 ID 删除表单组件信息
 */
export const deleteFormComponentInfoById = (id: string) => {
  return requestClient.post(
    `${Api.DeleteById}/${id}`,
    {},
    { responseReturn: 'body' },
  );
};
