import { requestClient } from '#/api/request';

enum Api {
  GetAllExternalSystem = '/flow/external/system/getAll',
  PagerExternalSystem = '/flow/external/system/getPagerModel',
  DeleteExternalSystemById = '/flow/external/system/deleteById/',
  SaveOrUpdateExternalSystem = '/flow/external/system/saveOrUpdate',
  GetSystemDetailsById = '/flow/external/system/getById/',
}

export function getAllExternalSystem() {
  return requestClient.post(Api.GetAllExternalSystem);
}

export function pagerExternalSystem(params: any) {
  return requestClient.post(Api.PagerExternalSystem, params);
}

export function deleteExternalSystemById(id: number) {
  return requestClient.post(Api.DeleteExternalSystemById + id, {});
}

export function saveOrUpdateExternalSystem(params: any) {
  return requestClient.post(Api.SaveOrUpdateExternalSystem, params, {
    responseReturn: 'body',
  });
}

export function getSystemDetailsById(id: number) {
  return requestClient.post(Api.GetSystemDetailsById + id);
}
