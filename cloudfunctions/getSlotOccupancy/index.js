/**
 * getSlotOccupancy 云函数：查询某服务某日期某时段的占用情况
 * 入参：{ serviceId, date, timeSlot }
 * 返回：{ count: 有效预约数, mine: 当前用户是否已预约该时段 }
 * 有效状态：pending / confirmed
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { serviceId, date, timeSlot } = event
  if (!serviceId || !date || !timeSlot) return { count: 0, mine: false }

  const where = {
    serviceId,
    date,
    timeSlot,
    status: _.in(['pending', 'confirmed'])
  }

  try {
    const countRes = await db.collection('appointments').where(where).count()
    const mineRes = await db.collection('appointments').where(
      Object.assign({}, where, { _openid: OPENID })
    ).limit(1).get()
    return {
      count: countRes.total || 0,
      mine: !!(mineRes.data && mineRes.data.length)
    }
  } catch (e) {
    console.warn('getSlotOccupancy error', e)
    return { count: 0, mine: false }
  }
}
