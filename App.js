/* eslint-env browser */
/* global MockDataGenerator, DOMPurify */

// API 設定
// 優先使用 config.js 的設定，如果不存在則使用預設值
const API_URL = (typeof window !== 'undefined' && window.APP_CONFIG) 
  ? window.APP_CONFIG.API_URL 
  : 'API_URL';
const BEARER_TOKEN = (typeof window !== 'undefined' && window.APP_CONFIG) 
  ? window.APP_CONFIG.BEARER_TOKEN 
  : 'API_TOKEN';
const VC_UID = (typeof window !== 'undefined' && window.APP_CONFIG) 
  ? window.APP_CONFIG.VC_UID 
  : 'VC_UID';

// 全域變數f
let currentTransactionId = null;
let currentVerificationId = null;
let currentMockData = null; // 儲存當前的假資料

// 通用 API 呼叫函數
async function callAPI(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${BEARER_TOKEN}`,
        ...options.headers,
      },
    });

    const data = await response.json();
    const result = data.data || data;

    return {
      ok: response.ok,
      status: response.status,
      data: result,
      raw: data,
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message,
    };
  }
}



// 顯示結果（使用安全的 DOM 操作，避免 innerHTML XSS）
function showResult(elementId, message, type = 'info') {
  const element = document.getElementById(elementId);
  
  // 驗證 type 參數（防止 XSS）
  const allowedTypes = ['info', 'success', 'error'];
  const safeType = allowedTypes.includes(type) ? type : 'info';
  
  // 清空現有內容
  element.textContent = '';
  
  // 使用 DOM API 安全地建立元素
  const resultDiv = document.createElement('div');
  resultDiv.className = `result ${safeType}`;
  
  // 如果 DOMPurify 可用，使用它來清理 HTML
  if (typeof DOMPurify !== 'undefined') {
    resultDiv.innerHTML = DOMPurify.sanitize(message, {
      ALLOWED_TAGS: ['strong', 'br', 'pre', 'p', 'div'],
      ALLOWED_ATTR: ['style', 'class']
    });
  } else {
    // 降級方案：只使用純文字
    resultDiv.textContent = message.replace(/<[^>]*>/g, '');
  }
  
  element.appendChild(resultDiv);
  element.style.display = 'block';
}

// 驗證 URL 是否安全（移除 data: 協議以提升安全性）
function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    // 只允許 http 和 https 協議
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

// 驗證 data URI 是否為安全的圖片格式
function isSafeDataUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  // 只允許 base64 編碼的圖片
  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(url);
}

// 顯示 QR Code（使用安全的 DOM API，完全避免 innerHTML）
function showQRCode(elementId, qrCodeData, deepLink) {
  const element = document.getElementById(elementId);
  
  // 驗證 URL 安全性（防止 XSS）
  // 允許 http/https URL 或安全的 data URI（base64 圖片）
  let safeQrCodeData = '';
  if (isSafeUrl(qrCodeData)) {
    safeQrCodeData = qrCodeData;
  } else if (isSafeDataUrl(qrCodeData)) {
    safeQrCodeData = qrCodeData;
  }
  
  // Deep Link 只允許 http/https
  const safeDeepLink = isSafeUrl(deepLink) ? deepLink : '#';
  
  // 清空現有內容
  element.textContent = '';
  
  // 使用 DOM API 安全地建立元素（避免 XSS）
  const title = document.createElement('h3');
  title.textContent = '📱 請掃描此 QR Code';
  
  const img = document.createElement('img');
  img.src = safeQrCodeData;
  img.alt = 'QR Code';
  // 加入錯誤處理
  img.onerror = function handleImageError() {
    this.style.display = 'none';
    const errorMsg = document.createElement('p');
    errorMsg.textContent = '⚠️ QR Code 載入失敗';
    errorMsg.style.color = '#dc3545';
    this.parentNode.insertBefore(errorMsg, this.nextSibling);
  };
  
  const paragraph = document.createElement('p');
  paragraph.style.marginTop = '15px';
  paragraph.style.fontSize = '14px';
  paragraph.style.color = '#666';
  
  const text = document.createTextNode('或點擊 ');
  
  const link = document.createElement('a');
  link.href = safeDeepLink;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.color = '#667eea';
  link.textContent = 'Deep Link';
  
  const text2 = document.createTextNode(' 開啟 APP');
  
  paragraph.appendChild(text);
  paragraph.appendChild(link);
  paragraph.appendChild(text2);
  
  element.appendChild(title);
  element.appendChild(img);
  element.appendChild(paragraph);
  element.style.display = 'block';
}

// 更新步驟狀態
function updateStep(stepNumber) {
  for (let i = 1; i <= 5; i += 1) {
    const step = document.getElementById(`step${i}`);
    if (i < stepNumber) {
      step.className = 'step completed';
    } else if (i === stepNumber) {
      step.className = 'step active';
    } else {
      step.className = 'step';
    }
  }
}

// 產生 UUID v4 (使用安全的隨機數產生器)
function generateUUID() {
  // 優先使用瀏覽器原生的 crypto.randomUUID()
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // 降級方案：使用 crypto.getRandomValues()
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const array = new Uint8Array(1);
      crypto.getRandomValues(array);
      const r = array[0] % 16;
      const v = c === 'x' ? r : ((r & 0x3) | 0x8);
      return v.toString(16);
    });
  }
  
  // 最後降級方案（僅用於不支援 crypto 的舊瀏覽器）
  console.warn('使用不安全的隨機數產生器，建議升級瀏覽器');
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : ((r & 0x3) | 0x8);
    return v.toString(16);
  });
}

// 步驟 1: 發行憑證
window.issueCredential = async function issueCredential() {
  const button = event.target;
  button.disabled = true;
  button.textContent = '發行中...';

  const credentialType = document.getElementById('credentialType').value;

  // 使用假資料產生器產生隨機測試資料
  if (!currentMockData) {
    currentMockData = MockDataGenerator.generateMockData(credentialType);
  }

  // 固定的 5 個欄位（會傳給外部 API）
  const requestBody = {
    vcUid: VC_UID,
    fields: [
      {
        ename: 'uid',
        content: document.getElementById('uid').value,
      },
      {
        ename: 'issuer',
        content: document.getElementById('issuer').value,
      },
      {
        ename: 'type',
        content: document.getElementById('type').value,
      },
      {
        ename: 'version',
        content: document.getElementById('version').value,
      },
      {
        ename: 'dataSyncUrl',
        content: document.getElementById('dataSyncUrl').value,
      },
    ],
    // 額外的自訂欄位（只儲存在 DynamoDB，不傳給外部 API）
    extraFields: {
      credentialType,
      ...currentMockData,
    },
  };

  const result = await callAPI(`${API_URL}/digital-wallet/issuer/credentials/qrcode`, {
    method: 'POST',
    body: JSON.stringify(requestBody),
  });

  button.disabled = false;
  button.textContent = '🚀 發行憑證';

  if (result.ok && result.data.transactionId) {
    currentTransactionId = result.data.transactionId;

    let extraFieldsHtml = '';
    if (result.data.extraFields) {
      extraFieldsHtml = `<br><br><strong>額外欄位（僅儲存，不傳給外部 API）:</strong><br><pre style="text-align: left; font-size: 12px;">${JSON.stringify(result.data.extraFields, null, 2)}</pre>`;
    }

    showResult('issueResult', `
      <strong>✅ 憑證發行成功！</strong><br><br>
      <strong>Transaction ID:</strong> ${result.data.transactionId}<br>
      <strong>Status:</strong> ${result.data.status}<br>
      <strong>Created At:</strong> ${result.data.createdAt}
      ${extraFieldsHtml}
    `, 'success');

    showQRCode('qrcodeIssue', result.data.qrCode, result.data.deepLink);

    document.getElementById('section-claim').style.display = 'block';
    updateStep(2);
  } else {
    showResult('issueResult', `
      <strong>❌ 發行失敗</strong><br><br>
      ${result.error || JSON.stringify(result.raw, null, 2)}
    `, 'error');
  }
};

// 步驟 2: 查詢憑證狀態
window.checkCredentialStatus = async function checkCredentialStatus() {
  if (!currentTransactionId) {
    alert('請先發行憑證');
    return;
  }

  const button = event.target;
  button.disabled = true;
  button.textContent = '查詢中...';

  const result = await callAPI(`${API_URL}/digital-wallet/issuer/credentials/${currentTransactionId}`);

  button.disabled = false;
  button.textContent = '✓ 我已掃描，查詢狀態';

  if (result.ok) {
    const { status } = result.data;
    const isIssued = status === 'issued';

    let extraFieldsHtml = '';
    if (result.data.extraFields) {
      extraFieldsHtml = `<br><br><strong>額外欄位:</strong><br><pre style="text-align: left; font-size: 12px;">${JSON.stringify(result.data.extraFields, null, 2)}</pre>`;
    }

    showResult('statusResult', `
      <strong>${isIssued ? '✅' : '⏳'} 憑證狀態</strong><br><br>
      <strong>Status:</strong> ${status}<br>
      <strong>CID:</strong> ${result.data.cid || 'N/A'}<br>
      <strong>Issued At:</strong> ${result.data.issuedAt || 'N/A'}
      ${extraFieldsHtml}
      ${!isIssued ? '<br><br><p style="color: #856404;">憑證尚未被領取，請先掃描 QR Code</p>' : ''}
    `, isIssued ? 'success' : 'info');

    document.getElementById('section-status').style.display = 'block';

    if (isIssued) {
      updateStep(3);
    }
  } else {
    showResult('statusResult', `
      <strong>❌ 查詢失敗</strong><br><br>
      ${result.error || JSON.stringify(result.raw, null, 2)}
    `, 'error');
  }
};

// 步驟 3: 產生驗證 QR Code
window.createVerification = async function createVerification() {
  const button = event.target;
  button.disabled = true;
  button.textContent = '產生中...';

  const transactionId = generateUUID();
  currentVerificationId = transactionId;

  const refInput = prompt('請輸入驗證服務代碼 (ref)\n\n請到沙盒系統建立 VP 範本並取得 ref:', '0002301518_oen');

  if (!refInput) {
    button.disabled = false;
    button.textContent = '➡️ 繼續驗證流程';
    alert('請輸入驗證服務代碼 (ref)');
    return;
  }

  // 驗證和清理輸入（防止注入攻擊）
  const ref = refInput.trim();
  
  // 驗證 ref 格式（只允許字母、數字、底線和連字號）
  if (!/^[a-zA-Z0-9_-]+$/.test(ref)) {
    button.disabled = false;
    button.textContent = '➡️ 繼續驗證流程';
    alert('驗證服務代碼格式不正確，只能包含字母、數字、底線和連字號');
    return;
  }

  const result = await callAPI(
    `${API_URL}/digital-wallet/verifier/verifications/qrcode?ref=${encodeURIComponent(ref)}&transactionId=${encodeURIComponent(transactionId)}`,
    { method: 'GET' },
  );

  button.disabled = false;
  button.textContent = '➡️ 繼續驗證流程';

  if (result.ok && result.data.transactionId) {
    showResult('verifyResult', `
      <strong>✅ 驗證 QR Code 產生成功！</strong><br><br>
      <strong>Transaction ID:</strong> ${result.data.transactionId}<br>
      <strong>Status:</strong> ${result.data.status}
    `, 'success');

    showQRCode('qrcodeVerify', result.data.qrCode, result.data.deepLink);

    document.getElementById('section-verify').style.display = 'block';
    document.getElementById('section-verify-scan').style.display = 'block';
    updateStep(4);
  } else {
    showResult('verifyResult', `
      <strong>❌ 產生失敗</strong><br><br>
      <pre>${JSON.stringify(result.raw, null, 2)}</pre>
    `, 'error');
  }
};

// 步驟 4: 查詢驗證結果
window.checkVerificationResult = async function checkVerificationResult() {
  if (!currentVerificationId) {
    alert('請先產生驗證 QR Code');
    return;
  }

  const button = event.target;
  button.disabled = true;
  button.textContent = '查詢中...';

  const result = await callAPI(`${API_URL}/digital-wallet/verifier/verifications/${currentVerificationId}`);

  button.disabled = false;
  button.textContent = '✓ 我已掃描，查詢結果';

  if (result.ok) {
    const isCompleted = result.data.status === 'completed';

    let message = `
      <strong>${isCompleted ? '✅' : '⏳'} 驗證結果</strong><br><br>
      <strong>Status:</strong> ${result.data.status}<br>
      <strong>Verify Result:</strong> ${result.data.verifyResult ? '✓ 驗證成功' : '✗ 驗證失敗'}<br>
      <strong>Verified At:</strong> ${result.data.verifiedAt || 'N/A'}
    `;

    if (isCompleted && result.data.verifiedData) {
      message += '<br><br><strong>出示的憑證內容：</strong><br>';
      message += `<pre>${JSON.stringify(result.data.verifiedData, null, 2)}</pre>`;
    }

    if (!isCompleted) {
      message += '<br><br><p style="color: #856404;">用戶尚未完成驗證，請先掃描 QR Code</p>';
    }

    showResult('verifyStatusResult', message, isCompleted ? 'success' : 'info');

    if (isCompleted) {
      updateStep(5);
    }
  } else {
    showResult('verifyStatusResult', `
      <strong>❌ 查詢失敗</strong><br><br>
      <pre>${JSON.stringify(result.raw, null, 2)}</pre>
    `, 'error');
  }
};

// 憑證類型切換時更新預設值
document.getElementById('credentialType').addEventListener('change', function handleCredentialTypeChange() {
  const type = this.value;
  
  // 定義允許的憑證類型（防止 Object Injection）
  const allowedTypes = ['elderly', 'student', 'disability'];
  
  // 驗證憑證類型
  if (!allowedTypes.includes(type)) {
    console.error('無效的憑證類型:', type);
    return;
  }
  
  const defaults = {
    elderly: {
      uid: 'elderlyCard001',
      issuer: 'oen',
      type: '敬老愛心卡',
      version: 'v1',
      dataSyncUrl: 'https://oen.tw/elderly',
    },
    student: {
      uid: 'studentCard001',
      issuer: 'oen',
      type: '學生證',
      version: 'v1',
      dataSyncUrl: 'https://oen.tw/student',
    },
    disability: {
      uid: 'disabilityCard001',
      issuer: 'oen',
      type: '身心障礙證明',
      version: 'v1',
      dataSyncUrl: 'https://oen.tw/disability',
    },
  };

  const defaultsMap = new Map([
    ['elderly', defaults.elderly],
    ['student', defaults.student],
    ['disability', defaults.disability]
  ]);
  
  const values = defaultsMap.get(type);
  
  if (!values) {
    console.error('找不到對應的憑證類型設定:', type);
    return;
  }
  document.getElementById('uid').value = values.uid;
  document.getElementById('issuer').value = values.issuer;
  document.getElementById('type').value = values.type;
  document.getElementById('version').value = values.version;
  document.getElementById('dataSyncUrl').value = values.dataSyncUrl;

  // 產生新的隨機假資料
  currentMockData = MockDataGenerator.generateMockData(type);

  // 更新 extraFields 預覽
  const previewHtml = MockDataGenerator.formatMockDataForDisplay(type, currentMockData);
  document.getElementById('extraFieldsPreview').innerHTML = previewHtml;
});

// 頁面載入時產生初始假資料
window.addEventListener('DOMContentLoaded', () => {
  const initialType = document.getElementById('credentialType').value;
  currentMockData = MockDataGenerator.generateMockData(initialType);
  const previewHtml = MockDataGenerator.formatMockDataForDisplay(initialType, currentMockData);
  document.getElementById('extraFieldsPreview').innerHTML = previewHtml;
});
