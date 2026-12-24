/**
 * groupon 云函数：社区团购
 * action:
 *  - join          用户参团下单 { payload }，事务累加团购件数，满件数自动成团
 *  - listOrders    管理端查询全部团购订单
 *  - updateStatus  更新团购订单状态 { id, status }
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

// 根据团购当前状态计算订单初始状态：已成团→confirmed，否则 pending
async function computeOrderStatus(groupon) {
  if (!groupon) return 'pending'
  if (groupon.status === 'success') return 'confirmed'
  return 'pending'
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  if (action === 'join') {
    const p = event.payload || {}
    if (!OPENID) return { ok: false, msg: '请先登录' }
    if (!p.grouponId || !p.qty) return { ok: false, msg: '参数不完整' }

    const transaction = await db.startTransaction()
    try {
      const gRes = await transaction.collection('groupons').doc(p.grouponId).get()
      const groupon = gRes.data
      if (!groupon || groupon.status !== 'ongoing') {
        await transaction.rollback()
        return { ok: false, msg: '该团购已结束或不存在' }
      }
      if (Date.now() > groupon.deadline) {
        await transaction.rollback()
        return { ok: false, msg: '该团购已过截止时间' }
      }

      const qty = Number(p.qty) || 1
      const newCount = (groupon.currentCount || 0) + qty
      const reached = newCount >= (groupon.minCount || 5)

      // 更新团购件数与状态
      await transaction.collection('groupons').doc(p.grouponId).update({
        data: {
          currentCount: newCount,
          status: reached ? 'success' : 'ongoing'
        }
      })

      // 写入团购订单
      const orderStatus = reached ? 'confirmed' : 'pending'
      const record = {
        _openid: OPENID,
        grouponId: p.grouponId,
        grouponTitle: groupon.title,
        qty,
        amount: qty * groupon.groupPrice,
        deliveryFee: p.deliveryFee || 0,
        receiverName: p.receiverName || '',
        receiverPhone: p.receiverPhone || '',
        receiverAddress: p.receiverAddress || '',
        status: orderStatus,
        createTime: Date.now()
      }
      const addRes = await transaction.collection('groupOrders').add({ data: record })
      await transaction.commit()

      return {
        ok: true,
        order: Object.assign({ _id: addRes._id }, record),
        reached
      }
    } catch (e) {
      try { await transaction.rollback() } catch (e2) {}
      console.error('groupon join error', e)
      return { ok: false, msg: '参团失败，请重试' }
    }
  }

  if (action === 'listOrders') {
    if (!(await isAdmin(OPENID))) return { ok: false, msg: '无管理权限', list: [] }
    const res = await db.collection('groupOrders').orderBy('createTime', 'desc').limit(200).get()
    return { ok: true, list: res.data }
  }

  if (action === 'updateStatus') {
    if (!(await isAdmin(OPENID))) return { ok: false, msg: '无管理权限' }
    const { id, status } = event
    if (!id || !status) return { ok: false, msg: '参数错误' }
    await db.collection('groupOrders').doc(id).update({ data: { status } })
    return { ok: true }
  }

  return { ok: false, msg: '未知操作' }
}
