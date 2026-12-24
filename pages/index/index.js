const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

Page({
  data: {
    services: [],
    config: {}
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
    getApp().globalData.pendingServiceId = ''
    wx.switchTab({ url: '/pages/booking/booking' })
  },

  goServices() {
    wx.navigateTo({ url: '/pages/services/services' })
  },

  goService(e) {
    const id = e.currentTarget.dataset.id
    getApp().globalData.pendingServiceId = id
    wx.switchTab({ url: '/pages/booking/booking' })
  }
})
