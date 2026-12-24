# 山里三鲜 · 门店预约微信小程序

原生态珍稀山里食材门店小程序，包含预约、点餐、社区团购，覆盖顾客端与管理端。底部 tabBar 为「首页 / 点餐 / 预约 / 团购 / 我的」。

## 功能

- 门店首页：品牌形象、卖点、核心入口、招牌服务、到店信息
- 服务项目：服务列表、配图、价格、时长、名额
- 预约：分步选择服务 → 日期 → 时段，实时显示余量，防重复、防超额
- 点餐：分类菜单、购物车、到店堂食 / 到店自取、订单备注
- 社区团购：满件成团、货到付款、按城市配送费、地址簿收货
- 订单中心：聚合预约 / 点餐 / 团购三类订单
- 收货地址：地址簿增删改、默认地址
- 微信授权登录：合规的头像昵称填写能力（`chooseAvatar` + `nickname`）
- 管理后台：预约 / 点餐 / 团购订单处理，服务 / 菜品 / 团购增删改，图片上传云存储（openid 白名单鉴权）
- 数据云存储：订单与商品数据存云数据库，图片存云存储

## 设计

山野绿主色 + 米白背景，统一线性 SVG 图标，无 Emoji。所有图标与示例图均由仓库内脚本生成，界面不依赖外部素材即可完整呈现。

## 重要：当前为「本地演示模式」

项目尚未接入云环境（`app.js` 中 `CLOUD_ENV` 为空）。此时：

- 界面、流程、交互均可完整走查；
- 预约 / 点餐 / 团购数据均保存在小程序本机 `Storage`；
- 服务、菜品、团购数据使用内置示例数据；
- 管理后台需在本机开启「本地管理员」才可进入（见下方）。

开通云开发并配置后，会自动切换到云端，无需改动页面代码。

---

## 接入云开发（正式使用步骤）

### 1. 注册小程序并获取 AppID

在 [微信公众平台](https://mp.weixin.qq.com/) 注册小程序，拿到 AppID。
用微信开发者工具「导入项目」打开本目录，填入 AppID（测试阶段也可用测试号，但云开发需真实 AppID）。

> 项目里 `project.config.json` 的 `appid` 为占位符 `touristappid`，导入时请在开发者工具里改成你的 AppID。

### 2. 开通云开发

在微信开发者工具顶部点击「云开发」，按指引开通，创建一个环境，记下**环境 ID**（形如 `shanli-sanxian-1g8xxxxx`）。

### 3. 填写环境 ID

打开 `app.js`，把顶部配置区改成你的环境 ID：

```js
const CLOUD_ENV = 'shanli-sanxian-1g8xxxxx'
```

### 4. 创建数据库集合

在云开发控制台 → 数据库，创建 11 个集合：

- `services`（服务项目）
- `config`（全局配置）
- `admins`（管理员白名单）
- `users`（用户，云函数自动写入）
- `appointments`（预约，云函数自动写入）
- `categories`（菜品分类）
- `dishes`（菜品）
- `orders`（点餐订单，云函数自动写入）
- `groupons`（团购活动）
- `groupOrders`（团购订单，云函数自动写入）
- `addresses`（收货地址）

并按 [cloudfunctions/seed-data.md](cloudfunctions/seed-data.md) 添加初始数据（服务、配置、分类、菜品、团购、管理员 openid）。

集合权限建议：`services`、`config`、`categories`、`dishes`、`groupons` 设为「所有用户可读，仅创建者可读写」；其余设为「仅创建者可读写」。写操作均由云函数完成。

### 5. 上传并部署云函数

在开发者工具中，右键每个云函数目录 → 「上传并部署：云端安装依赖」（或「上传并部署：所有文件」）。需部署以下 8 个：

- `login`
- `getSlotOccupancy`
- `book`
- `cancelBook`
- `checkAdmin`
- `manage`
- `order`（点餐订单：下单 / 管理端列表 / 改状态）
- `groupon`（团购：参团事务 / 管理端列表 / 改状态）

> 若右键菜单中部署选项灰显，先在 `project.config.json` 确认 `cloudfunctionRoot` 为 `cloudfunctions/`。

### 6. 配置管理员

1. 用你的微信登录小程序一次（触发 `login` 云函数）。
2. 在云开发控制台 `users` 集合找到你那条记录，复制 `_openid`。
3. 在 `admins` 集合新增一条：`{ "openid": "刚才复制的_openid" }`。
4. 重新进入小程序「我的 → 管理后台」即可访问。

### 7. 上传服务图片（可选）

进入管理后台 → 服务管理 → 编辑服务 → 点击图片上传，选择本地图片，会自动上传到云存储并写入 `imageFileID`，前台优先展示云端图片。

---

## 本地演示模式的小技巧

无需云环境也能体验管理后台：在小程序里用微信登录一次后，用开发者工具的 Console 执行：

```js
wx.setStorageSync('_local_is_admin', true)
```

或者直接在 `utils/cloud.js` 的 `checkAdmin()` 本地分支返回 `true`（仅演示用，正式接入云环境后以 `admins` 集合为准）。

> 说明：本地模式的登录 openid 为本机生成的 `local_xxx`，每台设备独立，预约记录仅在本机可见。

---

## 目录结构

```
├── app.js / app.json / app.wxss     全局逻辑、配置、样式
├── pages/
│   ├── index/        首页
│   ├── menu/         点餐
│   ├── booking/      预约时间选择
│   ├── groupbuy/     社区团购
│   ├── services/     服务项目
│   ├── records/      预约记录
│   ├── orders/       订单中心（预约/点餐/团购）
│   ├── address/      收货地址
│   ├── profile/      我的 / 授权登录
│   └── admin/        管理后台
├── components/
│   ├── icon/         统一 SVG 图标
│   ├── empty/        空状态
│   └── auth-modal/   授权登录弹层
├── utils/
│   ├── data.js       本地示例数据 / 默认配置
│   ├── date.js       日期时段工具
│   ├── auth.js       登录态管理
│   └── cloud.js      云能力封装（云优先，本地兜底）
├── images/
│   ├── tabbar/       tabBar 图标（PNG）
│   ├── icons/        页面图标（SVG）
│   └── services/     服务示例图（PNG）
├── cloudfunctions/   8 个云函数 + 种子数据说明
└── .gen-*.js         图标/示例图生成脚本（可删除）
```

## 待补充的业务信息

- 门店实际地址、联系电话、营业时间 → 在 `config` 集合中填写。
- 提前预约天数、休息日、时段与名额 → 在 `config` / `services` 中调整。
