/* eslint-env browser */

/**
 * 假資料產生器
 * 用於 Demo 展示，所有資料都是虛構的測試資料
 */

// 測試用姓氏（明顯的測試名稱）
const testLastNames = ['測試', '範例', '示範', '樣本', 'Test', 'Demo', 'Sample', 'Example'];

// 測試用名字
const testFirstNames = ['小明', '小華', '小王', '小美', '小強', '小芳', '小玲', '小傑', '小婷'];

// 測試用學校
const testSchools = [
  '測試大學',
  '範例科技大學',
  '示範技術學院',
  '樣本大學',
  'Demo University',
  'Test College',
];

// 測試用科系
const testDepartments = [
  '電氣系',
  '飛行系',
  '迷因系',
  '應援系',
];

// 測試用障礙類別
const testDisabilityTypes = [
  '網癮',
  '嗜睡',
  '咖啡因依賴',
];

// 測試用障礙等級
const testDisabilityLevels = ['輕度', '中度', '重度', '極重度'];

/**
 * 安全的隨機數生成器（使用 Crypto API）
 */
function getSecureRandomInt(max) {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] % max;
  }

  return Date.now();
  }

/**
 * 產生隨機測試用身分證字號（明顯的測試格式）
 * 格式：T + 8位數字（T 代表 Test）
 */
function generateTestIdNumber() {
  const numbers = getSecureRandomInt(100000000)
    .toString()
    .padStart(8, '0');
  return `T${numbers}`;
}

/**
 * 產生隨機測試用學號
 * 格式：TEST + 4位數字
 */
function generateTestStudentId() {
  const numbers = getSecureRandomInt(10000)
    .toString()
    .padStart(4, '0');
  return `TEST${numbers}`;
}

/**
 * 產生隨機測試用卡號
 * 格式：DEMO-YYYY-XXX
 */
function generateTestCardNumber(prefix) {
  const year = new Date().getFullYear();
  const numbers = getSecureRandomInt(1000)
    .toString()
    .padStart(3, '0');
  return `${prefix}-${year}-${numbers}`;
}

/**
 * 產生隨機日期（過去 60 年內）
 */
function generateRandomBirthDate() {
  const year = new Date().getFullYear() - getSecureRandomInt(60) - 20;
  const month = getSecureRandomInt(12) + 1;
  const day = getSecureRandomInt(28) + 1;
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

/**
 * 產生隨機入學年度（過去 5 年內）
 */
function generateRandomEnrollYear() {
  const currentYear = new Date().getFullYear();
  return (currentYear - getSecureRandomInt(5)).toString();
}

/**
 * 產生隨機年級
 */
function generateRandomGrade() {
  const grades = ['大一', '大二', '大三', '大四', '研一', '研二'];
  return grades[getSecureRandomInt(grades.length)];
}

/**
 * 產生隨機測試用姓名
 */
function generateTestName() {
  const lastName = testLastNames[getSecureRandomInt(testLastNames.length)];
  const firstName = testFirstNames[getSecureRandomInt(testFirstNames.length)];
  return `${lastName}${firstName}`;
}

/**
 * 產生敬老愛心卡假資料
 */
function generateElderlyCardData() {
  return {
    holderName: generateTestName(),
    idNumber: generateTestIdNumber(),
    birthDate: generateRandomBirthDate(),
    cardNumber: generateTestCardNumber('DEMO-ELD'),
    issueDate: '2024-01-01',
    expiryDate: '2029-12-31',
  };
}

/**
 * 產生學生證假資料
 */
function generateStudentCardData() {
  return {
    studentName: generateTestName(),
    studentId: generateTestStudentId(),
    school: testSchools[getSecureRandomInt(testSchools.length)],
    department: testDepartments[getSecureRandomInt(testDepartments.length)],
    grade: generateRandomGrade(),
    enrollYear: generateRandomEnrollYear(),
  };
}

/**
 * 產生身心障礙證明假資料
 */
function generateDisabilityCardData() {
  return {
    holderName: generateTestName(),
    idNumber: generateTestIdNumber(),
    disabilityLevel: testDisabilityLevels[getSecureRandomInt(testDisabilityLevels.length)],
    disabilityType: testDisabilityTypes[getSecureRandomInt(testDisabilityTypes.length)],
    issueDate: '2024-01-01',
    expiryDate: '2029-12-31',
  };
}

/**
 * 根據憑證類型產生假資料
 */
function generateMockData(credentialType) {
  switch (credentialType) {
    case 'elderly':
      return generateElderlyCardData();
    case 'student':
      return generateStudentCardData();
    case 'disability':
      return generateDisabilityCardData();
    default:
      return {};
  }
}

/**
 * 格式化假資料為 HTML 顯示
 */
function formatMockDataForDisplay(credentialType, data) {
  switch (credentialType) {
    case 'elderly':
      return `
        <strong>敬老愛心卡額外資料：</strong><br/>
        • 持卡人姓名: ${data.holderName}<br/>
        • 身分證字號: ${data.idNumber}<br/>
        • 出生日期: ${data.birthDate}<br/>
        • 卡號: ${data.cardNumber}<br/>
        • 發卡日期: ${data.issueDate}<br/>
        • 到期日期: ${data.expiryDate}
      `;
    case 'student':
      return `
        <strong>學生證額外資料：</strong><br/>
        • 學生姓名: ${data.studentName}<br/>
        • 學號: ${data.studentId}<br/>
        • 學校: ${data.school}<br/>
        • 科系: ${data.department}<br/>
        • 年級: ${data.grade}<br/>
        • 入學年度: ${data.enrollYear}
      `;
    case 'disability':
      return `
        <strong>身心障礙證明額外資料：</strong><br/>
        • 持證人姓名: ${data.holderName}<br/>
        • 身分證字號: ${data.idNumber}<br/>
        • 障礙等級: ${data.disabilityLevel}<br/>
        • 障礙類別: ${data.disabilityType}<br/>
        • 發證日期: ${data.issueDate}<br/>
        • 到期日期: ${data.expiryDate}
      `;
    default:
      return '';
  }
}

// 匯出函數供 app.js 使用
// eslint-disable-next-line no-unused-vars
const MockDataGenerator = {
  generateMockData,
  formatMockDataForDisplay,
};
