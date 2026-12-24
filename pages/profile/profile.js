const auth = require('../../utils/auth.js')
const cloud = require('../../utils/cloud.js')

Page({
  data: {
    userInfo: null,
    isAdmin: false,
    showAuth: false,
    stats: { total: 0, active: 0, completed: 0 }
  },

  onShow() {
    const userInfo = auth.getUserInfo()
    this.setData({ userInfo }, () => {
      if (userInfo) {
        this.loadStats()
        auth.checkAdmin().then(ok => this.setData({ isAdmin: ok }))
      } else {
        this.setData({ stats: { total: 0, active: 0, completed: 0 }, isAdmin: false })
      }
    })
  },

  loadStats() {
    Promise.all([
      cloud.getMyAppointments(),
      cloud.getMyOrders(),
      cloud.getMyGroupOrders()
    ]).then(([appts, orders, groups]) => {
      const all = [
        ...appts.map(a => Object.assign({}, a, { type: 'appt' })),
        ...orders.map(o => Object.assign({}, o, { type: 'order' })),
        ...groups.map(g => Object.assign({}, g, { type: 'group' }))
      ]
      const activeStatus = ['pending', 'confirmed', 'delivering']
      this.setData({
        stats: {
          total: all.length,
          active: all.filter(a => activeStatus.indexOf(a.status) !== -1).length,
          completed: all.filter(a => a.status === 'completed').length
        }
      })
    })
  },

  openAuth() { this.setData({ showAuth: true }) },
  closeAuth() { this.setData({ showAuth: false }) },
  onLoginSuccess() {
    this.setData({ showAuth: false })
    this.onShow()
  },

  goOrders() { wx.navigateTo({ url: '/pages/orders/orders' }) },
  goAddress() { wx.navigateTo({ url: '/pages/address/address' }) },
  goServices() { wx.navigateTo({ url: '/pages/services/services' }) },

  goAdmin() {
    if (!auth.isLoggedIn()) { this.setData({ showAuth: true }); return }
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可进入', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/admin' })
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '确定退出当前账号吗？',
      success: res => {
        if (!res.confirm) return
        auth.logout()
        this.setData({ userInfo: null, isAdmin: false, stats: { total: 0, active: 0, completed: 0 } })
        wx.showToast({ title: '已退出', icon: 'success' })
      }
    })
  }
})
