const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

function fmtRemaining(deadline) {
  const diff = deadline - Date.now()
  if (diff <= 0) return '已截止'
  const days = Math.floor(diff / (24 * 3600 * 1000))
  const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000))
  if (days > 0) return '剩 ' + days + ' 天'
  if (hours > 0) return '剩 ' + hours + ' 小时'
  return '即将截止'
}

Page({
  data: {
    groupons: [],
    config: {},
    showJoin: false,
    current: {},
    qty: 1,
    defaultAddress: null,
    deliveryFee: 0,
    deliveryFeeText: '',
    totalAmount: 0
  },

  onLoad() {
    Promise.all([cloud.getGroupons(), cloud.getConfig()]).then(([groupons, config]) => {
      const list = groupons.map(g => {
        const progress = Math.min(100, Math.round((g.currentCount / (g.minCount || 5)) * 100))
        return Object.assign({}, g, { progress, remaining: fmtRemaining(g.deadline) })
      })
      this.setData({ groupons: list, config })
    })
  },

  onShow() {
    if (!auth.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.switchTab({ url: '/pages/profile/profile' }), 600)
      return
    }
    // 刷新默认地址
    cloud.getAddresses().then(list => {
      const def = list.find(a => a.isDefault) || list[0] || null
      this.setData({ defaultAddress: def })
    })
  },

  // 根据地址城市计算配送费
  calcDeliveryFee(city) {
    const config = this.data.config
    const fees = config.deliveryFees || []
    const hit = fees.find(f => f.city === city)
    return hit ? hit.fee : (config.deliveryDefaultFee || 0)
  },

  openJoin(e) {
    const id = e.currentTarget.dataset.id
    const current = this.data.groupons.find(g => g._id === id)
    if (!current) return
    const fee = this.calcDeliveryFee((this.data.defaultAddress || {}).city)
    this.setData({ showJoin: true, current, qty: 1, deliveryFee: fee, totalAmount: current.groupPrice + fee })
  },
  closeJoin() { this.setData({ showJoin: false }) },
  noop() {},

  qtyPlus() { this.setData({ qty: this.data.qty + 1 }, () => this.updateTotal()) },
  qtyMinus() {
    if (this.data.qty <= 1) return
    this.setData({ qty: this.data.qty - 1 }, () => this.updateTotal())
  },
  updateTotal() {
    const { qty, current, deliveryFee } = this.data
    this.setData({ totalAmount: current.groupPrice * qty + deliveryFee })
  },

  goAddress() {
    wx.navigateTo({ url: '/pages/address/address?from=groupbuy' })
  },

  submitJoin() {
    const { current, qty, defaultAddress, deliveryFee } = this.data
    if (!defaultAddress) {
      wx.showToast({ title: '请先选择收货地址', icon: 'none' })
      return
    }
    const user = auth.getUserInfo() || {}
    wx.showLoading({ title: '提交中' })
    cloud.joinGroupon({
      openid: user.openid,
      grouponId: current._id,
      grouponTitle: current.title,
      qty,
      deliveryFee,
      receiverName: defaultAddress.name,
      receiverPhone: defaultAddress.phone,
      receiverAddress: (defaultAddress.province + ' ' + defaultAddress.city + ' ' + defaultAddress.detail).trim()
    }).then(res => {
      wx.hideLoading()
      if (res.ok) {
        this.setData({ showJoin: false })
        wx.showToast({ title: '参团成功', icon: 'success' })
        setTimeout(() => wx.navigateTo({ url: '/pages/orders/orders?tab=group' }), 800)
      } else {
        wx.showToast({ title: res.msg || '参团失败', icon: 'none' })
      }
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({ title: '网络异常，请重试', icon: 'none' })
    })
  }
})
