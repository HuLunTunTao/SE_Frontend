// 价格输入校验与规范化 —— 发布/编辑商品、订单改价共用,保证规则一致,并与后端
// parseAmount(src/utils/amount.ts)的边界对齐:以「分」为单位,最低 1 分(¥0.01),
// 最高 9_999_900 分(¥99999.00)。

export const PRICE_MIN_CENTS = 1;
export const PRICE_MAX_CENTS = 9_999_900;
// 价格输入框最大长度:¥99999.00 共 8 个字符(5 位整数 + 小数点 + 2 位小数)。
export const PRICE_INPUT_MAX_LENGTH = 8;

export type PriceValidation = { ok: true; value: string } | { ok: false; message: string };

// 校验价格输入。成功时返回规范化的两位小数字符串(按「分」四舍五入,规避浮点误差);
// 失败时返回与发布/编辑一致的中文提示文案。
export function validatePriceInput(input: string): PriceValidation {
  const trimmed = input.trim();
  const price = Number(trimmed);
  if (!trimmed || !Number.isFinite(price)) {
    return { ok: false, message: '请输入有效的价格' };
  }
  const cents = Math.round(price * 100);
  if (cents < PRICE_MIN_CENTS) {
    return { ok: false, message: '价格不能低于 ¥0.01' };
  }
  if (cents > PRICE_MAX_CENTS) {
    return { ok: false, message: '价格不能超过 ¥99999' };
  }
  return { ok: true, value: (cents / 100).toFixed(2) };
}
