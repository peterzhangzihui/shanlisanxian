function rpxToPx(rpx) {
  let width = 375
  try {
    const info = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()) || {}
    width = info.windowWidth || 375
  } catch (e) {}
  const value = Number(rpx)
  return (isNaN(value) ? 36 : value) * width / 750
}

Component({
  properties: {
    name: { type: String, value: 'leaf' },
    color: { type: String, value: 'green' }, // green / muted / white / dark
    size: { type: Number, value: 36 } // rpx
  },
  data: {
    px: 18
  },
  observers: {
    size(size) {
      this.setData({ px: rpxToPx(size) })
    }
  },
  lifetimes: {
    attached() {
      this.setData({ px: rpxToPx(this.data.size) })
    }
  }
});
