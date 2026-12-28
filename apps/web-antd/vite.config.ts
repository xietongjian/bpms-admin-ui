import { defineConfig } from '@vben/vite-config';
const targetBasePath = 'http://47.106.196.177:8888';
// const targetBasePath = 'http://localhost:8888';
// const targetBasePath = 'http://10.0.0.38:8888';
export default defineConfig(async () => {
  return {
    // ant-design-vue 的组件样式是运行时 CSS-in-JS 注入（非静态 css 文件），
    // 共享的 loadApplicationPlugins 已为所有应用注册 viteCssLayerPlugin
    // （包 vxe / tippy 等静态第三方样式），但包不住这些运行时样式；
    // 详见 theme.css 层序注释与 adapter/component 中 InputNumber 的说明。
    application: {},
    vite: {
      optimizeDeps: {
        include: [
          '@logicflow/core',
          '@logicflow/extension',
          '@dragon-x/bpmn-viewer',
        ],
      },
      resolve: {
        dedupe: ['vue-router'],
      },
      server: {
        port: Number(process.env.VITE_PORT || 5666),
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
