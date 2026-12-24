/**
 * order 云函数：点餐订单
 * action:
 *  - submit       提交点餐订单 { payload }
 *  - listAll      管理端查询全部订单
 *  - updateStatus 更新订单状态 { id, status }
 * 返回：{ ok, msg, order, list }
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

async function isAdmin(openid) {
  if (!openid) return false
  const res = await db.collection('admins').where({ openid }).limit(1).get()
  return !!(res.data && res.data.length)
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  if (action === 'submit') {
    const p = event.payload || {}
    if (!OPENID) return { ok: false, msg: '请先登录' }
    if (!p.items || !p.items.length) return { ok: false, msg: '购物车为空' }
    const record = {
      _openid: OPENID,
      orderNo: 'SN' + Date.now(),
      source: p.source || 'dinein', // appointment / dinein / takeout
      appointmentId: p.appointmentId || '',
      items: p.items,
      itemCount: p.items.reduce((s, it) => s + it.qty, 0),
      totalPrice: p.items.reduce((s, it) => s + it.price * it.qty, 0),
      remark: p.remark || '',
      status: 'pending',
      createTime: Date.now()
    }
    try {
      const res = await db.collection('orders').add({ data: record })
      return { ok: true, order: Object.assign({ _id: res._id }, record) }
    } catch (e) {
      console.error('order submit error', e)
      return { ok: false, msg: '下单失败，请重试' }
    }
  }

  if (action === 'listAll') {
    if (!(await isAdmin(OPENID))) return { ok: false, msg: '无管理权限', list: [] }
    const res = await db.collection('orders').orderBy('createTime', 'desc').limit(200).get()
    return { ok: true, list: res.data }
  }

  if (action === 'updateStatus') {
    if (!(await isAdmin(OPENID))) return { ok: false, msg: '无管理权限' }
    const { id, status } = event
    if (!id || !status) return { ok: false, msg: '参数错误' }
    await db.collection('orders').doc(id).update({ data: { status } })
    return { ok: true }
  }

  return { ok: false, msg: '未知操作' }
}
