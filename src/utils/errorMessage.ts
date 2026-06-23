// 统一的错误提示文案解析。
//
// request.ts 在请求失败时 reject 一个 Error,其 message 为后端错误码字符串
// (如 'conflict'、'forbidden')或网络失败时的 'network_error'。各页面 catch 后
// 若直接展示 message 或固定兜底文案,会把网络异常/参数校验失败都显示成"操作失败",
// 提示不准确。本函数把错误码映射成用户可读的中文文案。
//
// 用法:showToast(resolveErrorMessage(error, { default: '<页面原有文案>' }), 'warning')
// 已知错误码给准确文案,未知码回落到调用方提供的 default(保留页面上下文语义)。

const BASE_MESSAGES: Record<string, string> = {
  // 通用 HTTP / 网络
  network_error: '网络异常,请检查网络后重试',
  invalid_params: '请求参数有误,请检查后重试',
  validation_error: '请求格式不正确,请重试',
  unauthorized: '', // 401 已由 request.ts 统一处理(弹"登录已失效"并跳登录),此处返回空串避免页面重复弹 toast
  forbidden: '无权限执行该操作',
  not_found: '请求的内容不存在',
  conflict: '操作冲突,状态可能已变化',
  internal_error: '服务器开小差了,请稍后重试',
  // 钱包 / 订单业务码
  insufficient_balance: '模拟钱包余额不足',
  wallet_not_found: '未找到模拟钱包',
  wallet_unavailable: '模拟钱包当前不可用',
  invalid_order_status: '当前订单状态不可执行该操作',
  order_not_found: '订单不存在',
};

export function resolveErrorMessage(
  error: unknown,
  overrides?: Record<string, string>,
): string {
  const code = error instanceof Error ? error.message : '';
  if (overrides && code in overrides) return overrides[code] as string;
  if (code in BASE_MESSAGES) return BASE_MESSAGES[code] as string;
  return overrides?.['default'] ?? '操作失败,请稍后重试';
}
