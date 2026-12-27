/**
 * 云函数：equipment
 * 负责设备分类、设备列表、设备详情
 * 入参：event.action 为 'categories' | 'list' | 'detail'
 *
 * 依赖集合：categories、equipment
 */
const { cloud, ok, fail, handle, getDb, stripId } = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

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
    categoryName: item.categoryName || nameMap[item.categoryId] || ''
  }))
}

const handlers = {
  categories: async () => {
    const { data } = await getDb().collection('categories').limit(100).get()
    return ok(
      data.map((doc) => {
        const rest = stripId(doc)
        return { ...rest, id: rest.id || doc._id }
      })
    )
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

    let list = await attachCategoryName(data.map(stripId))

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
    const id = String(event.id || '').trim()
    if (!id) return fail('设备 ID 不能为空')

    const { data } = await getDb().collection('equipment').where({ id }).limit(1).get()
    if (!data.length) return fail('设备不存在')

    const [equipment] = await attachCategoryName([stripId(data[0])])
    return ok(equipment)
  }
}

exports.main = async (event) => handle(handlers, event)
