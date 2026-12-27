// 文件说明：统一请求封装：Mock / 云函数 / HTTP 三种模式
import type { ApiResponse } from '@/types'

/** 后端接入模式：mock 本地演示 / cloud 微信云函数 / http 自建服务 */
export type BackendMode = 'mock' | 'cloud' | 'http'

/**
 * 后端联调配置中心
 * 成员二完成后端时，只需把 mode 改为 'cloud' 或 'http' 并填入环境信息，
 * 页面与业务代码无需改动。
 */
export const backendConfig = {
  mode: 'cloud' as BackendMode,
  // 微信云开发环境 ID，例如 'lab-booking-8gxxxxx'
  cloudEnv: 'inadequate-raven-d1eelr951d2c670',
  // HTTP 服务根地址，例如 'https://api.example.com'
  baseUrl: '',
  // 是否显示请求加载态
  showLoading: false
}

export interface RequestOptions {
  /** 接口动作名，例如 equipment/list */
  action: string
  data?: Record<string, unknown>
}

type MockHandler = (
  data: Record<string, unknown>
) => ApiResponse<unknown> | Promise<ApiResponse<unknown>>

const mockHandlers: Record<string, MockHandler> = {}

export function registerMockHandlers(handlers: Record<string, MockHandler>) {
  Object.assign(mockHandlers, handlers)
}

/** wx.cloud 只需初始化一次；返回 true 表示本次应执行 init */
let cloudInited = false
function ensureCloudInit(cloud: { init: (o: { env: string; traceUser?: boolean }) => void }) {
  if (cloudInited || !backendConfig.cloudEnv) return false
  cloudInited = true
  return true
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function unwrap<T>(response: ApiResponse<T>): T {
  if (!response || response.code !== 0) {
    throw new Error(response?.message || '请求失败')
  }
  return response.data
}

/**
 * 统一请求入口：三种后端模式对上层返回一致的 Promise<T>
 */
export async function request<T>(options: RequestOptions): Promise<T> {
  const { action, data = {} } = options

  if (backendConfig.mode === 'mock') {
    await delay(220)
    const handler = mockHandlers[action]
    if (!handler) throw new Error(`未找到 Mock 接口：${action}`)
    return unwrap<T>((await handler(data)) as ApiResponse<T>)
  }

  if (backendConfig.mode === 'cloud') {
    const wxCloud = (
      globalThis as unknown as {
        wx?: {
          cloud?: {
            init: (o: { env: string; traceUser?: boolean }) => void
            callFunction: (o: Record<string, unknown>) => Promise<{ result: ApiResponse<T> }>
          }
        }
      }
    ).wx?.cloud
    if (!wxCloud) throw new Error('当前环境不支持云函数调用，请在微信小程序端运行或切换为 mock 模式')
    // 首次调用时初始化云开发环境，避免页面在 wx.cloud 初始化前就发请求
    if (ensureCloudInit(wxCloud)) {
      wxCloud.init({ env: backendConfig.cloudEnv, traceUser: true })
    }
    const res = await wxCloud.callFunction({
      name: action.split('/')[0],
      data: { action, ...data }
    })
    return unwrap<T>(res.result)
  }

  return new Promise<T>((resolve, reject) => {
    uni.request({
      url: `${backendConfig.baseUrl.replace(/\/$/, '')}/${action}`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data,
      success: (res: { data: unknown }) => resolve(unwrap<T>(res.data as ApiResponse<T>)),
      fail: (err: unknown) => reject(err)
    })
  })
}

export function showError(err: unknown) {
  const message = err instanceof Error ? err.message : '操作失败，请稍后重试'
  uni.showToast({ title: message, icon: 'none', duration: 2000 })
}
