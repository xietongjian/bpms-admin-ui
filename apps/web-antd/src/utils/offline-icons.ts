import { addCollection } from '@vben/icons';

/**
 * 离线图标集注册。
 *
 * 项目内所有图标都通过 Iconify 渲染（clarity / ant-design / lucide 等前缀），
 * 默认会走 api.iconify.design 在线接口。为保证内网/离线环境可用，启动时把
 * 用到的图标集合注册到本地，避免外网请求超时导致图标空白。
 */
import antDesign from '@iconify/json/json/ant-design.json';
import bx from '@iconify/json/json/bx.json';
import carbon from '@iconify/json/json/carbon.json';
import clarity from '@iconify/json/json/clarity.json';
import fluentMdl2 from '@iconify/json/json/fluent-mdl2.json';
import ion from '@iconify/json/json/ion.json';
import lucide from '@iconify/json/json/lucide.json';
import mdi from '@iconify/json/json/mdi.json';
import ri from '@iconify/json/json/ri.json';

addCollection(antDesign);
addCollection(clarity);
addCollection(lucide);
addCollection(ion);
addCollection(carbon);
addCollection(bx);
addCollection(mdi);
// fluent-mdl2:world-clock 由 vben5 框架时区按钮内置使用
addCollection(fluentMdl2);
addCollection(ri);
