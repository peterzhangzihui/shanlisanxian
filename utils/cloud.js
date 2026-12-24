/**
 * 云能力统一封装：云环境可用时走云函数/云数据库，否则走本地 Storage 兜底。
 * 未开通云开发时，预约数据存于本地，方便走查流程；开通后自动切换到云端。
 */
const {
  LOCAL_SERVICES, LOCAL_CONFIG, LOCAL_CATEGORIES, LOCAL_DISHES,
  LOCAL_GROUPONS, LOCAL_GROUP_ORDERS, LOCAL_ADDRESSES
} = require('./data.js')

const APPT_KEY = 'local_appointments'
const ORDER_KEY = 'local_orders'
const GROUPORDER_KEY = 'local_group_orders'
const CART_KEY = 'local_cart'
const ADDR_KEY = 'local_addresses'

function cloudReady() {
  const app = getApp()
  return !!(app && app.useCloud && app.useCloud())
}

function warnLocal() {
  if (!wx.getStorageSync('_local_tip_shown')) {
    wx.setStorageSync('_local_tip_shown', true)
    console.info('[山里三鲜] 本地演示模式：数据保存在本机。开通云开发后将自动使用云端。')
  }
}

// 云函数调用（失败时返回 local 标记）
function call(name, data) {
  return wx.cloud.callFunction({ name, data }).then(res => res.result).catch(err => {
    console.warn('[云函数] ' + name + ' 调用失败', err)
    return { local: true, error: err }
  })
}

// ---------- 登录 ----------
function login(profile) {
  if (!cloudReady()) {
    warnLocal()
    const info = {
      openid: 'local_' + (wx.getStorageSync('_local_openid') || String(Date.now())),
      nickName: profile.nickName,
      avatarUrl: profile.avatarUrl
    }
    wx.setStorageSync('_local_openid', info.openid)
    return Promise.resolve(info)
  }
  return call('login', { profile }).then(res =>
    (res && !res.local) ? res.userInfo : null
  )
}

// ---------- 管理员校验 ----------
function checkAdmin() {
  if (!cloudReady()) return Promise.resolve(!!wx.getStorageSync('_local_is_admin'))
  return call('checkAdmin', {}).then(res => !!(res && res.isAdmin))
}

// ---------- 服务列表（顾客端：仅上架） ----------
function getServices() {
  if (!cloudReady()) { warnLocal(); return Promise.resolve(LOCAL_SERVICES.slice()) }
  const db = wx.cloud.database()
  return db.collection('services').where({ status: 'on' }).orderBy('sort', 'asc').get()
    .then(res => (res.data && res.data.length) ? res.data : LOCAL_SERVICES.slice())
    .catch(() => LOCAL_SERVICES.slice())
}

// ---------- 服务列表（管理端：全部） ----------
function listServices() {
  if (!cloudReady()) return Promise.resolve(LOCAL_SERVICES.slice())
  return call('manage', { action: 'listServices' }).then(res => res.list || [])
}

// ---------- 全局配置 ----------
function getConfig() {
  if (!cloudReady()) return Promise.resolve(Object.assign({}, LOCAL_CONFIG))
  const db = wx.cloud.database()
  return db.collection('config').limit(1).get()
    .then(res => (res.data && res.data[0]) ? Object.assign({}, LOCAL_CONFIG, res.data[0]) : Object.assign({}, LOCAL_CONFIG))
    .catch(() => Object.assign({}, LOCAL_CONFIG))
}

// ---------- 时段占用查询 ----------
// 返回 { count: 已预约人数, mine: 我是否已预约 }
function getSlotOccupancy(serviceId, date, timeSlot) {
  const myOpenid = (getApp().globalData.userInfo || {}).openid
  if (!cloudReady()) {
    const list = getLocalAppointments().filter(a =>
      a.serviceId === serviceId && a.date === date && a.timeSlot === timeSlot &&
      (a.status === 'pending' || a.status === 'confirmed'))
    return Promise.resolve({ count: list.length, mine: list.some(a => a.openid === myOpenid) })
  }
  return call('getSlotOccupancy', { serviceId, date, timeSlot }).then(res => ({
    count: res.count || 0, mine: !!res.mine
  }))
}

