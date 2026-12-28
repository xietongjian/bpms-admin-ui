import { requestClient } from '#/api/request';

enum Api {
  Upload = '/flow/bpm/nodeAttachment/upload',
  Preview = '/flow/bpm/nodeAttachment/preview',
  Download = '/flow/bpm/nodeAttachment/download',
}

export interface NodeAttachmentUploadResult {
  fileId: string;
  fileName: string;
  fileSize?: number;
  fileExt?: string;
  uploadTime?: string;
  uploader?: string;
}

export interface NodeAttachmentPreviewResult {
  url?: string;
  fileName?: string;
  fileExt?: string;
  previewMode?: string;
  process?: string;
}

export const uploadNodeAttachment = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res: any = await requestClient.post<any>(Api.Upload, formData, {
    headers: { 'Content-Type': 'multipart/form-data;charset=UTF-8' },
  });
  return (res?.fileId ? res : res?.data || res) as NodeAttachmentUploadResult;
};

export const getNodeAttachmentPreviewUrl = (fileId: string) =>
  requestClient.get<NodeAttachmentPreviewResult>(`${Api.Preview}/${fileId}`);

export const downloadNodeAttachmentFile = async (fileId: string) => {
  const res: any = await requestClient.get<any>(`${Api.Download}/${fileId}`, {
    responseType: 'blob',
    responseReturn: 'raw',
    timeout: 1_800_000,
  });
  const blob = res?.data;
  const contentType = String(res?.headers?.['content-type'] || blob?.type || '');
  if (blob instanceof Blob && contentType.includes('application/json')) {
    const text = await blob.text();
    let msg = '文件下载失败';
    try {
      const json = JSON.parse(text);
      msg = json?.msg || json?.message || msg;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res;
};
