import { requestClient } from '#/api/request';
import { doDownload } from '#/utils/domUtils';
import { forEach, listToTree } from '#/utils/helper/treeHelper';

enum Api {
  DownloadFormCount = '/flow/form/customExcel/downloadData', // 导出表单数据
  DownloadFormCountByCode = '/flow/form/customExcel/downloadDataByCode', // 根据编码导出表单数据
  DownloadTaskProcessDetail = '/flow/report/count/downloadTaskProcessDetail', // 导出待办，已办
  GetCustomColumnsByFormCode = '/flow/form/customExcel/getCustomColumnsByCode', // 根据表单编码查询表单所有的列
  GetCustomColumnsByFormId = '/flow/form/customExcel/getCustomColumns', // 根据表单ID查询表单所有的列
  GetFormTree = '/flow/form/customExcel/getFormTree', // 查询分类+表单树
  GetPagerModelCustomData = '/flow/form/customExcel/getPagerModelCustomData', // 自定义表单报表数据列表
}

export const getFormTree = () => {
  const result = requestClient.get(Api.GetFormTree);

  return Promise.resolve(result).then((res: any) => {
    res.forEach((item) => {
      item.key = item.id;
      item.value = item.id;
      item.title = item.name;
      if (item.sourceType === '1') {
        item.disabled = true;
      }
    });
    const treeData = listToTree(res, {
      children: 'children',
      id: 'id',
      pid: 'pid',
    });
    forEach(
      treeData,
      (node) => {
        if (node.children.length === 0) {
          delete node.children;
        }
      },
      { children: 'children', id: 'id', pid: 'pid' },
    );
    return treeData;
  });
};

export const exportExcel = (params: any) => {
  if (params.userNo && params.userNo.length > 0) {
    params.userNo = params.userNo[0].code;
  }

  return requestClient.get(Api.DownloadFormCount, params, {
    responseReturn: 'body',
    responseType: 'blob',
  });
};

// 根据表单ID查询表单列
export const getCustomColumnsByFormId = (params: any) => {
  return requestClient.get(`${Api.GetCustomColumnsByFormId}/${params.formId}`);
};

// 根据表单编码查询表单列
export const getCustomColumnsByFormCode = (params: any) => {
  return requestClient.get(
    `${Api.GetCustomColumnsByFormCode}/${params.formCode}`,
  );
};

// 查询自定义表单报表数据列表（调用方已组装 { query, entity }）
export const getPagerModelCustomData = (params: any) => {
  return requestClient.post(Api.GetPagerModelCustomData, params);
};

// 下载Excel待办，已办 taskFinishFlag： true已办  false待办
export const downloadTaskProcessDetail = (params: any) => {
  const entity = { ...params };
  delete entity.pageNum;
  delete entity.pageSize;
  const search = new URLSearchParams();
  Object.entries(entity).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    search.append(
      key,
      typeof value === 'string' ? value : (JSON.stringify(value) ?? ''),
    );
  });

  const downUrl = `${
    import.meta.env.VITE_GLOB_API_URL + Api.DownloadTaskProcessDetail
  }?${search.toString()}`;

  doDownload(downUrl);

  return Promise.resolve('success');
};

export const exportExcelByCode = (params: any) => {
  if (params.userNo && params.userNo.length > 0) {
    params.userNo = params.userNo[0].code;
  }

  return requestClient.post(Api.DownloadFormCountByCode, params, {
    responseReturn: 'body',
    responseType: 'blob',
  });
};