// ---------- 提交预约 ----------
function book(payload) {
  if (!cloudReady()) {
    warnLocal()
    const all = getLocalAppointments()
    const sameSlot = all.filter(a =>
      a.serviceId === payload.serviceId && a.date === payload.date &&
      a.timeSlot === payload.timeSlot && (a.status === 'pending' || a.status === 'confirmed'))
    if (sameSlot.length >= (payload.capacity || 99)) return Promise.resolve({ ok: false, msg: '该时段名额已满' })
    if (sameSlot.some(a => a.openid === payload.openid)) return Promise.resolve({ ok: false, msg: '你已预约该时段，请勿重复预约' })
    const record = Object.assign({}, payload, { _id: 'local_' + Date.now(), status: 'pending', createTime: Date.now() })
    all.unshift(record)
    wx.setStorageSync(APPT_KEY, all)
    return Promise.resolve({ ok: true, appointment: record, local: true })
  }
  return call('book', payload)
}

// ---------- 取消预约 ----------
function cancelBook(id) {
  if (!cloudReady()) {
    const all = getLocalAppointments()
    const rec = all.find(a => a._id === id)
    if (rec) { rec.status = 'cancelled'; wx.setStorageSync(APPT_KEY, all) }
    return Promise.resolve({ ok: true, local: true })
  }
  return call('cancelBook', { id })
}

// ---------- 我的预约 ----------
function getMyAppointments() {
  if (!cloudReady()) {
    const openid = (getApp().globalData.userInfo || {}).openid
    return Promise.resolve(getLocalAppointments().filter(a => a.openid === openid))
  }
  const db = wx.cloud.database()
  return db.collection('appointments').orderBy('createTime', 'desc').limit(50).get()
    .then(res => res.data).catch(() => [])
}

// ---------- 全部预约（管理端） ----------
function getAllAppointments() {
  if (!cloudReady()) return Promise.resolve(getLocalAppointments())
  return call('manage', { action: 'listAppointments' }).then(res => res.list || [])
}

// ---------- 更新预约状态（管理端） ----------
function updateAppointmentStatus(id, status) {
  if (!cloudReady()) {
    const all = getLocalAppointments()
    const rec = all.find(a => a._id === id)
    if (rec) { rec.status = status; wx.setStorageSync(APPT_KEY, all) }
    return Promise.resolve({ ok: true, local: true })
  }
  return call('manage', { action: 'updateStatus', id, status })
}

// ---------- 服务管理（管理端） ----------
function saveService(service) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后保存' })
  return call('manage', { action: 'saveService', service })
}
function deleteService(id) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后删除' })
  return call('manage', { action: 'deleteService', id })
}

// ---------- 图片上传到云存储 ----------
function uploadImage(filePath) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后上传' })
  const ext = (filePath.match(/\.([^.]+)$/) || [])[1] || 'png'
  const cloudPath = 'services/' + Date.now() + '_' + Math.floor(Math.random() * 10000) + '.' + ext
  return wx.cloud.uploadFile({ cloudPath, filePath }).then(res => ({ ok: true, fileID: res.fileID }))
    .catch(err => ({ ok: false, msg: err.errMsg || '上传失败' }))
}

function getLocalAppointments() {
  try { return wx.getStorageSync(APPT_KEY) || [] } catch (e) { return [] }
}
function getLocal(key) {
  try { return wx.getStorageSync(key) || [] } catch (e) { return [] }
}

// ============================================================
// 点餐：分类 / 菜品 / 购物车 / 下单
// ============================================================

// 菜品分类（顾客端仅上架）
function getCategories() {
  if (!cloudReady()) { warnLocal(); return Promise.resolve(LOCAL_CATEGORIES.slice()) }
  const db = wx.cloud.database()
  return db.collection('categories').where({ status: 'on' }).orderBy('sort', 'asc').get()
    .then(res => (res.data && res.data.length) ? res.data : LOCAL_CATEGORIES.slice())
    .catch(() => LOCAL_CATEGORIES.slice())
}

