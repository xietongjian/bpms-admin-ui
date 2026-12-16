import { requestClient } from '#/api/request';

enum Api {
  GenerateForm = '/flow/ai/form/generateFormInfo',
}

export interface GenerateFormParams {
  content: string;
  threadId?: string;
  file?: File;
  /** 当前表单 JSON（多轮调整时回传，让智能体在此基础上修改） */
  formJson?: string;
}

/**
 * 通过自然语言生成表单结构，返回表单 JSON（{list, config}）
 */
export async function generateForm(
  params: GenerateFormParams,
  options?: { signal?: AbortSignal },
) {
  const formData = new FormData();
  formData.append('content', params.content);
  if (params.threadId) {
    formData.append('threadId', params.threadId);
  }
  if (params.file) {
    formData.append('file', params.file);
  }
  if (params.formJson) {
    formData.append('formJson', params.formJson);
  }
  return requestClient.post<any>(Api.GenerateForm, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    signal: options?.signal,
    responseReturn: 'body',
  });
}
