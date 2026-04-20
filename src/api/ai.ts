import { mockRequest } from '@/utils/request'

export function optimizeTitle(title: string): Promise<string> {
  const templates = [
    `【超值】${title} | 成色新 价格可刀`,
    `【急出】${title} 自用闲置 校内面交优先`,
    `【低价转让】${title} 配件齐全 欢迎咨询`,
  ]
  const result = templates[Math.floor(Math.random() * templates.length)]
  return mockRequest(result, 800)
}

export function generateDescription(keyword: string): Promise<string> {
  const desc = `【商品名称】${keyword}
【成色说明】个人自用，保护较好，无明显划痕或磕碰，功能一切正常。
【入手渠道】官方渠道购入，可提供购买记录截图。
【转让原因】毕业清理闲置 / 升级换代，寻找有缘人。
【交易方式】支持校内面交，当面验货更放心；也可协商其他方式。
【价格说明】标价即心理价位，诚心要可适当小刀，欢迎私聊～`
  return mockRequest(desc, 1200)
}
