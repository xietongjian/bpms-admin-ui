import { baseRequestClient } from '#/api/request';

/**
 * 通过 modelKey 获取流程模型的 BPMN XML。
 * 对应旧项目 src/api/bpm/viewXml.ts 的 GET /viewXml/bpmn/{modelKey}，
 * 供免登录公开流程图预览页使用。
 */
export async function getBpmnXmlByModelKey(modelKey: string): Promise<string> {
  // baseRequestClient 未挂载响应拦截器，返回的是 AxiosResponse，其 data 才是接口响应体
  const response = await baseRequestClient.get(
    `/viewXml/bpmn/${encodeURIComponent(modelKey)}`,
  );
  let body: any = response?.data ?? response;

  // 后端 ViewXmlController 返回 ReturnVo<String>：{ code:'100', msg:'OK', data: xml }
  if (body && typeof body === 'object' && typeof body.data === 'string') {
    body = body.data;
  }
  if (typeof body === 'string') {
    return body;
  }
  if (body && typeof body === 'object' && typeof body.modelXml === 'string') {
    return body.modelXml;
  }
  return '';
}
