/**
 * 資料驗證中介軟體
 *
 * 技術：express-validator
 * 用途：驗證和清理使用者輸入資料
 * 位置：所有需要驗證輸入的 API 路由
 *
 * 功能：
 * - 防止 SQL 注入
 * - 防止 XSS 攻擊
 * - 確保資料格式正確
 */

const { body, validationResult } = require('express-validator');

/**
 * 處理驗證結果的中介軟體
 * 如果有驗證錯誤，直接返回錯誤訊息
 *
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 * @param {Function} next - 下一個中介軟體函數
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: '資料驗證失敗',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }

  next();
}

/**
 * 登入資料驗證規則
 */
const validateLogin = [
  body('username')
    .trim()
    .notEmpty().withMessage('使用者名稱不能為空')
    .isLength({ min: 3, max: 50 }).withMessage('使用者名稱長度必須在 3-50 字元之間'),
  body('password')
    .notEmpty().withMessage('密碼不能為空')
    .isLength({ min: 6 }).withMessage('密碼長度至少 6 個字元'),
  handleValidationErrors
];

/**
 * 人員資料驗證規則
 */
const validatePersonnel = [
  body('card_number')
    .trim()
    .notEmpty().withMessage('卡號不能為空')
    .isLength({ max: 50 }).withMessage('卡號長度不能超過 50 字元'),
  body('full_name')
    .trim()
    .notEmpty().withMessage('姓名不能為空')
    .isLength({ max: 100 }).withMessage('姓名長度不能超過 100 字元'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('部門名稱長度不能超過 100 字元'),
  body('position')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('職位名稱長度不能超過 100 字元'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[0-9-+() ]*$/).withMessage('電話格式不正確'),
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('電子郵件格式不正確'),
  handleValidationErrors
];

/**
 * 門禁點資料驗證規則
 */
const validateAccessPoint = [
  body('name')
    .trim()
    .notEmpty().withMessage('門禁點名稱不能為空')
    .isLength({ max: 100 }).withMessage('名稱長度不能超過 100 字元'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('位置描述長度不能超過 200 字元'),
  body('device_id')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('設備ID長度不能超過 50 字元'),
  handleValidationErrors
];

/**
 * 權限設定驗證規則
 */
const validatePermission = [
  body('personnel_id')
    .isInt({ min: 1 }).withMessage('人員ID必須是正整數'),
  body('access_point_id')
    .isInt({ min: 1 }).withMessage('門禁點ID必須是正整數'),
  body('valid_from')
    .optional()
    .isISO8601().withMessage('開始日期格式不正確'),
  body('valid_until')
    .optional()
    .isISO8601().withMessage('結束日期格式不正確'),
  handleValidationErrors
];

/**
 * 門禁驗證請求驗證規則
 */
const validateAccessCheck = [
  body('card_number')
    .trim()
    .notEmpty().withMessage('卡號不能為空'),
  body('access_point_id')
    .isInt({ min: 1 }).withMessage('門禁點ID必須是正整數'),
  handleValidationErrors
];

module.exports = {
  validateLogin,
  validatePersonnel,
  validateAccessPoint,
  validatePermission,
  validateAccessCheck,
  handleValidationErrors
};
