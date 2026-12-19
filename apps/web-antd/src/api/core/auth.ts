import { baseRequestClient, requestClient } from '#/api/request';

export namespace AuthApi {
  /** 登录接口参数 */
  export interface LoginParams {
    password?: string;
    username?: string;
  }

  /** 登录接口返回值 */
  export interface LoginResult {
    accessToken: string;
  }

  export interface RefreshTokenResult {
    data: string;
    status: number;
  }
}

/**
 * @description: getVerifyCode
 */
export function getVerifyCode() {
  return requestClient.get<any>(
    '/flow/verify/getVerifyCode',{});
}

/**
 * @description: getVerifyCaptcha
 */
export function getVerifyCaptcha() {
  return requestClient.get<any>(
    '/flow/verify/generate');
}

/**
 * 滚动验证码校验
 * @param data
 */
export function checkVerifyCaptcha(data: any) {
  return requestClient.post('/flow/verify/check', data, { responseReturn: "body" }).then((res) => {
    return { success: res?.code === '100' || res?.success === true };
  });
}



/**
 * 登录
 */
export async function loginApi(data: AuthApi.LoginParams) {
  return requestClient.post<AuthApi.LoginResult>('/login', data, {responseReturn: "body"})
      .then((res: any) => {
        const {success, msg, data} = res;
        if(success){
          return Promise.resolve(data);
        } else {
          return Promise.reject(msg);
        }
      });
}

/**
 * 刷新accessToken
 */
export async function refreshTokenApi() {
  return baseRequestClient.post<AuthApi.RefreshTokenResult>(
    '/auth/refresh',
    undefined,
    {
      withCredentials: true,
    },
  );
}

/**
 * 退出登录
 */
export async function logoutApi() {
  return baseRequestClient.post('/logout', undefined, {
    withCredentials: true,
  });
}

/**
 * 获取用户权限码
 */
export async function getAccessCodesApi() {
  return requestClient.get<string[]>('/flow/main/getPermissions').then(res => {
    const result = [];
    if(res){
      for(let key in res){
        let values = res[key];
        if(values){
          for(let item  in values){
            result.push(key+':'+item);
          }
        }
      }
    }

    return Promise.resolve(result);
  });
}
