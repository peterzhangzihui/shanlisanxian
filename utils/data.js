/**
 * 本地示例数据与默认配置
 * 作用：1) 未开通云开发时作为兜底数据，保证界面与流程可完整演示
 *      2) 开通云开发后，作为数据库初始化的种子数据参考（见 README）
 */

const LOCAL_SERVICES = [
  {
    _id: 'svc_mushroom',
    name: '山野菌菇品鉴',
    desc: '当季野生菌菇，山间现采，原味慢炖，一口尝尽山林鲜。',
    price: 168,
    duration: 90,
    capacity: 6,
    image: '/images/services/mushroom.png',
    imageFileID: '',
    sort: 1,
    status: 'on'
  },
  {
    _id: 'svc_basket',
    name: '珍稀山珍礼盒',
    desc: '甄选山里珍稀食材，精心配搭，馈赠亲友的山野厚礼。',
    price: 298,
    duration: 30,
    capacity: 12,
    image: '/images/services/basket.png',
    imageFileID: '',
    sort: 2,
    status: 'on'
  },
  {
    _id: 'svc_leaf',
    name: '原生态山野菜宴',
    desc: '时令山野菜，生态种植，清淡爽口，还原食材本真味道。',
    price: 128,
    duration: 120,
    capacity: 8,
    image: '/images/services/leaf.png',
    imageFileID: '',
    sort: 3,
    status: 'on'
  },
  {
    _id: 'svc_box',
    name: '山珍定制膳食',
    desc: '按你的时节与口味，定制专属山珍膳食方案与到店品鉴。',
    price: 398,
    duration: 150,
    capacity: 4,
    image: '/images/services/box.png',
    imageFileID: '',
    sort: 4,
    status: 'on'
  }
]

const LOCAL_CONFIG = {
  shopName: '山里三鲜',
  slogan: '原生态珍稀山里食材',
  address: '(请在配置中补充门店地址)',
  phone: '请在配置中补充联系电话',
  businessHours: '09:00 - 12:00, 14:00 - 17:00',
  timeSlots: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
  advanceDays: 7,
  closeWeekdays: [], // 0=周日, 1=周一 ... 例如 [1] 表示每周一休息
  // 团购相关配置
  defaultMinCount: 5, // 默认起团件数（每个团购可单独覆盖）
  deliveryScope: ['广东省'], // 可配送省份
  // 按城市定配送费（元）；未列出的省内城市走 defaultFee
  deliveryFees: [
    { city: '深圳市', fee: 5 },
    { city: '东莞市', fee: 8 },
    { city: '惠州市', fee: 8 },
    { city: '广州市', fee: 12 },
    { city: '佛山市', fee: 12 }
  ],
  deliveryDefaultFee: 15 // 省内其他城市默认配送费
}

// 菜品分类（点餐）
const LOCAL_CATEGORIES = [
  { _id: 'cat_signature', name: '招牌', sort: 1, status: 'on' },
  { _id: 'cat_mushroom', name: '菌菇类', sort: 2, status: 'on' },
  { _id: 'cat_veg', name: '时令山菜', sort: 3, status: 'on' },
  { _id: 'cat_gift', name: '山珍礼盒', sort: 4, status: 'on' },
  { _id: 'cat_soup', name: '汤羹', sort: 5, status: 'on' }
]

