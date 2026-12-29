import { requestClient } from '#/api/request';
// import qs from 'qs';
import { doDownload } from '#/utils/domUtils';

enum Api {
  AllocationRoles = '/flow/org/personalRole/allocationRoles',
  CheckEntityExist = '/flow/org/personal/checkEntityExist',
  Delete = '/flow/org/personal/delete',
  DeletePersonalRole = '/flow/org/personalRole/deletePersonalRole',
  DownSystemDataImportTemplate = '/flow/base/systemDataImport/downSystemDataImportTemplate',
  GenerateCodeByType = '/flow/base/jobnum/generateCodeByType',
  GetByCodes = '/flow/org/personal/getByCodes',
  GetCurrUserSignatureImg = '/flow/org/personal/getCurrUserSignatureImg',
  GetPersonalDeptsByUserNo = '/flow/org/personalDept/getPersonalDeptsByUserNo',
  ImportPersonalExcelByData = '/flow/org/personal/importPersonalExcelByData',
  PersonalPageList = '/flow/org/personal/getPagerModel',
  PersonalPageListShowRows = '/flow/org/prodPersonal/getPagerModelShowRoles',
  ResetPassword = '/flow/org/personal/resetPassword',
  SaveOrUpdate = '/flow/org/personal/saveOrUpdate',
  SaveSignatureImg = '/flow/org/personal/saveSignatureImg',
  SetLeaderCode = '/flow/org/personal/setLeaderCode',
  SyncAllPersonal = '/flow/sync/personal/syncAllPersonal',
  SyncPersonalById = '/flow/sync/personal/syncPersonalById',
  SyncPersonalsByDeptId = '/flow/sync/personal/syncPersonalsByDeptId',
}

export const getPersonalPageList = (params: any) => {
  const { showRoles, ...entity } = params || {};
  const url = showRoles
    ? `${Api.PersonalPageListShowRows}?showRoles=${showRoles}`
    : Api.PersonalPageList;
  return requestClient.post(url, entity);
};

export const saveOrUpdate = (params?: any) =>
  requestClient.post(Api.SaveOrUpdate, params, { responseReturn: 'body' });

export const importPersonalExcelByData = (params: any) =>
  requestClient.post(Api.ImportPersonalExcelByData, params);

// 下载Excel - 人员导入模板
export const downloadPersonalExcelTemplate = (_params: any) => {
  // FIXME
  const downUrl =
    import.meta.env.VITE_GLOB_API_URL + Api.DownSystemDataImportTemplate;

  doDownload(downUrl);

  return Promise.resolve('success');
};

export const allocationRoles = (params: any) =>
  requestClient.post(
    `${Api.AllocationRoles}/${params.personalId}`,
    params.roles,
  );

export const deleteByIds = (params?: Array<string>) =>
  requestClient.post(Api.Delete, params);

export const deletePersonalRole = (params: any) =>
  requestClient.post(Api.DeletePersonalRole, params, {
    responseReturn: 'body',
  });

export const setLeaderCode = (params: any) =>
  requestClient.post(`${Api.SetLeaderCode}/${params.leaderCode}/${params.id}`);

export const checkEntityExist = (params?: any) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);

export const getByCodes = (params: Array<string>) =>
  requestClient.post(Api.GetByCodes, params);

export const getCurrUserSignatureImg = () =>
  requestClient.get(Api.GetCurrUserSignatureImg);

export const saveSignatureImg = (params: { signatureImg: string }) =>
  requestClient.post(Api.SaveSignatureImg, params, { responseReturn: 'body' });

export const syncPersonalById = (params: any) =>
  requestClient.post(
    `${Api.SyncPersonalById}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );

export const syncAllPersonal = () =>
  requestClient.post(Api.SyncAllPersonal, {}, { responseReturn: 'body' });

/** 同步部门下的人员（旧项目 syncPersonalsByDeptId） */
export const syncPersonalsByDeptId = (params: { deptId: string }) =>
  requestClient.post(
    `${Api.SyncPersonalsByDeptId}/${params.deptId}`,
    {},
    { responseReturn: 'body', timeout: 0 },
  );

/**
 * 重置人员密码，返回新密码
 */
export const resetPassword = (code: string) =>
  requestClient.post(
    `${Api.ResetPassword}/${code}`,
    {},
    { responseReturn: 'body' },
  );

/** 生成工号（旧项目 generateCodeByType） */
export const generateCodeByType = (type: string) =>
  requestClient.post(
    `${Api.GenerateCodeByType}/${type}`,
    {},
    { responseReturn: 'body' },
  );

/** 根据工号获取兼职部门（旧项目 getPersonalDeptsByUserNo） */
export const getPersonalDeptsByUserNo = (params: { userNo: string }) =>
  requestClient.get<any[]>(Api.GetPersonalDeptsByUserNo, { params });