// 菜品（顾客端仅上架且未售罄）
function getDishes() {
  if (!cloudReady()) { warnLocal(); return Promise.resolve(LOCAL_DISHES.slice()) }
  const db = wx.cloud.database()
  return db.collection('dishes').where({ status: 'on' }).orderBy('sort', 'asc').get()
    .then(res => (res.data && res.data.length) ? res.data : LOCAL_DISHES.slice())
    .catch(() => LOCAL_DISHES.slice())
}

// 购物车（本地存储）
function getCart() {
  return getLocal(CART_KEY)
}
function saveCart(items) {
  wx.setStorageSync(CART_KEY, items || [])
  return items || []
}
function clearCart() {
  wx.setStorageSync(CART_KEY, [])
}

// 提交点餐订单
function submitOrder(payload) {
  if (!cloudReady()) {
    warnLocal()
    const all = getLocal(ORDER_KEY)
    const record = Object.assign({}, payload, {
      _id: 'local_order_' + Date.now(),
      orderNo: 'SN' + Date.now(),
      status: 'pending',
      createTime: Date.now()
    })
    all.unshift(record)
    wx.setStorageSync(ORDER_KEY, all)
    return Promise.resolve({ ok: true, order: record, local: true })
  }
  return call('order', { action: 'submit', payload })
}

// 我的点餐订单
function getMyOrders() {
  if (!cloudReady()) {
    const openid = (getApp().globalData.userInfo || {}).openid
    return Promise.resolve(getLocal(ORDER_KEY).filter(a => a.openid === openid))
  }
  const db = wx.cloud.database()
  return db.collection('orders').orderBy('createTime', 'desc').limit(50).get()
    .then(res => res.data).catch(() => [])
}

// 全部点餐订单（管理端）
function getAllOrders() {
  if (!cloudReady()) return Promise.resolve(getLocal(ORDER_KEY))
  return call('order', { action: 'listAll' }).then(res => res.list || [])
}
// 更新点餐订单状态（管理端）
function updateOrderStatus(id, status) {
  if (!cloudReady()) {
    const all = getLocal(ORDER_KEY)
    const rec = all.find(a => a._id === id)
    if (rec) { rec.status = status; wx.setStorageSync(ORDER_KEY, all) }
    return Promise.resolve({ ok: true, local: true })
  }
  return call('order', { action: 'updateStatus', id, status })
}

// 菜品管理（管理端）
function listAllDishes() {
  if (!cloudReady()) return Promise.resolve(LOCAL_DISHES.slice())
  return call('manage', { action: 'listDishes' }).then(res => res.list || [])
}
function listAllCategories() {
  if (!cloudReady()) return Promise.resolve(LOCAL_CATEGORIES.slice())
  return call('manage', { action: 'listCategories' }).then(res => res.list || [])
}
function saveDish(dish) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后保存' })
  return call('manage', { action: 'saveDish', dish })
}
function deleteDish(id) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后删除' })
  return call('manage', { action: 'deleteDish', id })
}
function saveCategory(cat) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后保存' })
  return call('manage', { action: 'saveCategory', cat })
}
function deleteCategory(id) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后删除' })
  return call('manage', { action: 'deleteCategory', id })
}

// ============================================================
// 社区团购：团购列表 / 参团 / 地址簿
// ============================================================

function getGroupons() {
  if (!cloudReady()) { warnLocal(); return Promise.resolve(LOCAL_GROUPONS.slice()) }
  const db = wx.cloud.database()
  return db.collection('groupons').where({ status: 'ongoing' }).get()
    .then(res => (res.data && res.data.length) ? res.data : LOCAL_GROUPONS.slice())
    .catch(() => LOCAL_GROUPONS.slice())
}
// 管理端：全部团购
function listAllGroupons() {
  if (!cloudReady()) return Promise.resolve(LOCAL_GROUPONS.slice())
  return call('manage', { action: 'listGroupons' }).then(res => res.list || [])
}
// 开团 / 更新团购（管理端）
function saveGroupon(groupon) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后保存' })
  return call('manage', { action: 'saveGroupon', groupon })
}
function deleteGroupon(id) {
  if (!cloudReady()) return Promise.resolve({ ok: false, msg: '需开通云开发后删除' })
  return call('manage', { action: 'deleteGroupon', id })
}

