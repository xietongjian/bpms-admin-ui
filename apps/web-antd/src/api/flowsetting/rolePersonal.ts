import { requestClient } from '#/api/request';

enum Api {
  PageList = '/flow/org/companyRole/getRoles',
  GetRolesByCompanyId = '/flow/org/companyRole/getRolesByCompanyId',
  SaveOrUpdate = '/flow/org/roleScope/saveBatch',
  GetPersonalsByRoleIdAndOrgId = '/flow/org/roleScope/getPersonalsByRoleIdAndOrgId',
  AddPersonalRoles = '/flow/org/role/addPersonalRoles',
  Delete = '/flow/org/role/delete',
  DeleteById = '/flow/org/roleScope/deleteById',
  DeleteRolePersonal = '/flow/org/role/deleteRolePersonal',
  CheckEntityExist = '/flow/org/role/checkEntityExist',

  AllocationPersonals = '/flow/org/personalRole/allocationPersonals',

  GetDeptList = '/flow/matrix/companyDept/getDeptList',
  GetCompanyList = '/flow/matrix/companyDept/getCompanyList',
  // 保存矩阵角色里面的人员
  SaveOrUpdateRoleScope = '/flow/matrix/companyDept/saveOrUpdateRoleScope',
  // 同步部门矩阵角色人员到所有子部门
  BachSaveOrUpdateRoleScope = '/flow/matrix/companyDept/bachSaveOrUpdateRoleScope',
  // 删除矩阵角色里面的人员（与 DeleteById 同接口）

  GetMatrixPersonal = '/flow/matrix/companyDept/getRoleSocpesByOrgIdAndRoleId',
}

// 获取部门矩阵数据（平铺列表，由 VXE treeConfig.transform 组装树）
export const getDeptMatrixList = async (params: any = {}) => {
  return requestClient.post(Api.GetDeptList, params);
};

// 获取公司矩阵数据（平铺列表，由 VXE treeConfig.transform 组装树）
export const getCompanyMatrixList = async (params: any = {}) => {
  const query = { ...params };
  delete query.roleKeyword;
  return requestClient.post(Api.GetCompanyList, query);
};

export const getRoleListByPage = (params: any) => {
  return requestClient.post(Api.PageList, params);
};

// 通过组织获取该组织下的角色及角色下的人员数据
export const getRolesByCompanyId = (params: any) => {
  return requestClient.get(`${Api.GetRolesByCompanyId}/${params.companyId}`);
};

export const getPersonalsByRoleIdAndOrgId = (params: any) => {
  return requestClient.get(
    `${Api.GetPersonalsByRoleIdAndOrgId}/${params.orgId}/${params.roleId}`,
  );
};

export const getMatrixPersonal = (params: any) => {
  return requestClient.post(Api.GetMatrixPersonal, params);
};

export const saveOrUpdate = (params: any) =>
  requestClient.post(Api.SaveOrUpdate, params, { responseReturn: 'body' });

export const saveOrUpdateRoleScope = (params: any) =>
  requestClient.post(Api.SaveOrUpdateRoleScope, params, {
    responseReturn: 'body',
  });

export const bachSaveOrUpdateRoleScope = (params: any) =>
  requestClient.post(Api.BachSaveOrUpdateRoleScope, params, {
    responseReturn: 'body',
  });

export const addPersonalRoles = (params: any) =>
  requestClient.post(
    `${Api.AddPersonalRoles}/${params.roleId}`,
    params.personalList,
  );

/**
 * 给角色分配人员
 * @param params
 */
export const allocationPersonals = (params: any) =>
  requestClient.post(
    `${Api.AllocationPersonals}/${params.roleId}`,
    params.personalList,
  );

export const deleteByIds = (params?: Array<string>) =>
  requestClient.post(Api.Delete, params);

export const deleteById = (id: string) =>
  requestClient.post(`${Api.DeleteById}/${id}`, {}, { responseReturn: 'body' });

export const deleteMatrixPersonalById = (params: any) =>
  requestClient.post(
    `${Api.DeleteById}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );

export const deleteRolePersonal = (params: any) =>
  requestClient.post(`${Api.DeleteRolePersonal}/${params.id}`);

export const checkEntityExist = (params: any) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);
