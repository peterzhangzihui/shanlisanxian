const cloud = require('../../utils/cloud.js')

const EMPTY = { name: '', phone: '', province: '广东省', city: '', detail: '', isDefault: false }

Page({
  data: {
    addresses: [],
    showEditor: false,
    editingId: '',
    form: Object.assign({}, EMPTY)
  },

  onLoad() { this.load() },
  onShow() { this.load() },

  load() {
    cloud.getAddresses().then(list => this.setData({ addresses: list }))
  },

  openEditor() { this.setData({ editingId: '', form: Object.assign({}, EMPTY), showEditor: true }) },
  closeEditor() { this.setData({ showEditor: false }) },
  noop() {},
  onField(e) { this.setData({ ['form.' + e.currentTarget.dataset.k]: e.detail.value }) },
  onDefault(e) { this.setData({ 'form.isDefault': e.detail.value }) },

  edit(e) {
    const id = e.currentTarget.dataset.id
    const addr = this.data.addresses.find(a => a._id === id)
    if (!addr) return
    this.setData({ editingId: id, form: Object.assign({}, addr), showEditor: true })
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除地址', content: '确定删除该收货地址吗？',
      success: res => {
        if (!res.confirm) return
        cloud.deleteAddress(id).then(r => {
          if (r.ok !== false) { wx.showToast({ title: '已删除', icon: 'success' }); this.load() }
          else wx.showToast({ title: r.msg || '删除失败', icon: 'none' })
        })
      }
    })
  },

  save() {
    const f = this.data.form
    if (!f.name.trim()) { wx.showToast({ title: '请输入收货人', icon: 'none' }); return }
    if (!f.phone.trim()) { wx.showToast({ title: '请输入电话', icon: 'none' }); return }
    if (!f.detail.trim()) { wx.showToast({ title: '请输入详细地址', icon: 'none' }); return }
    const payload = Object.assign({}, f, {
      _id: this.data.editingId || undefined,
      name: f.name.trim(), phone: f.phone.trim(),
      province: f.province.trim(), city: f.city.trim(), detail: f.detail.trim()
    })
    cloud.saveAddress(payload).then(r => {
      if (r.ok !== false) {
        wx.showToast({ title: '已保存', icon: 'success' })
        this.setData({ showEditor: false })
        this.load()
      } else {
        wx.showToast({ title: r.msg || '保存失败', icon: 'none' })
      }
    })
  },

  // 从团购页进入时，选中后返回
  pick(e) {
    const id = e.currentTarget.dataset.id
    const addr = this.data.addresses.find(a => a._id === id)
    if (!addr) return
    // 设为默认并返回
    if (!addr.isDefault) {
      cloud.saveAddress(Object.assign({}, addr, { isDefault: true })).then(() => {
        this.load()
        wx.navigateBack()
      })
    } else {
      wx.navigateBack()
    }
  }
})
