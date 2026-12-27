/**
 * 云函数：equipment
 * 负责设备分类、设备列表、设备详情
 * 兼容前端传入 'categories' 或 'equipment/categories'
 *
 * 依赖集合：categories、equipment
 */
const { cloud, ok, fail, handle, getDb, stripId } = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/** 保留原字段，同时保证有 id（_id 兜底） */
function normalizeDoc(doc) {
  if (!doc) return doc
  const rest = stripId(doc)
  return { ...rest, id: rest.id || doc._id || '' }
}

/** 给设备补 categoryName（数据库漏存时兜底） */
async function attachCategoryName(list) {
  if (!list.length) return list
  const { data: categories } = await getDb().collection('categories').limit(100).get()
  const nameMap = {}
  categories.forEach((c) => {
    nameMap[c.id || c._id] = c.name
  })
  return list.map((item) => ({
    ...item,
    id: item.id || item._id || '',
    categoryName: item.categoryName || nameMap[item.categoryId] || ''
  }))
}

const handlers = {
  categories: async () => {
    const { data } = await getDb().collection('categories').limit(100).get()
    return ok(data.map(normalizeDoc))
  },

  list: async (event) => {
    const keyword = String(event.keyword || '')
      .trim()
      .toLowerCase()
    const categoryId = String(event.categoryId || 'all')
    const status = String(event.status || 'all')

    const where = {}
    if (categoryId !== 'all') where.categoryId = categoryId
    if (status !== 'all') where.status = status

    const { data } = await getDb()
      .collection('equipment')
      .where(where)
      .limit(100)
      .get()

    let list = await attachCategoryName(data.map(normalizeDoc))

    if (keyword) {
      list = list.filter((item) => {
        const name = String(item.name || '').toLowerCase()
        const model = String(item.model || '').toLowerCase()
        const categoryName = String(item.categoryName || '').toLowerCase()
        const tags = Array.isArray(item.tags) ? item.tags : []
        return (
          name.includes(keyword) ||
          model.includes(keyword) ||
          categoryName.includes(keyword) ||
          tags.some((tag) => String(tag).toLowerCase().includes(keyword))
        )
      })
    }

    return ok(list)
  },

  detail: async (event) => {
    const id = String(event.id || event._id || '').trim()
    if (!id) return fail('设备 ID 不能为空')

    // 先按业务字段 id 查
    let { data } = await getDb().collection('equipment').where({ id }).limit(1).get()

    // 再兼容按 _id 查
    if (!data.length) {
      try {
        const res = await getDb().collection('equipment').doc(id).get()
        if (res.data) data = [res.data]
      } catch (e) {
        // 忽略 doc 查询异常
      }
    }

    if (!data.length) return fail('设备不存在')

    const [equipment] = await attachCategoryName([normalizeDoc(data[0])])
    return ok(equipment)
  }
}

exports.main = async (event) => {
  const rawAction = String(event.action || '').trim()
  const action = rawAction.split('/').pop()
  return handle(handlers, { ...event, action, rawAction })
}