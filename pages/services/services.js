const cloud = require('../../utils/cloud.js')

Page({
  data: { services: [] },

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
    const id = e.currentTarget.dataset.id
    getApp().globalData.pendingServiceId = id
    wx.switchTab({ url: '/pages/booking/booking' })
  }
})
