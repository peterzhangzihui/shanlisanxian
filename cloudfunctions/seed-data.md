# 云数据库初始数据（种子数据）

开通云开发后，需在云开发控制台创建以下集合并导入/新增数据。
集合权限建议：所有集合设为「仅创建者可读写」或「所有用户可读、仅管理端云函数可写」。
本项目的写操作全部走云函数（云函数以管理员身份操作数据库），因此客户端集合权限可设为「仅创建者可读写」即可满足读取本人数据；如需顾客读取全部服务列表，请将 `services`、`config` 设为「所有用户可读」。

---

## 集合 1：`services`（服务项目）

| 字段 | 类型 | 说明 |
|------|------|------|
| name | string | 服务名称 |
| desc | string | 简介 |
| price | number | 价格（元） |
| duration | number | 时长（分钟） |
| capacity | number | 每个时段人数上限 |
| image | string | 本地示例图路径（兜底） |
| imageFileID | string | 云存储 fileID（优先显示），初始留空 |
| sort | number | 排序 |
| status | string | `on` 上架 / `off` 下架 |

示例记录（逐条新增 4 条）：

```json
{ "name": "山野菌菇品鉴", "desc": "当季野生菌菇，山间现采，原味慢炖，一口尝尽山林鲜。", "price": 168, "duration": 90, "capacity": 6, "image": "/images/services/mushroom.png", "imageFileID": "", "sort": 1, "status": "on" }
{ "name": "珍稀山珍礼盒", "desc": "甄选山里珍稀食材，精心配搭，馈赠亲友的山野厚礼。", "price": 298, "duration": 30, "capacity": 12, "image": "/images/services/basket.png", "imageFileID": "", "sort": 2, "status": "on" }
{ "name": "原生态山野菜宴", "desc": "时令山野菜，生态种植，清淡爽口，还原食材本真味道。", "price": 128, "duration": 120, "capacity": 8, "image": "/images/services/leaf.png", "imageFileID": "", "sort": 3, "status": "on" }
{ "name": "山珍定制膳食", "desc": "按你的时节与口味，定制专属山珍膳食方案与到店品鉴。", "price": 398, "duration": 150, "capacity": 4, "image": "/images/services/box.png", "imageFileID": "", "sort": 4, "status": "on" }
```

> 图片：可在管理后台「服务管理」中上传图片到云存储，上传后自动写入 `imageFileID`。

---

## 集合 2：`config`（全局配置，仅 1 条）

```json
{
  "shopName": "山里三鲜",
  "slogan": "原生态珍稀山里食材",
  "address": "（请填写门店实际地址）",
  "phone": "（请填写联系电话）",
  "businessHours": "09:00 - 12:00, 14:00 - 17:00",
  "timeSlots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"],
  "advanceDays": 7,
  "closeWeekdays": [],
  "defaultMinCount": 5,
  "deliveryScope": ["广东省"],
  "deliveryFees": [
    { "city": "深圳市", "fee": 5 },
    { "city": "东莞市", "fee": 8 },
    { "city": "惠州市", "fee": 8 },
    { "city": "广州市", "fee": 12 },
    { "city": "佛山市", "fee": 12 }
  ],
  "deliveryDefaultFee": 15
}
```

`closeWeekdays`：休息日的星期数字，0=周日、1=周一……例如 `[1]` 表示每周一休息。

团购相关配置说明：
- `defaultMinCount`：默认起团件数（每个团购活动可用自己的 `minCount` 覆盖）。
- `deliveryScope`：可配送省份，超出范围的前台会拦截提示线下沟通。
- `deliveryFees`：按城市定配送费（元）；未列出的省内城市走 `deliveryDefaultFee`。

---

## 集合 3：`admins`（管理员白名单）

每条记录一个管理员，字段 `openid` 填管理员微信的 openid：

```json
{ "openid": "oXXXXXXXXXXXXXXXXXXXXXXXXXXXX" }
```

如何获取自己的 openid：用你的微信登录小程序一次后，在云开发控制台 `users` 集合看到你那条记录的 `_openid`，把它填入这里；或在 `login` 云函数日志中查看 `OPENID`。

---

## 集合 4：`users`（用户，云函数自动写入，无需手动添加）

字段：`_openid`、`nickName`、`avatarUrl`、`createTime`、`updateTime`。

## 集合 5：`appointments`（预约，云函数自动写入，无需手动添加）

字段：`_openid`、`serviceId`、`serviceName`、`date`、`timeSlot`、`status`、`userInfo`、`createTime`。
状态 `status`：`pending`（待确认）/ `confirmed`（已确认）/ `cancelled`（已取消）/ `completed`（已完成）。

---

## 集合 6：`categories`（菜品分类）

字段：`_id`（可选，手动指定）、`name`、`sort`、`status`（`on`/`off`）。

> 建议在云开发控制台用「导入 JSON」方式创建，并**手动指定 `_id`**，这样 `dishes` 的 `categoryId` 才能稳定引用。若用控制台逐条新增（`_id` 自动生成），请记下每条分类的 `_id`，把它填到下方菜品的 `categoryId` 中。

```json
{ "_id": "cat_signature", "name": "招牌", "sort": 1, "status": "on" }
{ "_id": "cat_mushroom", "name": "菌菇类", "sort": 2, "status": "on" }
{ "_id": "cat_veg", "name": "时令山菜", "sort": 3, "status": "on" }
{ "_id": "cat_gift", "name": "山珍礼盒", "sort": 4, "status": "on" }
{ "_id": "cat_soup", "name": "汤羹", "sort": 5, "status": "on" }
```

