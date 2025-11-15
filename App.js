/* eslint-disable no-restricted-globals */
/* eslint-env browser */
/* global MockDataGenerator */

// API 設定
const API_URL = 'API_URL';
const BEARER_TOKEN = 'API_TOKEN';
const VC_UID = 'VC_UID';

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

// 顯示結果
function showResult(elementId, message, type = 'info') {
  const element = document.getElementById(elementId);
  element.innerHTML = `<div class="result ${type}">${message}</div>`;
  element.style.display = 'block';
}

// 顯示 QR Code
function showQRCode(elementId, qrCodeData, deepLink) {
  const element = document.getElementById(elementId);
  element.innerHTML = `
    <h3>📱 請掃描此 QR Code</h3>
    <img src="${qrCodeData}" alt="QR Code">
    <p style="margin-top: 15px; font-size: 14px; color: #666;">
      或點擊 <a href="${deepLink}" target="_blank" style="color: #667eea;">Deep Link</a> 開啟 APP
    </p>
  `;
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

// 產生 UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    // eslint-disable-next-line no-bitwise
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
    // eslint-disable-next-line no-alert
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

  // eslint-disable-next-line no-alert
  const refInput = prompt('請輸入驗證服務代碼 (ref)\n\n請到沙盒系統建立 VP 範本並取得 ref:', '0002301518_oen');

  if (!refInput) {
    button.disabled = false;
    button.textContent = '➡️ 繼續驗證流程';
    // eslint-disable-next-line no-alert
    alert('請輸入驗證服務代碼 (ref)');
    return;
  }

  const ref = refInput.trim();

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
    // eslint-disable-next-line no-alert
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

  const values = defaults[type];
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
