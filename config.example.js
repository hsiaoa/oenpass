// 配置檔案範例
// 使用方式：
// 1. 複製此檔案為 config.js
// 2. 填入實際的 API 資訊
// 3. 確保 config.js 已加入 .gitignore

const CONFIG = {
  // API 端點
  API_URL: 'https://your-api-endpoint.com',
  
  // Bearer Token（請勿提交到版本控制）
  BEARER_TOKEN: 'your_bearer_token_here',
  
  // VC UID
  VC_UID: 'your_vc_uid_here',
};

// 匯出配置（如果使用模組系統）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}

// 全域變數（用於瀏覽器環境）
if (typeof window !== 'undefined') {
  window.APP_CONFIG = CONFIG;
}