// 参团下单
function joinGroupon(payload) {
  if (!cloudReady()) {
    warnLocal()
    const all = getLocal(GROUPORDER_KEY)
    const record = Object.assign({}, payload, {
      _id: 'local_go_' + Date.now(),
      status: 'pending',
      createTime: Date.now()
    })
    all.unshift(record)
    wx.setStorageSync(GROUPORDER_KEY, all)
    return Promise.resolve({ ok: true, order: record, local: true })
  }
  return call('groupon', { action: 'join', payload })
}

// 我的团购订单
function getMyGroupOrders() {
  if (!cloudReady()) {
    const openid = (getApp().globalData.userInfo || {}).openid
    return Promise.resolve(getLocal(GROUPORDER_KEY).filter(a => a.openid === openid))
  }
  const db = wx.cloud.database()
  return db.collection('groupOrders').orderBy('createTime', 'desc').limit(50).get()
    .then(res => res.data).catch(() => [])
}
// 全部团购订单（管理端）
function getAllGroupOrders() {
  if (!cloudReady()) return Promise.resolve(getLocal(GROUPORDER_KEY))
  return call('groupon', { action: 'listOrders' }).then(res => res.list || [])
}
// 更新团购订单状态（管理端）
function updateGroupOrderStatus(id, status) {
  if (!cloudReady()) {
    const all = getLocal(GROUPORDER_KEY)
    const rec = all.find(a => a._id === id)
    if (rec) { rec.status = status; wx.setStorageSync(GROUPORDER_KEY, all) }
    return Promise.resolve({ ok: true, local: true })
  }
  return call('groupon', { action: 'updateStatus', id, status })
}

// ---------- 地址簿 ----------
function getAddresses() {
  if (!cloudReady()) { warnLocal(); return Promise.resolve(getLocal(ADDR_KEY)) }
  const db = wx.cloud.database()
  return db.collection('addresses').get()
    .then(res => res.data).catch(() => getLocal(ADDR_KEY))
}
function saveAddress(addr) {
  if (!cloudReady()) {
    const all = getLocal(ADDR_KEY)
    if (addr._id) {
      const i = all.findIndex(a => a._id === addr._id)
      if (i >= 0) all[i] = addr
    } else {
      addr._id = 'local_addr_' + Date.now()
      if (addr.isDefault) all.forEach(a => { a.isDefault = false })
      all.push(addr)
    }
    wx.setStorageSync(ADDR_KEY, all)
    return Promise.resolve({ ok: true, local: true })
  }
  return call('manage', { action: 'saveAddress', addr })
}
function deleteAddress(id) {
  if (!cloudReady()) {
    const all = getLocal(ADDR_KEY).filter(a => a._id !== id)
    wx.setStorageSync(ADDR_KEY, all)
    return Promise.resolve({ ok: true, local: true })
  }
  return call('manage', { action: 'deleteAddress', id })
}

module.exports = {
  cloudReady, login, checkAdmin, getServices, listServices, getConfig,
  getSlotOccupancy, book, cancelBook, getMyAppointments, getAllAppointments,
  updateAppointmentStatus, saveService, deleteService, uploadImage,
  // 点餐
  getCategories, getDishes, getCart, saveCart, clearCart,
  submitOrder, getMyOrders, getAllOrders, updateOrderStatus,
  listAllDishes, listAllCategories, saveDish, deleteDish, saveCategory, deleteCategory,
  // 团购
  getGroupons, listAllGroupons, saveGroupon, deleteGroupon,
  joinGroupon, getMyGroupOrders, getAllGroupOrders, updateGroupOrderStatus,
  // 地址簿
  getAddresses, saveAddress, deleteAddress
}
