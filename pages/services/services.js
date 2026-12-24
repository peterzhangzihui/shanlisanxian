const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

Page({
  data: { services: [], showAuth: false },

  onLoad() { this.loadData() },
  onPullDownRefresh() {
    this.loadData(() => wx.stopPullDownRefresh())
  },

  loadData(done) {
    cloud.getServices().then(list => {
      this.setData({ services: list })
      done && done()
    })
  },

  goBook(e) {
    if (!auth.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      wx.switchTab({ url: '/pages/profile/profile' })
      return
    }
    const id = e.currentTarget.dataset.id
    getApp().globalData.pendingServiceId = id
    wx.switchTab({ url: '/pages/booking/booking' })
  }
})
