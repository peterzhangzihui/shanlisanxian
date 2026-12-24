/**
 * checkAdmin 云函数：校验当前用户是否在管理员白名单
 * 白名单来源：admins 集合中存在 { openid: <当前OPENID> } 的记录
 * 返回：{ isAdmin: boolean, openid }
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return { isAdmin: false }

  try {
    const res = await db.collection('admins').where({ openid: OPENID }).limit(1).get()
    return { isAdmin: !!(res.data && res.data.length), openid: OPENID }
  } catch (e) {
    console.warn('checkAdmin error', e)
    return { isAdmin: false, openid: OPENID }
  }
}
