/**
 * login 云函数：获取 openid，创建或更新用户
 * 入参：{ profile: { nickName, avatarUrl } }
 * 返回：{ userInfo: { openid, nickName, avatarUrl } }
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const profile = event.profile || {}
  if (!OPENID) return { userInfo: null }

  const users = db.collection('users')
  const exist = await users.where({ _openid: OPENID }).limit(1).get()
  const data = {
    nickName: profile.nickName || '微信用户',
    avatarUrl: profile.avatarUrl || '',
    updateTime: db.serverDate()
  }

  try {
    if (exist.data && exist.data.length) {
      await users.doc(exist.data[0]._id).update({ data })
    } else {
      await users.add({
        data: Object.assign({ _openid: OPENID, createTime: db.serverDate() }, data)
      })
    }
  } catch (e) {
    // 首次集合不存在时忽略，仍返回 openid 让流程可用
    console.warn('login write user error', e)
  }

  return {
    userInfo: {
      openid: OPENID,
      nickName: data.nickName,
      avatarUrl: data.avatarUrl
    }
  }
}
