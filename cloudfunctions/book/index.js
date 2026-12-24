/**
 * book 云函数：提交预约（数据库事务保证并发安全）
 * 入参：{ serviceId, serviceName, date, timeSlot, capacity, userInfo }
 * 返回：{ ok, msg, appointment }
 * 规则：
 *  1) 该服务+日期+时段有效预约数 < capacity 才可预约
 *  2) 同一用户(_openid)同一时段不可重复预约
 *  3) 通过后写入 appointment，状态 pending（待商家确认）
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { serviceId, serviceName, date, timeSlot, capacity, userInfo } = event
  if (!OPENID) return { ok: false, msg: '请先登录' }
  if (!serviceId || !date || !timeSlot) return { ok: false, msg: '参数不完整' }

  const limit = Number(capacity) || 999
  const transaction = await db.startTransaction()
  try {
    const baseWhere = {
      serviceId, date, timeSlot,
      status: _.in(['pending', 'confirmed'])
    }

    // 1. 人数上限校验（事务内读取）
    const countRes = await transaction.collection('appointments').where(baseWhere).count()
    if ((countRes.total || 0) >= limit) {
      await transaction.rollback()
      return { ok: false, msg: '该时段名额已满' }
    }

    // 2. 防重复预约
    const mineRes = await transaction.collection('appointments').where(
      Object.assign({}, baseWhere, { _openid: OPENID })
    ).limit(1).get()
    if (mineRes.data && mineRes.data.length) {
      await transaction.rollback()
      return { ok: false, msg: '你已预约该时段，请勿重复预约' }
    }

    // 3. 写入预约
    const record = {
      _openid: OPENID,
      serviceId,
      serviceName: serviceName || '',
      date,
      timeSlot,
      status: 'pending',
      userInfo: {
        nickName: (userInfo && userInfo.nickName) || '微信用户',
        avatarUrl: (userInfo && userInfo.avatarUrl) || ''
      },
      createTime: Date.now()
    }
    const addRes = await transaction.collection('appointments').add({ data: record })
    await transaction.commit()

    return { ok: true, appointment: Object.assign({ _id: addRes._id }, record) }
  } catch (e) {
    try { await transaction.rollback() } catch (e2) {}
    console.error('book error', e)
    return { ok: false, msg: '系统繁忙，请重试' }
  }
}
