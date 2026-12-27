/**
 * 云函数：reservation
 * 负责预约列表、创建预约、取消预约
 * 入参：event.action 为 'list' | 'create' | 'cancel'
 *
 * 依赖集合：reservations、equipment、accounts
 */
const { cloud, ok, fail, handle, getDb, stripId, isValidPhone, nowText } = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/** 生成预约 ID：RS-YYYYMMDD-序号 */
async function nextReservationId() {
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`
  const count = await getDb().collection('reservations').count()
  const seq = String((count.total || 0) + 1).padStart(3, '0')
  return `RS-${stamp}-${seq}`
}

/** 判断两个时间段是否重叠：[start, end) */
function isTimeOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd
}

/** 解析联系方式：兼容 contactPhone / phone / contact，缺失时从 accounts 补全 */
async function resolveContactPhone(event, studentId) {
  let contactPhone = String(
    event.contactPhone || event.phone || event.contact || event.mobile || ''
  ).trim()

  if (!contactPhone && studentId) {
    const { data } = await getDb()
      .collection('accounts')
      .where({ studentId })
      .limit(1)
      .get()
    if (data && data.length) {
      contactPhone = String(data[0].phone || '').trim()
    }
  }
  return contactPhone
}

const handlers = {
  list: async (event) => {
    const status = String(event.status || 'all')
    const studentId = String(event.studentId || '').trim()
    if (!studentId) return fail('缺少学号，无法查询预约')

    const where = { studentId }
    if (status !== 'all') where.status = status

    const { data } = await getDb()
      .collection('reservations')
      .where(where)
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()

    return ok(data.map(stripId))
  },

  create: async (event) => {
    const studentId = String(event.studentId || '').trim()
    const equipmentId = String(event.equipmentId || '').trim()
    const date = String(event.date || '').trim()
    const startTime = String(event.startTime || '').trim()
    const endTime = String(event.endTime || '').trim()
    const purpose = String(event.purpose || '').trim()
    const remark = event.remark ? String(event.remark).trim() : ''

    if (!studentId) return fail('缺少预约人学号')
    if (!equipmentId) return fail('缺少设备 ID')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('预约日期格式应为 YYYY-MM-DD')
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      return fail('时间段格式应为 HH:mm')
    }
    if (startTime >= endTime) return fail('结束时间必须晚于开始时间')
    if (!purpose) return fail('请填写借用用途')

    const contactPhone = await resolveContactPhone(event, studentId)
    if (!isValidPhone(contactPhone)) return fail('联系方式格式不正确')

    const { data: equipData } = await getDb()
      .collection('equipment')
      .where({ id: equipmentId })
      .limit(1)
      .get()
    if (!equipData.length) return fail('设备不存在')

    const equipment = equipData[0]
    if (typeof equipment.available !== 'number' || equipment.available <= 0) {
      return fail('该设备暂无可借库存')
    }

    // 同一设备同一天时段冲突校验（仅检查未取消/未驳回的记录）
    const { data: sameDay } = await getDb()
      .collection('reservations')
      .where({ equipmentId, date })
      .limit(100)
      .get()
    const conflict = sameDay.some((item) => {
      if (item.status === 'cancelled' || item.status === 'rejected') return false
      return isTimeOverlap(startTime, endTime, item.startTime, item.endTime)
    })
    if (conflict) return fail('该时段设备已被预约，请选择其他时段')

    const item = {
      id: await nextReservationId(),
      studentId,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentGlyph: equipment.glyph || '',
      equipmentAccent: equipment.accent || '',
      date,
      startTime,
      endTime,
      purpose,
      contactPhone,
      status: 'pending',
      createdAt: nowText(),
      remark
    }

    await getDb().collection('reservations').add({ data: item })

    // 预约成功后扣减可借库存
    await getDb()
      .collection('equipment')
      .doc(equipment._id)
      .update({ data: { available: equipment.available - 1 } })

    return ok(item)
  },

  cancel: async (event) => {
    const id = String(event.id || '').trim()
    if (!id) return fail('预约 ID 不能为空')

    const { data } = await getDb().collection('reservations').where({ id }).limit(1).get()
    if (!data.length) return fail('预约记录不存在')

    const item = data[0]
    if (item.status !== 'pending') return fail('仅待审核的预约可以取消')

    // 取消后恢复设备可借库存（如果有 equipmentId）
    if (item.equipmentId) {
      const { data: equipData } = await getDb()
        .collection('equipment')
        .where({ id: item.equipmentId })
        .limit(1)
        .get()
      if (equipData.length) {
        const eq = equipData[0]
        const available =
          typeof eq.available === 'number' ? Math.min((eq.stock || eq.available + 1), eq.available + 1) : 0
        await getDb().collection('equipment').doc(eq._id).update({ data: { available } })
      }
    }

    await getDb()
      .collection('reservations')
      .doc(item._id)
      .update({ data: { status: 'cancelled' } })

    return ok(true)
  }
}

exports.main = async (event) => {
  const rawAction = String((event && event.action) || '').trim()
  const action = rawAction.split('/').pop()
  return handle(handlers, { ...event, action, rawAction })
}