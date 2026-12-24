const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

const STATUS_TEXT = { pending: '待确认', confirmed: '已确认', cancelled: '已取消', completed: '已完成' }
const ORDER_STATUS = { pending: '待接单', confirmed: '备餐中', completed: '已完成', cancelled: '已取消' }
const GROUP_STATUS = { pending: '待成团', confirmed: '待配送', delivering: '配送中', completed: '已完成', cancelled: '已取消' }
const SOURCE_TEXT = { appointment: '预约预点', dinein: '到店堂食', takeout: '到店自取' }

function fmtTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = n => (n < 10 ? '0' : '') + n
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function fmtDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = n => (n < 10 ? '0' : '') + n
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const EMPTY_FORM = { name: '', desc: '', price: '', duration: '', capacity: '', image: '', imageFileID: '' }
const EMPTY_DISH = { name: '', desc: '', categoryId: '', price: '', unit: '份', image: '', imageFileID: '' }
const EMPTY_GROUPON = { title: '', desc: '', image: '', imageFileID: '', originalPrice: '', groupPrice: '', unit: '份', minCount: '5', deadlineDate: '' }

Page({
  data: {
    authorized: false,
    tab: 'appointments',
    aFilter: 'all',
    statusText: STATUS_TEXT,
    orderStatus: ORDER_STATUS,
    groupStatus: GROUP_STATUS,
    stats: { pending: 0, confirmed: 0, completed: 0, total: 0 },
    allAppointments: [],
    appointmentList: [],
    orderList: [],
    groupOrderList: [],
    serviceList: [],
    dishList: [],
    grouponList: [],
    categoryList: [],
    categoryNames: [],
    catIndex: 0,
    // 服务编辑
    showEditor: false,
    editingId: '',
    form: Object.assign({}, EMPTY_FORM),
    // 菜品编辑
    showDishEditor: false,
    dishEditingId: '',
    dishForm: Object.assign({}, EMPTY_DISH),
    // 团购编辑
    showGrouponEditor: false,
    grouponEditingId: '',
    grouponForm: Object.assign({}, EMPTY_GROUPON),
    saving: false
  },

  onLoad() {
    auth.checkAdmin().then(ok => {
      this.setData({ authorized: ok }, () => {
        if (ok) this.loadAll()
      })
    })
  },

  onShow() {
    if (this.data.authorized) this.loadAll()
  },

  loadAll() {
    this.loadAppointments()
    this.loadOrders()
    this.loadGroupOrders()
    this.loadCategories()
    this.loadDishes()
    this.loadGroupons()
    cloud.listServices().then(list => this.setData({ serviceList: list }))
  },

  // ---------- 预约 ----------
  loadAppointments() {
    cloud.getAllAppointments().then(list => {
      const all = list.map(a => Object.assign({}, a, { createTimeStr: fmtTime(a.createTime) }))
      this.setData({ allAppointments: all }, () => {
        this.applyAFilter()
        this.recomputeStats()
      })
    })
  },

  switchTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }) },
  setAFilter(e) { this.setData({ aFilter: e.currentTarget.dataset.k }, () => this.applyAFilter()) },
  applyAFilter() {
    const { allAppointments, aFilter } = this.data
    const list = aFilter === 'all' ? allAppointments : allAppointments.filter(a => a.status === aFilter)
    this.setData({ appointmentList: list })
  },

  updateStatus(e) {
    const { id, s } = e.currentTarget.dataset
    cloud.updateAppointmentStatus(id, s).then(r => {
      if (r.ok !== false) {
        wx.showToast({ title: '已更新', icon: 'success' })
        this.loadAppointments()
      } else {
        wx.showToast({ title: r.msg || '更新失败', icon: 'none' })
      }
    })
  },

  // ---------- 点餐订单 ----------
  loadOrders() {
    cloud.getAllOrders().then(list => {
      const orders = list.map(o => Object.assign({}, o, {
        createTimeStr: fmtTime(o.createTime),
        sourceText: SOURCE_TEXT[o.source] || o.source,
        itemsText: (o.items || []).map(it => it.name + '×' + it.qty).join('、'),
        totalPrice: o.totalPrice != null ? o.totalPrice : (o.items || []).reduce((s, it) => s + it.price * it.qty, 0)
      }))
      this.setData({ orderList: orders }, () => this.recomputeStats())
    })
  },

  updateOrderStatus(e) {
    const { id, s } = e.currentTarget.dataset
    cloud.updateOrderStatus(id, s).then(r => {
      if (r.ok !== false) {
        wx.showToast({ title: '已更新', icon: 'success' })
        this.loadOrders()
      } else {
        wx.showToast({ title: r.msg || '更新失败', icon: 'none' })
      }
    })
  },

  // ---------- 团购订单 ----------
  loadGroupOrders() {
    cloud.getAllGroupOrders().then(list => {
      const groupOrderList = list.map(g => Object.assign({}, g, { createTimeStr: fmtTime(g.createTime) }))
      this.setData({ groupOrderList }, () => this.recomputeStats())
    })
  },

  updateGroupOrderStatus(e) {
    const { id, s } = e.currentTarget.dataset
    cloud.updateGroupOrderStatus(id, s).then(r => {
      if (r.ok !== false) {
        wx.showToast({ title: '已更新', icon: 'success' })
        this.loadGroupOrders()
      } else {
        wx.showToast({ title: r.msg || '更新失败', icon: 'none' })
      }
    })
  },

  // ---------- 概览统计（三类订单合计） ----------
  recomputeStats() {
    const { allAppointments, orderList, groupOrderList } = this.data
    const c = (list, s) => list.filter(x => x.status === s).length
    const confirmed = c(allAppointments, 'confirmed') + c(orderList, 'confirmed') +
      c(groupOrderList, 'confirmed') + c(groupOrderList, 'delivering')
    this.setData({
      stats: {
        pending: c(allAppointments, 'pending') + c(orderList, 'pending') + c(groupOrderList, 'pending'),
        confirmed,
        completed: c(allAppointments, 'completed') + c(orderList, 'completed') + c(groupOrderList, 'completed'),
        total: allAppointments.length + orderList.length + groupOrderList.length
      }
    })
  },

  // ---------- 菜品管理 ----------
  loadCategories() {
    cloud.listAllCategories().then(list => {
      this.setData({ categoryList: list, categoryNames: list.map(c => c.name) })
    })
  },
  loadDishes() {
    cloud.listAllDishes().then(list => this.setData({ dishList: list }))
  },

  catName(id) {
    const c = this.data.categoryList.find(x => x._id === id)
    return c ? c.name : ''
  },

  openDishAdd() {
    this.setData({ dishEditingId: '', dishForm: Object.assign({}, EMPTY_DISH), catIndex: 0, showDishEditor: true })
  },
  editDish(e) {
    const id = e.currentTarget.dataset.id
    const d = this.data.dishList.find(x => x._id === id)
    if (!d) return
    const catIndex = this.data.categoryList.findIndex(c => c._id === d.categoryId)
    this.setData({
      dishEditingId: id,
      dishForm: {
        name: d.name, desc: d.desc, categoryId: d.categoryId,
        price: String(d.price), unit: d.unit || '份',
        image: d.imageFileID || d.image, imageFileID: d.imageFileID || ''
      },
      catIndex: catIndex >= 0 ? catIndex : 0,
      showDishEditor: true
    })
  },
  closeDishEditor() { this.setData({ showDishEditor: false }) },
  onDishField(e) {
    this.setData({ ['dishForm.' + e.currentTarget.dataset.k]: e.detail.value })
  },
  onPickCat(e) {
    const idx = Number(e.detail.value)
    const c = this.data.categoryList[idx]
    this.setData({ catIndex: idx, 'dishForm.categoryId': c ? c._id : '' })
  },
  chooseDishImage() { this.uploadTo('dishForm') },

  saveDish() {
    const f = this.data.dishForm
    if (!f.name.trim()) { wx.showToast({ title: '请输入菜品名', icon: 'none' }); return }
    if (!f.categoryId) { wx.showToast({ title: '请选择分类', icon: 'none' }); return }
    this.setData({ saving: true })
    const payload = {
      _id: this.data.dishEditingId || undefined,
      name: f.name.trim(),
      desc: f.desc.trim(),
      categoryId: f.categoryId,
      price: Number(f.price) || 0,
      unit: f.unit.trim() || '份',
      image: f.image,
      imageFileID: f.imageFileID || '',
      sort: this.data.dishList.length + 1,
      status: 'on',
      soldOut: false
    }
    cloud.saveDish(payload).then(r => {
      this.setData({ saving: false })
      if (r.ok !== false) {
        wx.showToast({ title: '已保存', icon: 'success' })
        this.setData({ showDishEditor: false })
        this.loadDishes()
      } else {
        wx.showToast({ title: r.msg || '保存失败', icon: 'none' })
      }
    })
  },

  deleteDish(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除菜品', content: '确定删除该菜品吗？',
      success: res => {
        if (!res.confirm) return
        cloud.deleteDish(id).then(r => {
          if (r.ok !== false) {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadDishes()
          } else {
            wx.showToast({ title: r.msg || '删除失败', icon: 'none' })
          }
        })
      }
    })
  },

  // ---------- 团购管理 ----------
  loadGroupons() {
    cloud.listAllGroupons().then(list => this.setData({ grouponList: list }))
  },

  openGrouponAdd() {
    this.setData({ grouponEditingId: '', grouponForm: Object.assign({}, EMPTY_GROUPON), showGrouponEditor: true })
  },
  editGroupon(e) {
    const id = e.currentTarget.dataset.id
    const g = this.data.grouponList.find(x => x._id === id)
    if (!g) return
    this.setData({
      grouponEditingId: id,
      grouponForm: {
        title: g.title, desc: g.desc,
        image: g.imageFileID || g.image, imageFileID: g.imageFileID || '',
        originalPrice: String(g.originalPrice), groupPrice: String(g.groupPrice),
        unit: g.unit || '份', minCount: String(g.minCount != null ? g.minCount : 5),
        deadlineDate: fmtDate(g.deadline)
      },
      showGrouponEditor: true
    })
  },
  closeGrouponEditor() { this.setData({ showGrouponEditor: false }) },
  onGrouponField(e) {
    this.setData({ ['grouponForm.' + e.currentTarget.dataset.k]: e.detail.value })
  },
  onPickDeadline(e) {
    this.setData({ 'grouponForm.deadlineDate': e.detail.value })
  },
  chooseGrouponImage() { this.uploadTo('grouponForm') },

  saveGroupon() {
    const f = this.data.grouponForm
    if (!f.title.trim()) { wx.showToast({ title: '请输入标题', icon: 'none' }); return }
    this.setData({ saving: true })
    const existing = this.data.grouponEditingId
      ? this.data.grouponList.find(g => g._id === this.data.grouponEditingId)
      : null
    const deadline = f.deadlineDate
      ? new Date(f.deadlineDate.replace(/-/g, '/') + ' 23:59:59').getTime()
      : (Date.now() + 3 * 24 * 3600 * 1000)
    const payload = {
      _id: existing ? existing._id : undefined,
      title: f.title.trim(),
      desc: f.desc.trim(),
      image: f.image,
      imageFileID: f.imageFileID || '',
      originalPrice: Number(f.originalPrice) || 0,
      groupPrice: Number(f.groupPrice) || 0,
      unit: f.unit.trim() || '份',
      minCount: Number(f.minCount) || 5,
      currentCount: existing ? (existing.currentCount || 0) : 0,
      deadline,
      status: existing ? existing.status : 'ongoing'
    }
    cloud.saveGroupon(payload).then(r => {
      this.setData({ saving: false })
      if (r.ok !== false) {
        wx.showToast({ title: '已保存', icon: 'success' })
        this.setData({ showGrouponEditor: false })
        this.loadGroupons()
      } else {
        wx.showToast({ title: r.msg || '保存失败', icon: 'none' })
      }
    })
  },

  deleteGroupon(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除团购', content: '确定删除该团购活动吗？',
      success: res => {
        if (!res.confirm) return
        cloud.deleteGroupon(id).then(r => {
          if (r.ok !== false) {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadGroupons()
          } else {
            wx.showToast({ title: r.msg || '删除失败', icon: 'none' })
          }
        })
      }
    })
  },

  // ---------- 通用图片上传 ----------
  uploadTo(formKey) {
    wx.chooseMedia({
      count: 1, mediaType: ['image'], sourceType: ['album', 'camera'],
      success: res => {
        const path = res.tempFiles[0].tempFilePath
        this.setData({ [formKey + '.image']: path })
        wx.showLoading({ title: '上传中' })
        cloud.uploadImage(path).then(r => {
          wx.hideLoading()
          if (r.ok) {
            this.setData({ [formKey + '.imageFileID']: r.fileID })
            wx.showToast({ title: '上传成功', icon: 'success' })
          } else {
            wx.showToast({ title: r.msg || '上传失败，将用本地图', icon: 'none' })
          }
        })
      }
    })
  },

  // ---------- 服务编辑 ----------
  openAdd() { this.setData({ editingId: '', form: Object.assign({}, EMPTY_FORM), showEditor: true }) },
  editService(e) {
    const id = e.currentTarget.dataset.id
    const svc = this.data.serviceList.find(s => s._id === id)
    if (!svc) return
    this.setData({
      editingId: id,
      form: {
        name: svc.name, desc: svc.desc, price: String(svc.price),
        duration: String(svc.duration), capacity: String(svc.capacity),
        image: svc.imageFileID || svc.image, imageFileID: svc.imageFileID || ''
      },
      showEditor: true
    })
  },
  closeEditor() { this.setData({ showEditor: false }) },
  noop() {},
  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.k]: e.detail.value })
  },
  chooseImage() { this.uploadTo('form') },

  saveService() {
    const f = this.data.form
    if (!f.name.trim()) { wx.showToast({ title: '请输入名称', icon: 'none' }); return }
    this.setData({ saving: true })
    const payload = {
      _id: this.data.editingId || undefined,
      name: f.name.trim(),
      desc: f.desc.trim(),
      price: Number(f.price) || 0,
      duration: Number(f.duration) || 0,
      capacity: Number(f.capacity) || 1,
      image: f.image,
      imageFileID: f.imageFileID || '',
      sort: this.data.serviceList.length + 1,
      status: 'on'
    }
    cloud.saveService(payload).then(r => {
      this.setData({ saving: false })
      if (r.ok !== false) {
        wx.showToast({ title: '已保存', icon: 'success' })
        this.setData({ showEditor: false })
        this.loadAll()
      } else {
        wx.showToast({ title: r.msg || '保存失败', icon: 'none' })
      }
    })
  },

  deleteService(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除服务', content: '确定删除该服务项目吗？',
      success: res => {
        if (!res.confirm) return
        cloud.deleteService(id).then(r => {
          if (r.ok !== false) {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadAll()
          } else {
            wx.showToast({ title: r.msg || '删除失败', icon: 'none' })
          }
        })
      }
    })
  }
})
