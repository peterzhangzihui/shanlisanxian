/**
 * manage 云函数：管理端聚合操作（先校验管理员白名单）
 * action:
 *  - listAppointments  全部预约
 *  - updateStatus      更新预约状态 { id, status }
 *  - listServices      全部服务
 *  - saveService       新增/更新服务 { service }
 *  - deleteService     删除服务 { id }
 * 返回：{ ok, msg, list }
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
  if (!(await isAdmin(OPENID))) return { ok: false, msg: '无管理权限', list: [] }

  const { action } = event
  try {
    switch (action) {
      case 'listAppointments': {
        const res = await db.collection('appointments').orderBy('createTime', 'desc').limit(200).get()
        return { ok: true, list: res.data }
      }
      case 'updateStatus': {
        const { id, status } = event
        if (!id || !status) return { ok: false, msg: '参数错误' }
        await db.collection('appointments').doc(id).update({ data: { status } })
        return { ok: true }
      }
      case 'listServices': {
        const res = await db.collection('services').orderBy('sort', 'asc').get()
        return { ok: true, list: res.data }
      }
      case 'saveService': {
        const s = event.service || {}
        if (!s.name) return { ok: false, msg: '缺少名称' }
        const data = {
          name: s.name,
          desc: s.desc || '',
          price: Number(s.price) || 0,
          duration: Number(s.duration) || 0,
          capacity: Number(s.capacity) || 1,
          image: s.image || '',
          imageFileID: s.imageFileID || '',
          sort: Number(s.sort) || 0,
          status: s.status || 'on',
          updateTime: db.serverDate()
        }
        if (s._id) {
          await db.collection('services').doc(s._id).update({ data })
        } else {
          await db.collection('services').add({
            data: Object.assign(data, { createTime: db.serverDate() })
          })
        }
        return { ok: true }
      }
      case 'deleteService': {
        if (!event.id) return { ok: false, msg: '参数错误' }
        await db.collection('services').doc(event.id).remove()
        return { ok: true }
      }
      // ---------- 菜品分类 ----------
      case 'listCategories': {
        const res = await db.collection('categories').orderBy('sort', 'asc').get()
        return { ok: true, list: res.data }
      }
      case 'saveCategory': {
        const c = event.cat || {}
        if (!c.name) return { ok: false, msg: '缺少名称' }
        const data = { name: c.name, sort: Number(c.sort) || 0, status: c.status || 'on' }
        if (c._id) await db.collection('categories').doc(c._id).update({ data })
        else await db.collection('categories').add({ data })
        return { ok: true }
      }
      case 'deleteCategory': {
        if (!event.id) return { ok: false, msg: '参数错误' }
        await db.collection('categories').doc(event.id).remove()
        return { ok: true }
      }
      // ---------- 菜品 ----------
      case 'listDishes': {
        const res = await db.collection('dishes').orderBy('sort', 'asc').get()
        return { ok: true, list: res.data }
      }
      case 'saveDish': {
        const d = event.dish || {}
        if (!d.name) return { ok: false, msg: '缺少名称' }
        const data = {
          categoryId: d.categoryId || '',
          name: d.name,
          desc: d.desc || '',
          price: Number(d.price) || 0,
          image: d.image || '',
          imageFileID: d.imageFileID || '',
          unit: d.unit || '份',
          sort: Number(d.sort) || 0,
          status: d.status || 'on',
          soldOut: !!d.soldOut
        }
        if (d._id) await db.collection('dishes').doc(d._id).update({ data })
        else await db.collection('dishes').add({ data })
        return { ok: true }
      }
      case 'deleteDish': {
        if (!event.id) return { ok: false, msg: '参数错误' }
        await db.collection('dishes').doc(event.id).remove()
        return { ok: true }
      }
      // ---------- 团购 ----------
      case 'listGroupons': {
        const res = await db.collection('groupons').orderBy('createTime', 'desc').get()
        return { ok: true, list: res.data }
      }
      case 'saveGroupon': {
        const g = event.groupon || {}
        if (!g.title) return { ok: false, msg: '缺少标题' }
        const data = {
          title: g.title,
          desc: g.desc || '',
          image: g.image || '',
          imageFileID: g.imageFileID || '',
          originalPrice: Number(g.originalPrice) || 0,
          groupPrice: Number(g.groupPrice) || 0,
          unit: g.unit || '份',
          minCount: Number(g.minCount) || 5,
          currentCount: Number(g.currentCount) || 0,
          deadline: Number(g.deadline) || 0,
          status: g.status || 'ongoing'
        }
        if (g._id) await db.collection('groupons').doc(g._id).update({ data })
        else await db.collection('groupons').add({ data: Object.assign(data, { createTime: Date.now() }) })
        return { ok: true }
      }
      case 'deleteGroupon': {
        if (!event.id) return { ok: false, msg: '参数错误' }
        await db.collection('groupons').doc(event.id).remove()
        return { ok: true }
      }
      // ---------- 地址簿 ----------
      case 'saveAddress': {
        const a = event.addr || {}
        if (!a.name || !a.phone) return { ok: false, msg: '缺少收货信息' }
        const data = {
          name: a.name,
          phone: a.phone,
          province: a.province || '',
          city: a.city || '',
          detail: a.detail || '',
          isDefault: !!a.isDefault
        }
        if (a._id) {
          await db.collection('addresses').doc(a._id).update({ data })
        } else {
          await db.collection('addresses').add({
            data: Object.assign({ _openid: OPENID }, data)
          })
        }
        return { ok: true }
      }
      case 'deleteAddress': {
        if (!event.id) return { ok: false, msg: '参数错误' }
        await db.collection('addresses').doc(event.id).remove()
        return { ok: true }
      }
      default:
        return { ok: false, msg: '未知操作' }
    }
  } catch (e) {
    console.error('manage error', e)
    return { ok: false, msg: '操作失败，请重试', list: [] }
  }
}
