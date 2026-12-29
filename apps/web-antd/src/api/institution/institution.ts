import { requestClient } from '#/api/request';
import { processTreeNodes } from '#/utils/helper/treeHelper';

enum Api {
  GetClassificationList = '/flow/bpmbasic/institutioncat/list',
  SaveAndUpdateClassification = '/flow/bpmbasic/institutioncat/saveOrUpdate',
  DeleteClassification = '/flow/bpmbasic/institutioncat/deleteById',

  GetInstitutionTree = '/flow/bpmbasic/institutioncat/getLeftTrees',
  GetInstitutionTableData = '/flow/bpmbasic/institutioninfo/getPagerModel',
  GetInstitutionOptions = '/flow/bpmbasic/institutioninfo/options',
  SaveAndUpdateInstitution = '/flow/bpmbasic/institutioninfo/saveOrUpdate',
  DeleteInstitution = '/flow/bpmbasic/institutioninfo/deleteById',
  UploadInstitutionFile = '/flow/bpmbasic/institutioninfo/upload',
  DownloadInstitutionFile = '/flow/bpmbasic/institutioninfo/file/download',
}

// 制度分类列表
export const getInstitutionClassification = async (params: any) => {
  return await requestClient.get(Api.GetClassificationList, params);
  // return processTreeNodes(res, 'pid', false);
};

// 制度分类添加或修改
export const saveOrUpdateClassification = (params: any) => {
  return requestClient.post(Api.SaveAndUpdateClassification, params, {
    responseReturn: 'body',
  });
};

// 制度分类删除
export const deleteClassificationById = (id: string) => {
  return requestClient.post(`${Api.DeleteClassification}/${id}`);
};

// 制度管理树
export const getInstitutionTree = async () => {
  const res = await requestClient.get(Api.GetInstitutionTree);
  return processTreeNodes(res, 'parentId', false);
};

// 制度管理详细列表
export const getInstitutionTableData = async (params: any) => {
  const query = {
    pageNum: params?.pageNum,
    pageSize: params?.pageSize,
  };
  const entity = { ...params };
  delete entity.pageNum;
  delete entity.pageSize;
  const { rows = [], total } = await requestClient.post(
    Api.GetInstitutionTableData,
    { query, entity },
  );
  for (const row of rows) {
    row.positionRangeData = JSON.parse(row.positionRange || '[]');
    row.deptRangeData = JSON.parse(row.deptRange || '[]');
  }
  return { rows, total };
};

// 可关联制度轻量选项（仅生效中、按权限过滤）
const institutionOptionCache = new Map<string, { at: number; data: any[] }>();
const institutionOptionPending = new Map<string, Promise<any[]>>();
const INSTITUTION_OPTION_CACHE_TTL = 60 * 1000;

export const getInstitutionOptions = async (
  keyword?: string,
  categoryId?: string,
  force = false,
) => {
  const keywordText = (keyword || '').trim();
  const categoryText = (categoryId || '').trim();
  const key = `${categoryText}|${keywordText}`;
  const cached = institutionOptionCache.get(key);
  if (
    !force &&
    cached &&
    Date.now() - cached.at < INSTITUTION_OPTION_CACHE_TTL
  ) {
    return cached.data;
  }
  const pending = institutionOptionPending.get(key);
  if (pending) return pending;
  const request = (async () => {
    try {
      const params: Record<string, string> = {};
      if (keywordText) params.keyword = keywordText;
      if (categoryText) params.categoryId = categoryText;
      const res: any = await requestClient.get(
        Api.GetInstitutionOptions,
        Object.keys(params).length > 0 ? { params } : undefined,
      );
      const payload = res?.data ?? res;
      let list: any[] = [];
      if (Array.isArray(payload)) {
        list = payload;
      } else if (Array.isArray(payload?.data)) {
        list = payload.data;
      }
      institutionOptionCache.set(key, { at: Date.now(), data: list });
      return list;
    } finally {
      institutionOptionPending.delete(key);
    }
  })();
  institutionOptionPending.set(key, request);
  return request;
};

// 制度管理添加和修改
export const saveOrUpdateInstitution = async (params: any) => {
  return await requestClient.post(Api.SaveAndUpdateInstitution, params, {
    responseReturn: 'body',
  });
};

// 制度管理详细列表
export const deleteInstitutionById = async (id: any) => {
  return await requestClient.post(`${Api.DeleteInstitution}/${id}`);
};

//
export const uploadInstitutionFile = async (data: any) => {
  return requestClient.uploadFile(Api.UploadInstitutionFile, data, {
    responseReturn: 'body',
  });
};

export const downloadInstitutionFile = (fileId: string) =>
  requestClient.get(`${Api.DownloadInstitutionFile}/${fileId}`, {
    responseReturn: 'raw',
    responseType: 'blob',
  });
