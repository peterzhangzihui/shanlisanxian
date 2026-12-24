const cloud = require('../../utils/cloud.js')
const auth = require('../../utils/auth.js')

Page({
  data: {
    categories: [],
    dishes: [],
    activeCat: '',
    filteredDishes: [],
    cart: {},            // { dishId: { id, name, price, qty } }
    cartList: [],
    cartCount: 0,
    cartAmount: 0,
    cartQty: {},         // 用于列表步进器显示
    showCart: false,
    remark: '',
    source: 'dinein'
  },

  onLoad() {
    Promise.all([cloud.getCategories(), cloud.getDishes()]).then(([categories, dishes]) => {
      this.setData({ categories, dishes })
      if (categories.length) {
        this.setData({ activeCat: categories[0]._id }, () => this.applyFilter())
      }
    })
    this.loadCart()
  },

  onShow() {
    if (!auth.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.switchTab({ url: '/pages/profile/profile' }), 600)
    }
  },

  pickCat(e) {
    this.setData({ activeCat: e.currentTarget.dataset.id }, () => this.applyFilter())
  },

  applyFilter() {
    const { dishes, activeCat } = this.data
    this.setData({ filteredDishes: dishes.filter(d => d.categoryId === activeCat) })
  },

  // ---------- 购物车 ----------
  loadCart() {
    const cart = cloud.getCart()
    this.setData({ cart }, () => this.refreshCart())
  },
  refreshCart() {
    const cart = this.data.cart
    const cartList = Object.keys(cart).map(k => cart[k])
    const cartCount = cartList.reduce((s, it) => s + it.qty, 0)
    const cartAmount = cartList.reduce((s, it) => s + it.price * it.qty, 0)
    const cartQty = {}
    cartList.forEach(it => { cartQty[it.id] = it.qty })
    this.setData({ cartList, cartCount, cartAmount, cartQty })
  },

  plus(e) {
    const { id, name, price } = e.currentTarget.dataset
    const cart = Object.assign({}, this.data.cart)
    if (cart[id]) cart[id].qty += 1
    else cart[id] = { id, name, price, qty: 1 }
    cloud.saveCart(Object.keys(cart).map(k => cart[k]))
    this.setData({ cart }, () => this.refreshCart())
  },
  minus(e) {
    const id = e.currentTarget.dataset.id
    const cart = Object.assign({}, this.data.cart)
    if (cart[id]) {
      cart[id].qty -= 1
      if (cart[id].qty <= 0) delete cart[id]
    }
    cloud.saveCart(Object.keys(cart).map(k => cart[k]))
    this.setData({ cart }, () => this.refreshCart())
  },

  openCart() {
    if (this.data.cartCount === 0) { wx.showToast({ title: '请先选择商品', icon: 'none' }); return }
    this.setData({ showCart: true })
  },
  closeCart() { this.setData({ showCart: false }) },
  noop() {},
  clearCart() {
    cloud.clearCart()
    this.setData({ cart: {}, showCart: false }, () => this.refreshCart())
  },
  onRemark(e) { this.setData({ remark: e.detail.value }) },
  pickSource(e) { this.setData({ source: e.currentTarget.dataset.s }) },

  submit() {
    const { cartList, cartAmount, remark, source } = this.data
    if (!cartList.length) return
    const user = auth.getUserInfo() || {}
    wx.showLoading({ title: '下单中' })
    cloud.submitOrder({
      openid: user.openid,
      source,
      items: cartList.map(it => ({ dishId: it.id, name: it.name, price: it.price, qty: it.qty })),
      remark
    }).then(res => {
      wx.hideLoading()
      if (res.ok) {
        cloud.clearCart()
        this.setData({ cart: {}, showCart: false, remark: '' }, () => this.refreshCart())
        wx.showToast({ title: '下单成功', icon: 'success' })
        setTimeout(() => wx.navigateTo({ url: '/pages/orders/orders?tab=order' }), 800)
      } else {
        wx.showToast({ title: res.msg || '下单失败', icon: 'none' })
      }
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({ title: '网络异常，请重试', icon: 'none' })
    })
  }
})
