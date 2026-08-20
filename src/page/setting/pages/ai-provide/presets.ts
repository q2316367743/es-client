export type ProvideType = 'orca' | 'custom'

export interface ProviderPreset {
  label: string
  baseUrl: string
  invitation?: string
}

export const ORCA_ROUTER_BASE_URL = 'https://api.orcarouter.ai/v1'
export const ORCA_ROUTER_INVITATION = 'https://www.orcarouter.ai/ref/ref_af569f00103b16dd189e'

export const ORCA_ROUTER_PRESET: ProviderPreset = {
  label: 'OrcaRouter',
  baseUrl: ORCA_ROUTER_BASE_URL,
  invitation: ORCA_ROUTER_INVITATION
}

export const THIRD_PARTY_PRESETS: Array<ProviderPreset> = [
  {
    label: 'V-API',
    baseUrl: 'https://api.gpt.ge/v1',
    invitation: 'https://gpt.ge/signup?aff=6A4f'
  },
  {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    invitation: 'https://openai.com?from=es-client'
  },
  {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    invitation: 'https://platform.deepseek.com?from=es-client'
  },
  { label: 'Ollama (本地)', baseUrl: 'http://localhost:11434/v1' },
  {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    invitation: 'https://openrouter.ai/?from=es-client'
  },
  {
    label: 'Moonshot (月之暗面)',
    baseUrl: 'https://api.moonshot.cn/v1',
    invitation: 'https://platform.kimi.com/?from=es-client'
  },
  {
    label: '阿里云 (通义千问)',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    invitation: 'https://bailian.console.aliyun.com/cn-beijing/?from=es-client'
  },
  {
    label: '百度千帆',
    baseUrl: 'https://qianfan.baobao.baidu.com/v2',
    invitation: 'https://cloud.baidu.com/product-s/qianfan_home?from=es-client'
  },
  {
    label: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    invitation: 'https://siliconflow.cn/?from=es-client'
  },
  {
    label: '小米',
    baseUrl: 'https://token-plan-cn.xiaomimimo.com/v1',
    invitation: 'https://platform.xiaomimimo.com?from=es-client'
  }
]

export const PROVIDE_TYPE_OPTIONS = [
  { label: 'OrcaRouter', value: 'orca' },
  { label: '第三方自定义', value: 'custom' }
]

export const isOrcaRouter = (baseUrl: string) => baseUrl === ORCA_ROUTER_BASE_URL
