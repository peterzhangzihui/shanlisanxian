const auth = require('../../utils/auth.js')

Component({
  properties: {
    show: { type: Boolean, value: false }
  },
  data: {
    avatarUrl: '',
    nickName: '',
    loading: false
  },
  methods: {
    noop() {},
    onClose() { this.triggerEvent('close') },
    onChooseAvatar(e) {
      this.setData({ avatarUrl: e.detail.avatarUrl })
    },
    onNickInput(e) {
      this.setData({ nickName: e.detail.value })
    },
    onConfirm() {
      const { avatarUrl, nickName } = this.data
      if (!nickName.trim()) {
        wx.showToast({ title: '请输入昵称', icon: 'none' })
        return
      }
      this.setData({ loading: true })
      auth.doLogin(nickName.trim(), avatarUrl).then(info => {
        this.setData({ loading: false })
        if (info) {
          wx.showToast({ title: '登录成功', icon: 'success' })
          this.triggerEvent('success', { userInfo: info })
          this.onClose()
        } else {
          wx.showToast({ title: '登录失败，请重试', icon: 'none' })
        }
      }).catch(() => {
        this.setData({ loading: false })
        wx.showToast({ title: '登录失败，请重试', icon: 'none' })
      })
    }
  }
})
