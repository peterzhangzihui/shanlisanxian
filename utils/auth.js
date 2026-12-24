/**
 * 登录态与授权管理
 */
const cloud = require('./cloud.js')

function getUserInfo() {
  return getApp().globalData.userInfo || null
}

function isLoggedIn() {
  const u = getUserInfo()
  return !!(u && u.openid)
}

// 保存登录态（本地缓存 + 全局）
function setUserInfo(info) {
  getApp().globalData.userInfo = info
  try { wx.setStorageSync('userInfo', info) } catch (e) {}
}

function logout() {
  getApp().globalData.userInfo = null
  getApp().globalData.isAdmin = false
  try { wx.removeStorageSync('userInfo') } catch (e) {}
}

// 使用后端返回的头像昵称完成登录（云函数 login 获取 openid）
function doLogin(nickName, avatarUrl) {
  return cloud.login({ nickName, avatarUrl }).then(info => {
    if (info) setUserInfo(info)
    return info
  })
}

function checkAdmin() {
  if (!isLoggedIn()) return Promise.resolve(false)
  return cloud.checkAdmin().then(ok => {
    getApp().globalData.isAdmin = ok
    return ok
  })
}

// 登录拦截：未登录时提示并跳转「我的」完成授权，返回 false
function ensureLogin(tip) {
  if (isLoggedIn()) return true
  wx.showToast({ title: tip || '请先登录', icon: 'none' })
  setTimeout(() => { wx.switchTab({ url: '/pages/profile/profile' }) }, 600)
  return false
}

module.exports = { getUserInfo, isLoggedIn, setUserInfo, logout, doLogin, checkAdmin, ensureLogin }
