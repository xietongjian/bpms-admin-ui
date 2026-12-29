import { requestClient } from '#/api/request';
import { formatToDate } from '#/utils/dateUtil';
import { downloadByData } from '#/utils/file/download';

enum Api {
  DownloadApi = '/flow/api/public/downloadFile',
  DownloadFileBatch = '/flow/api/public/downloadFileBatch',
  DownloadZipByFileList = '/flow/api/public/downloadZipByFileList',
}

export function downloadFile(params: any) {
  return requestClient
    .get(Api.DownloadApi, {
      params,
      responseType: 'blob',
      responseReturn: 'body',
    })
    .then((res) => {
      downloadByData(res, params.name);
      return true;
    });
}

/**
 * 批量下载附件（与原项目一致：有文件 id 时批量下载，否则按文件列表打包）
 */
export function downloadFileBatch(fileInfoList: any[]) {
  if (!fileInfoList?.length) return Promise.resolve(false);
  const ids = fileInfoList.map((item) => item?.id ?? item).filter(Boolean);
  const url =
    ids.length > 0 ? Api.DownloadFileBatch : Api.DownloadZipByFileList;
  const requestParams = ids.length > 0 ? ids : fileInfoList;
  return requestClient
    .post(url, requestParams, {
      responseType: 'blob',
      responseReturn: 'body',
      timeout: 1800 * 1000,
    })
    .then((res) => {
      const dateStr = formatToDate(new Date(), 'YYYYMMDDHHmmss');
      downloadByData(res, `批量下载-${dateStr}.zip`);
      return true;
    });
}
