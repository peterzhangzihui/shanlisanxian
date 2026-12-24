const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

Page({
  data: {
    services: [],
    config: {},
    showAuth: false
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    // 从其他 tab 返回时刷新登录态相关展示
    this.setData({ userInfo: auth.getUserInfo() })
  },

  loadData() {
    cloud.getServices().then(list => this.setData({ services: list.slice(0, 4) }))
    cloud.getConfig().then(cfg => this.setData({ config: cfg }))
  },

  goBooking() {
    if (!auth.isLoggedIn()) { this.setData({ showAuth: true }); return }
    getApp().globalData.pendingServiceId = ''
    wx.switchTab({ url: '/pages/booking/booking' })
  },

  goServices() {
    wx.navigateTo({ url: '/pages/services/services' })
  },

  goService(e) {
    const id = e.currentTarget.dataset.id
    if (!auth.isLoggedIn()) { this.setData({ showAuth: true }); return }
    getApp().globalData.pendingServiceId = id
    wx.switchTab({ url: '/pages/booking/booking' })
  },

  closeAuth() { this.setData({ showAuth: false }) },
  onLoginSuccess() {
    this.setData({ showAuth: false })
    getApp().globalData.pendingServiceId = ''
    wx.switchTab({ url: '/pages/booking/booking' })
  }
})