// 菜品（点餐）
const LOCAL_DISHES = [
  { _id: 'd1', categoryId: 'cat_signature', name: '松茸炖土鸡', desc: '林间松茸配散养土鸡，慢火炖足两小时', price: 128, image: '/images/services/mushroom.png', imageFileID: '', unit: '份', sort: 1, status: 'on', soldOut: false },
  { _id: 'd2', categoryId: 'cat_signature', name: '山珍菌菇拼盘', desc: '多款当季珍稀菌菇荟萃一碟', price: 88, image: '/images/services/basket.png', imageFileID: '', unit: '份', sort: 2, status: 'on', soldOut: false },
  { _id: 'd3', categoryId: 'cat_mushroom', name: '香煎鸡枞菌', desc: '油香逼出鸡枞菌的鲜甜本味', price: 68, image: '/images/services/mushroom.png', imageFileID: '', unit: '份', sort: 1, status: 'on', soldOut: false },
  { _id: 'd4', categoryId: 'cat_mushroom', name: '野生香菇焖饭', desc: '山林香菇焖入米饭，香气四溢', price: 32, image: '/images/services/mushroom.png', imageFileID: '', unit: '份', sort: 2, status: 'on', soldOut: false },
  { _id: 'd5', categoryId: 'cat_veg', name: '凉拌蕨菜', desc: '时令山野菜，清脆爽口', price: 38, image: '/images/services/leaf.png', imageFileID: '', unit: '份', sort: 1, status: 'on', soldOut: false },
  { _id: 'd6', categoryId: 'cat_veg', name: '清炒山笋', desc: '现挖鲜笋，清甜脆嫩', price: 42, image: '/images/services/leaf.png', imageFileID: '', unit: '份', sort: 2, status: 'on', soldOut: false },
  { _id: 'd7', categoryId: 'cat_gift', name: '山珍礼盒（尊享）', desc: '甄选珍稀食材，馈赠佳礼', price: 298, image: '/images/services/basket.png', imageFileID: '', unit: '盒', sort: 1, status: 'on', soldOut: false },
  { _id: 'd8', categoryId: 'cat_gift', name: '菌菇干货礼包', desc: '精选菌菇干货，家常滋补', price: 158, image: '/images/services/box.png', imageFileID: '', unit: '盒', sort: 2, status: 'on', soldOut: false },
  { _id: 'd9', categoryId: 'cat_soup', name: '石斛土鸡汤', desc: '野生石斛配土鸡，清润滋补', price: 98, image: '/images/services/box.png', imageFileID: '', unit: '盅', sort: 1, status: 'on', soldOut: false },
  { _id: 'd10', categoryId: 'cat_soup', name: '菌菇豆腐羹', desc: '鲜菌菇与嫩豆腐，清淡暖胃', price: 28, image: '/images/services/leaf.png', imageFileID: '', unit: '盅', sort: 2, status: 'on', soldOut: false }
]

// 团购活动
const LOCAL_GROUPONS = [
  {
    _id: 'g1',
    title: '散养土鸡 3斤装',
    desc: '林间散养走地鸡，肉质紧实，煲汤炖煮皆宜',
    image: '/images/services/mushroom.png',
    imageFileID: '',
    originalPrice: 228,
    groupPrice: 168,
    unit: '只',
    minCount: 5,
    currentCount: 36,
    deadline: Date.now() + 2 * 24 * 3600 * 1000,
    status: 'ongoing'
  },
  {
    _id: 'g2',
    title: '山珍菌菇礼盒团',
    desc: '多款珍稀菌菇组合，家庭滋补首选',
    image: '/images/services/basket.png',
    imageFileID: '',
    originalPrice: 398,
    groupPrice: 268,
    unit: '盒',
    minCount: 5,
    currentCount: 20,
    deadline: Date.now() + 3 * 24 * 3600 * 1000,
    status: 'ongoing'
  },
  {
    _id: 'g3',
    title: '时令山野菜尝鲜团',
    desc: '当季时令山野菜，产地直发，新鲜到家',
    image: '/images/services/leaf.png',
    imageFileID: '',
    originalPrice: 88,
    groupPrice: 58,
    unit: '份',
    minCount: 5,
    currentCount: 5,
    deadline: Date.now() + 1 * 24 * 3600 * 1000,
    status: 'success'
  }
]

// 团购订单（示例，展示订单中心状态）
const LOCAL_GROUP_ORDERS = [
  {
    _id: 'go1',
    grouponId: 'g1',
    grouponTitle: '散养土鸡 3斤装',
    qty: 2,
    amount: 336,
    deliveryFee: 5,
    receiverName: '张先生',
    receiverPhone: '13800000000',
    receiverAddress: '深圳市 南山区 幸福小区3栋',
    status: 'pending',
    createTime: Date.now() - 3600 * 1000
  },
  {
    _id: 'go2',
    grouponId: 'g2',
    grouponTitle: '山珍菌菇礼盒团',
    qty: 1,
    amount: 268,
    deliveryFee: 5,
    receiverName: '李女士',
    receiverPhone: '13900000000',
    receiverAddress: '深圳市 福田区 阳光花园',
    status: 'delivering',
    createTime: Date.now() - 2 * 24 * 3600 * 1000
  }
]

// 地址簿
const LOCAL_ADDRESSES = [
  {
    _id: 'addr1',
    name: '张先生',
    phone: '13800000000',
    province: '广东省',
    city: '深圳市',
    detail: '南山区幸福小区3栋302',
    isDefault: true
  }
]

module.exports = {
  LOCAL_SERVICES,
  LOCAL_CONFIG,
  LOCAL_CATEGORIES,
  LOCAL_DISHES,
  LOCAL_GROUPONS,
  LOCAL_GROUP_ORDERS,
  LOCAL_ADDRESSES
}
