const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

const STATUS_TEXT = { pending: '待确认', confirmed: '已确认', cancelled: '已取消', completed: '已完成' }

function fmtTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = n => (n < 10 ? '0' : '') + n
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

Page({
  data: {
    filters: [
      { key: 'all', label: '全部' },
      { key: 'pending', label: '待确认' },
      { key: 'confirmed', label: '已确认' },
      { key: 'completed', label: '已完成' },
      { key: 'cancelled', label: '已取消' }
    ],
    filter: 'all',
    statusText: STATUS_TEXT,
    all: [],
    list: []
  },

  onLoad() { this.loadData() },
  onShow() { this.loadData() },
  onPullDownRefresh() { this.loadData(() => wx.stopPullDownRefresh()) },

  loadData(done) {
    if (!auth.isLoggedIn()) {
      this.setData({ all: [], list: [] })
      done && done()
      return
    }
    cloud.getMyAppointments().then(list => {
      const all = list.map(a => Object.assign({}, a, { createTimeStr: fmtTime(a.createTime) }))
      this.setData({ all }, () => this.applyFilter())
      done && done()
    })
  },

  switchTab(e) {
    this.setData({ filter: e.currentTarget.dataset.key }, () => this.applyFilter())
  },

  applyFilter() {
    const { all, filter } = this.data
    const list = filter === 'all' ? all : all.filter(a => a.status === filter)
    this.setData({ list })
  },

  cancel(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消预约',
      content: '确定要取消这条预约吗？取消后名额将释放。',
      confirmColor: '#C05B4B',
      success: res => {
        if (!res.confirm) return
        wx.showLoading({ title: '处理中' })
        cloud.cancelBook(id).then(r => {
          wx.hideLoading()
          if (r.ok !== false) {
            wx.showToast({ title: '已取消', icon: 'success' })
            this.loadData()
          } else {
            wx.showToast({ title: r.msg || '取消失败', icon: 'none' })
          }
        })
      }
    })
  }
})
