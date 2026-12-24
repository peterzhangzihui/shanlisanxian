/**
 * cancelBook 云函数：用户取消自己的预约
 * 入参：{ id }
 * 返回：{ ok, msg }
 * 仅允许取消本人 pending/confirmed 的预约
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { id } = event
  if (!id) return { ok: false, msg: '参数错误' }

  try {
    const res = await db.collection('appointments').where({
      _id: id,
      _openid: OPENID,
      status: _.in(['pending', 'confirmed'])
    }).update({
      data: { status: 'cancelled', cancelTime: Date.now() }
    })
    if (res.stats && res.stats.updated > 0) return { ok: true }
    return { ok: false, msg: '预约不存在或不可取消' }
  } catch (e) {
    console.error('cancelBook error', e)
    return { ok: false, msg: '取消失败，请重试' }
  }
}
