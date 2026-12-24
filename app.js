// ============================================================
// 山里三鲜 · 门店预约小程序
// 配置区：开通云开发后，把下方 CLOUD_ENV 替换为你的云环境 ID
// 例如：const CLOUD_ENV = 'shanli-sanxian-1g8xxxxx'
// 留空时使用云开发默认环境（不推荐，正式使用请填写）
// ============================================================
const CLOUD_ENV = ''

App({
  globalData: {
    cloudReady: false,
    env: CLOUD_ENV,
    userInfo: null,       // { nickName, avatarUrl, openid }
    isAdmin: false,
    pendingServiceId: '', // 从服务页带入预约页的目标服务（switchTab 无法带参）
    services: [],         // 服务项目缓存
    config: null          // 全局配置缓存
  },

  onLaunch() {
    if (!wx.cloud) {
      console.warn('[山里三鲜] 当前微信版本不支持云开发，请使用基础库 2.2.3 以上')
      return
    }
    try {
      wx.cloud.init({
        env: CLOUD_ENV || undefined,
        traceUser: true
      })
      this.globalData.cloudReady = true
    } catch (e) {
      console.warn('[山里三鲜] 云开发初始化失败，将使用本地示例数据', e)
      this.globalData.cloudReady = false
    }

    // 恢复本地登录态
    try {
      const cached = wx.getStorageSync('userInfo')
      if (cached) this.globalData.userInfo = cached
    } catch (e) {}
  },

  // 是否使用云端数据：云环境已配置且初始化成功
  useCloud() {
    return this.globalData.cloudReady && !!this.globalData.env
  }
})
