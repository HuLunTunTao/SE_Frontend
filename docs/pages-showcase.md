# 禾易遗 · 学生端完整页面与功能演示图集

> 返回主说明文档：[SE_Frontend README](../README.md)

本图集收录了学生端（Uni-app H5 手机宽度实机截取）各业务模块的完整界面与交互状态，数据来自真实校园二手交易备份库，商品封面与用户头像均为对象存储实拍图。

---

## 1. 登录、校园邮箱认证与 ALTCHA 人机验证

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./demo/login.png" alt="登录页" width="195" />
      <br />
      <strong>登录页</strong><br />
      <sub>微信一键登录与纸墨品牌视觉</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/login-dev-entry.png" alt="开发测试身份入口" width="195" />
      <br />
      <strong>开发测试身份入口</strong><br />
      <sub>开发环境可展开，支持按用户 ID 快速切换身份</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/altcha-verify.png" alt="ALTCHA PoW 验证通过" width="195" />
      <br />
      <strong>ALTCHA PoW 验证通过</strong><br />
      <sub>本地 WASM 求解后获得一次性 proof，解锁发送验证码</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/email-verify-code.png" alt="校园邮箱验证码邮件" width="215" />
      <br />
      <strong>校园邮箱验证码邮件</strong><br />
      <sub>完成校园邮箱认证后解锁发布与下单写权限</sub>
    </td>
  </tr>
</table>

---

## 2. 首页浏览与多维筛选

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./demo/home-scroll.gif" alt="首页推荐流滚动" width="220" />
      <br />
      <strong>首页信息流滚动（动图）</strong><br />
      <sub>个性化推荐流 + 类别均匀交错展示</sub>
    </td>
    <td align="center" width="33%">
      <img src="./demo/home-scrolled.png" alt="首页更多商品" width="220" />
      <br />
      <strong>瀑布流下拉加载</strong><br />
      <sub>展示真实教材与宿舍生活用品</sub>
    </td>
    <td align="center" width="33%">
      <img src="./demo/filter-sheet.png" alt="筛选面板" width="220" />
      <br />
      <strong>多维筛选面板</strong><br />
      <sub>按分类、成色、价格区间与交易地点组合过滤</sub>
    </td>
  </tr>
</table>

---

## 3. 关键词搜索、语义向量搜索与以图搜图

### 3.1 关键词检索

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./demo/search-keyword-data-structure.png" alt="关键词搜索数据结构" width="195" />
      <br />
      <strong>搜索「数据结构」</strong>
    </td>
    <td align="center" width="25%">
      <img src="./demo/search-keyword-lamp.png" alt="关键词搜索台灯" width="195" />
      <br />
      <strong>搜索「台灯」</strong>
    </td>
    <td align="center" width="25%">
      <img src="./demo/search-keyword-mug.png" alt="关键词搜索马克杯" width="195" />
      <br />
      <strong>搜索「马克杯」</strong>
    </td>
    <td align="center" width="25%">
      <img src="./demo/search-keyword-bike.png" alt="关键词搜索自行车" width="195" />
      <br />
      <strong>搜索「自行车」</strong>
    </td>
  </tr>
</table>

### 3.2 向量化语义搜索与以图搜图（静态结果）

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./demo/search-semantic-lamp.png" alt="语义搜索宿舍夜里看书照明" width="195" />
      <br />
      <strong>语义搜索「宿舍夜里看书照明」</strong><br />
      <sub>GLM 1024 维向量命中 4 款台灯</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/search-semantic-kettle.png" alt="语义搜索烧热水" width="195" />
      <br />
      <strong>语义搜索「烧热水」</strong><br />
      <sub>命中 14 件烧水壶与电热器具</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/image-search-book.png" alt="教材以图搜图结果" width="195" />
      <br />
      <strong>识图结果 · 教材</strong><br />
      <sub>用另一张封面实拍命中在售《计算机操作系统》</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/image-search-kettle.png" alt="水壶以图搜图结果" width="195" />
      <br />
      <strong>识图结果 · 电热水壶</strong><br />
      <sub>首位返回同款水壶及相似电器</sub>
    </td>
  </tr>
</table>

---

## 4. 「问 AI」更多界面

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./demo/ai-recommend.gif" alt="问AI个性化推荐动图" width="230" />
      <br />
      <strong>个性化喜好推荐（动图）</strong><br />
      <sub>基于用户兴趣向量实时生成推荐结果并渲染商品卡片</sub>
    </td>
    <td align="center" width="50%">
      <img src="./demo/ai-history.png" alt="问AI历史会话" width="230" />
      <br />
      <strong>AI 历史会话列表</strong><br />
      <sub>支持多会话持久化与上下文恢复</sub>
    </td>
  </tr>
</table>

---

## 5. 商品详情、发布与卖家主页

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./demo/item-detail-more.png" alt="商品详情下半部分" width="195" />
      <br />
      <strong>商品详情（描述与卖家信息）</strong>
    </td>
    <td align="center" width="25%">
      <img src="./demo/publish.png" alt="发布商品表单" width="195" />
      <br />
      <strong>发布商品完整表单</strong><br />
      <sub>含分类、成色、价格区间与 AI 辅助按钮</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/seller-home.png" alt="卖家主页" width="195" />
      <br />
      <strong>卖家公开主页</strong><br />
      <sub>展示综合评分与全部在售闲置</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/my-items.png" alt="我的商品管理" width="195" />
      <br />
      <strong>我的商品管理</strong><br />
      <sub>支持编辑、调价、下架与重新上架</sub>
    </td>
  </tr>
</table>

---

## 6. 订单流程与模拟钱包

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./demo/orders.png" alt="订单列表" width="195" />
      <br />
      <strong>订单列表</strong><br />
      <sub>涵盖待付款、待确认收货、已完成、已退款等状态</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/order-pending.png" alt="待付款订单" width="195" />
      <br />
      <strong>买家视角 · 待付款</strong><br />
      <sub>支持模拟钱包一键付款进入托管</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/order-seller-price.png" alt="卖家改价" width="195" />
      <br />
      <strong>卖家视角 · 协商改价</strong><br />
      <sub>待付款阶段卖家可修改成交价</sub>
    </td>
    <td align="center" width="25%">
      <img src="./demo/wallet.png" alt="模拟钱包" width="195" />
      <br />
      <strong>模拟钱包与流水</strong><br />
      <sub>记录扣款、结算与退款流水（课程演示数据）</sub>
    </td>
  </tr>
</table>

---

## 7. 个人中心、收藏、消息通知与举报

<table>
  <tr>
    <td align="center" width="20%">
      <img src="./demo/profile.png" alt="个人中心" width="160" />
      <br />
      <strong>个人中心</strong>
    </td>
    <td align="center" width="20%">
      <img src="./demo/favorites.png" alt="我的收藏" width="160" />
      <br />
      <strong>我的收藏</strong>
    </td>
    <td align="center" width="20%">
      <img src="./demo/messages.png" alt="消息列表" width="160" />
      <br />
      <strong>消息会话列表</strong>
    </td>
    <td align="center" width="20%">
      <img src="./demo/notifications-filled.png" alt="系统通知" width="160" />
      <br />
      <strong>系统通知</strong><br />
      <sub>商品审核通过上架提醒</sub>
    </td>
    <td align="center" width="20%">
      <img src="./demo/reports.png" alt="我的举报" width="160" />
      <br />
      <strong>举报记录</strong>
    </td>
  </tr>
</table>
