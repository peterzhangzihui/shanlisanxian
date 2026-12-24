const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

const APPT_STATUS = { pending: '待确认', confirmed: '已确认', cancelled: '已取消', completed: '已完成' }
const ORDER_STATUS = { pending: '待接单', confirmed: '备餐中', completed: '已完成', cancelled: '已取消' }
const GROUP_STATUS = { pending: '待成团', confirmed: '待配送', delivering: '配送中', completed: '已完成', cancelled: '已取消' }
const SOURCE_TEXT = { appointment: '预约预点', dinein: '到店堂食', takeout: '到店自取' }

function fmtTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = n => (n < 10 ? '0' : '') + n
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

Page({
  data: {
    tab: 'appointment',
    apptStatus: APPT_STATUS,
    orderStatus: ORDER_STATUS,
    groupStatus: GROUP_STATUS,
    appointments: [],
    orders: [],
    groupOrders: []
  },

  onLoad(options) {
    if (options.tab && ['appointment', 'order', 'group'].indexOf(options.tab) !== -1) {
      this.setData({ tab: options.tab })
    }
    this.loadAll()
  },
  onShow() { this.loadAll() },
  onPullDownRefresh() { this.loadAll(() => wx.stopPullDownRefresh()) },

  switchTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }) },

  loadAll(done) {
    if (!auth.isLoggedIn()) {
      this.setData({ appointments: [], orders: [], groupOrders: [] })
      done && done()
      return
    }
    Promise.all([
      cloud.getMyAppointments(),
      cloud.getMyOrders(),
      cloud.getMyGroupOrders()
    ]).then(([appointments, orders, groupOrders]) => {
      this.setData({
        appointments: appointments.map(a => Object.assign({}, a, { createTimeStr: fmtTime(a.createTime) })),
        orders: orders.map(o => Object.assign({}, o, {
          createTimeStr: fmtTime(o.createTime),
          sourceText: SOURCE_TEXT[o.source] || o.source
        })),
        groupOrders: groupOrders.map(g => Object.assign({}, g, { createTimeStr: fmtTime(g.createTime) }))
      })
      done && done()
    })
  }
})
