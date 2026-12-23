/* 公开分享页配置（生产可改，代码不改）
   ------------------------------------------------------------
   apiBase    生产环境读取公开快照的 Backend 基址。
               正式 API 域名 api.originlink.top 来自生产部署记录，是已确认地址。
   devApiBase 仅当页面在 localhost / 127.0.0.1 打开时生效，供本地 mock 预览。
               生产域名下被忽略，不会把请求打到本机。

   ★ 部署前提：Backend 的 GET /s/:token 必须对 www.originlink.top 开放 CORS
     （Access-Control-Allow-Origin: https://www.originlink.top）。
     本轮按边界不修改 Backend，此项列入待部署事项。 */
(function () {
  'use strict';
  window.__YUANXI_SHARE_CONFIG__ = {
    apiBase: 'https://api.originlink.top',
    devApiBase: 'http://127.0.0.1:8787'
  };
})();