## 集合 7：`dishes`（菜品）

字段：`categoryId`（引用 `categories._id`）、`name`、`desc`、`price`、`image`、`imageFileID`、`unit`、`sort`、`status`、`soldOut`。

```json
{ "categoryId": "cat_signature", "name": "松茸炖土鸡", "desc": "林间松茸配散养土鸡，慢火炖足两小时", "price": 128, "image": "/images/services/mushroom.png", "imageFileID": "", "unit": "份", "sort": 1, "status": "on", "soldOut": false }
{ "categoryId": "cat_signature", "name": "山珍菌菇拼盘", "desc": "多款当季珍稀菌菇荟萃一碟", "price": 88, "image": "/images/services/basket.png", "imageFileID": "", "unit": "份", "sort": 2, "status": "on", "soldOut": false }
{ "categoryId": "cat_mushroom", "name": "香煎鸡枞菌", "desc": "油香逼出鸡枞菌的鲜甜本味", "price": 68, "image": "/images/services/mushroom.png", "imageFileID": "", "unit": "份", "sort": 1, "status": "on", "soldOut": false }
{ "categoryId": "cat_mushroom", "name": "野生香菇焖饭", "desc": "山林香菇焖入米饭，香气四溢", "price": 32, "image": "/images/services/mushroom.png", "imageFileID": "", "unit": "份", "sort": 2, "status": "on", "soldOut": false }
{ "categoryId": "cat_veg", "name": "凉拌蕨菜", "desc": "时令山野菜，清脆爽口", "price": 38, "image": "/images/services/leaf.png", "imageFileID": "", "unit": "份", "sort": 1, "status": "on", "soldOut": false }
{ "categoryId": "cat_veg", "name": "清炒山笋", "desc": "现挖鲜笋，清甜脆嫩", "price": 42, "image": "/images/services/leaf.png", "imageFileID": "", "unit": "份", "sort": 2, "status": "on", "soldOut": false }
{ "categoryId": "cat_gift", "name": "山珍礼盒（尊享）", "desc": "甄选珍稀食材，馈赠佳礼", "price": 298, "image": "/images/services/basket.png", "imageFileID": "", "unit": "盒", "sort": 1, "status": "on", "soldOut": false }
{ "categoryId": "cat_gift", "name": "菌菇干货礼包", "desc": "精选菌菇干货，家常滋补", "price": 158, "image": "/images/services/box.png", "imageFileID": "", "unit": "盒", "sort": 2, "status": "on", "soldOut": false }
{ "categoryId": "cat_soup", "name": "石斛土鸡汤", "desc": "野生石斛配土鸡，清润滋补", "price": 98, "image": "/images/services/box.png", "imageFileID": "", "unit": "盅", "sort": 1, "status": "on", "soldOut": false }
{ "categoryId": "cat_soup", "name": "菌菇豆腐羹", "desc": "鲜菌菇与嫩豆腐，清淡暖胃", "price": 28, "image": "/images/services/leaf.png", "imageFileID": "", "unit": "盅", "sort": 2, "status": "on", "soldOut": false }
```

## 集合 8：`orders`（点餐订单，云函数自动写入）

字段：`_openid`、`orderNo`、`source`、`appointmentId`、`items`、`itemCount`、`totalPrice`、`remark`、`status`、`createTime`。

## 集合 9：`groupons`（团购活动）

字段：`title`、`desc`、`image`、`imageFileID`、`originalPrice`、`groupPrice`、`unit`、`minCount`、`currentCount`、`deadline`、`status`、`createTime`。

```json
{ "title": "散养土鸡 3斤装", "desc": "林间散养走地鸡，肉质紧实，煲汤炖煮皆宜", "image": "/images/services/mushroom.png", "imageFileID": "", "originalPrice": 228, "groupPrice": 168, "unit": "只", "minCount": 5, "currentCount": 0, "deadline": 1800460799000, "status": "ongoing" }
{ "title": "山珍菌菇礼盒团", "desc": "多款珍稀菌菇组合，家庭滋补首选", "image": "/images/services/basket.png", "imageFileID": "", "originalPrice": 398, "groupPrice": 268, "unit": "盒", "minCount": 5, "currentCount": 0, "deadline": 1801151999000, "status": "ongoing" }
{ "title": "时令山野菜尝鲜团", "desc": "当季时令山野菜，产地直发，新鲜到家", "image": "/images/services/leaf.png", "imageFileID": "", "originalPrice": 88, "groupPrice": 58, "unit": "份", "minCount": 5, "currentCount": 0, "deadline": 1802275199000, "status": "ongoing" }
```

> `deadline` 为截止时间戳（毫秒），可用任意时间戳工具换算；`currentCount` 初始填 0，用户参团时云函数自动累加，满 `minCount` 后状态自动变为 `success`。

## 集合 10：`groupOrders`（团购订单，云函数自动写入）

字段：`_openid`、`grouponId`、`grouponTitle`、`qty`、`amount`、`deliveryFee`、`receiverName`、`receiverPhone`、`receiverAddress`、`status`、`createTime`。

## 集合 11：`addresses`（收货地址簿）

字段：`_openid`、`name`、`phone`、`province`、`city`、`detail`、`isDefault`。

> 配送费规则存在 `config` 集合的 `deliveryFees`（按城市）、`deliveryDefaultFee`（省内默认）中，默认起团件数在 `defaultMinCount`。
