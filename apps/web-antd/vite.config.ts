import { defineConfig } from '@vben/vite-config';
const targetBasePath = 'http://47.106.196.177:8888';
// const targetBasePath = 'http://localhost:8888';
// const targetBasePath = 'http://10.0.0.38:8888';
export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      server: {
        proxy: {
          '/flow/': {
            changeOrigin: true,
            // 前端路由 /flow/externalXxx 与后端接口前缀冲突，命中时交给 SPA 处理
            bypass(req) {
              const url = req.url || '';
              if (/^\/flow\/external(?:Api|Database|System)/.test(url)) {
                return '/index.html';
              }
              return undefined;
            },
            // rewrite: (path) => path.replace(/^\/api/, ''),
            // mock代理目标地址
            target: targetBasePath,
            ws: true,
          },
          '/dragon-api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/dragon-api/, ''),
            // mock代理目标地址
            target: targetBasePath,
            ws: true,
          },
        },
      },
    },
  };
});
