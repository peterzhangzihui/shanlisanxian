const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')
const dateUtil = require('../../utils/date.js')

Page({
  data: {
    currentStep: 1,
    services: [],
    serviceId: '',
    selectedService: {},
    days: [],
    date: '',
    dateLabel: '',
    slotList: [],
    timeSlot: '',
    canSubmit: false,
    config: { timeSlots: [] }
  },

  onLoad() {
    this.loadBaseData()
  },

  onShow() {
    if (!auth.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.switchTab({ url: '/pages/profile/profile' }), 600)
      return
    }
    // 读取从首页/服务页带入的预选服务（switchTab 无法带参）
    const pendingId = getApp().globalData.pendingServiceId
    if (pendingId) {
      getApp().globalData.pendingServiceId = ''
      this.applyPendingService(pendingId)
    }
  },

  loadBaseData() {
    Promise.all([cloud.getServices(), cloud.getConfig()]).then(([services, config]) => {
      const days = dateUtil.availableDays(config.advanceDays, config.closeWeekdays)
      const slotList = (config.timeSlots || []).map(t => ({ t }))
      this.setData({ services, days, slotList, config }, () => {
        // 数据加载完成后，处理可能已到达的预选服务
        const pendingId = getApp().globalData.pendingServiceId
        if (pendingId) {
          getApp().globalData.pendingServiceId = ''
          this.applyPendingService(pendingId)
        }
      })
    })
  },

  applyPendingService(id) {
    const valid = this.data.services.some(s => s._id === id)
    this.setData({
      serviceId: valid ? id : '',
      selectedService: valid ? this.data.services.find(s => s._id === id) : {},
      currentStep: valid ? 2 : 1,
      timeSlot: '',
      canSubmit: false
    })
  },

  pickService(e) {
    this.setData({ serviceId: e.currentTarget.dataset.id })
  },

  nextToDate() {
    if (!this.data.serviceId) {
      wx.showToast({ title: '请选择服务项目', icon: 'none' })
      return
    }
    const svc = this.data.services.find(s => s._id === this.data.serviceId)
    this.setData({ currentStep: 2, selectedService: svc })
  },

  prevStep() {
    this.setData({ currentStep: this.data.currentStep - 1 })
  },

  pickDate(e) {
    const date = e.currentTarget.dataset.date
    const day = this.data.days.find(d => d.date === date)
    this.setData({
      date,
      dateLabel: `${date} ${day ? day.week : ''}`
    })
  },

  nextToTime() {
    if (!this.data.date) {
      wx.showToast({ title: '请选择日期', icon: 'none' })
      return
    }
    this.setData({ currentStep: 3, timeSlot: '', canSubmit: false })
    this.loadSlots()
  },

  // 加载各时段余量
  loadSlots() {
    const { serviceId, date } = this.data
    const slots = this.data.config.timeSlots || []
    const capacity = (this.data.services.find(s => s._id === serviceId) || {}).capacity || 0
    const promises = slots.map(t =>
      cloud.getSlotOccupancy(serviceId, date, t).then(r => ({ t, r }))
    )
    Promise.all(promises).then(results => {
      const slotList = results.map(({ t, r }) => {
        const rest = Math.max(0, capacity - r.count)
        return {
          t,
          count: r.count,
          rest,
          mine: !!r.mine,
          full: rest <= 0 || !!r.mine
        }
      })
      this.setData({ slotList, canSubmit: false })
    })
  },

  pickSlot(e) {
    const t = e.currentTarget.dataset.t
    const item = this.data.slotList.find(s => s.t === t)
    if (!item || item.full) {
      wx.showToast({ title: item && item.mine ? '你已预约该时段' : '该时段已满', icon: 'none' })
      return
    }
    this.setData({ timeSlot: t, canSubmit: true })
  },

  submit() {
    const { serviceId, date, timeSlot, selectedService } = this.data
    if (!serviceId || !date || !timeSlot || !this.data.canSubmit) return
    const info = this.data.slotList.find(s => s.t === timeSlot)
    if (!info || info.full) {
      wx.showToast({ title: '该时段不可预约', icon: 'none' })
      return
    }
    const user = auth.getUserInfo() || {}
    wx.showLoading({ title: '提交中' })
    cloud.book({
      openid: user.openid,
      serviceId,
      serviceName: selectedService.name,
      date,
      timeSlot,
      capacity: selectedService.capacity,
      userInfo: { nickName: user.nickName, avatarUrl: user.avatarUrl }
    }).then(res => {
      wx.hideLoading()
      if (res.ok) {
        wx.showToast({ title: '预约已提交', icon: 'success' })
        setTimeout(() => {
          wx.navigateTo({ url: '/pages/orders/orders?tab=appointment' })
        }, 800)
      } else {
        wx.showToast({ title: res.msg || '预约失败', icon: 'none' })
        this.loadSlots()
      }
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({ title: '网络异常，请重试', icon: 'none' })
    })
  }
})
