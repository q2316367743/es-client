import OpenAI from 'openai'
import type { AiModel } from '@/entity'
import { useAiProvideStore } from '@/store/setting/AiProvideStore'
import { useBoolState } from '@/hooks'
import MessageUtil from '@/utils/model/MessageUtil'
import {
  isOrcaRouter,
  ORCA_ROUTER_BASE_URL,
  ORCA_ROUTER_PRESET,
  PROVIDE_TYPE_OPTIONS,
  THIRD_PARTY_PRESETS,
  type ProvideType
} from './presets'

export function useAiProvideEditor() {
  const store = useAiProvideStore()
  const items = computed(() => store.items)
  const selectedId = ref('')
  const [collapsed, toggleCollapse] = useBoolState(false)
  const isCreating = ref(false)
  const provideType = ref<ProvideType>('orca')
  const isOrca = computed(() => provideType.value === 'orca')

  const form = reactive({
    id: '',
    name: ORCA_ROUTER_PRESET.label,
    baseUrl: ORCA_ROUTER_BASE_URL,
    key: '',
    models: [] as AiModel[]
  })

  const namePresets = THIRD_PARTY_PRESETS.map((p) => ({ label: p.label, value: p.label }))
  const providerPreset = computed(() => {
    if (isOrca.value) return ORCA_ROUTER_PRESET
    return THIRD_PARTY_PRESETS.find((p) => p.baseUrl === form.baseUrl)
  })

  const canSave = computed(() => form.models.length > 0 && (isOrca.value || !!form.baseUrl.trim()))
  const canFetch = computed(() => isOrca.value || !!form.baseUrl.trim())

  function applyOrcaDefaults() {
    form.name = ORCA_ROUTER_PRESET.label
    form.baseUrl = ORCA_ROUTER_BASE_URL
  }

  function applyCustomDefaults() {
    const preset = THIRD_PARTY_PRESETS[0]
    form.name = preset.label
    form.baseUrl = preset.baseUrl
  }

  function resetForm() {
    form.id = ''
    form.key = ''
    form.models = []
    applyOrcaDefaults()
  }

  function onProvideTypeChange(value: string | number | boolean) {
    if (value === 'orca') {
      applyOrcaDefaults()
      return
    }
    applyCustomDefaults()
  }

  function onNameChange(value: string) {
    const matched = THIRD_PARTY_PRESETS.find((p) => p.label === value)
    if (matched) form.baseUrl = matched.baseUrl
  }

  function selectItem(id: string) {
    if (id === selectedId.value) {
      selectedId.value = ''
      isCreating.value = false
      resetForm()
      provideType.value = 'orca'
      return
    }
    selectedId.value = id
    const item = store.items.find((i) => i.id === id)
    if (!item) return
    isCreating.value = false
    form.id = item.id
    form.name = item.name
    form.baseUrl = item.baseUrl
    form.key = item.key
    form.models = item.models.map((m) => ({ ...m }))
    provideType.value = isOrcaRouter(item.baseUrl) ? 'orca' : 'custom'
  }

  function handleAdd() {
    isCreating.value = true
    selectedId.value = ''
    provideType.value = 'orca'
    resetForm()
  }

  watch(
    () => [store.ready, store.items.length] as const,
    ([ready, length]) => {
      if (!ready) return
      if (length === 0 && !isCreating.value && !selectedId.value) {
        handleAdd()
      }
    },
    { immediate: true }
  )

  async function handleDelete(id: string) {
    await store.remove(id)
    if (selectedId.value !== id) return
    if (store.items.length > 0) {
      selectItem(store.items[0].id)
      return
    }
    handleAdd()
  }

  const saving = ref(false)

  async function handleSave() {
    if (!form.name) {
      MessageUtil.warning('请输入提供方名称')
      return
    }
    if (!isOrca.value && !form.baseUrl) {
      MessageUtil.warning('请输入接口地址')
      return
    }
    if (!form.key) {
      MessageUtil.warning('请输入密钥')
      return
    }
    saving.value = true
    try {
      const baseUrl = isOrca.value ? ORCA_ROUTER_BASE_URL : form.baseUrl
      const name = isOrca.value ? ORCA_ROUTER_PRESET.label : form.name
      await store.put({
        id: form.id || undefined,
        name,
        baseUrl,
        key: form.key,
        models: toRaw(form.models)
      })
      if (isCreating.value) {
        const added = store.items.find((item) => item.name === name && item.baseUrl === baseUrl)
        if (added) selectItem(added.id)
        isCreating.value = false
      }
      MessageUtil.success('保存成功')
    } catch (e) {
      MessageUtil.error('保存失败: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      saving.value = false
    }
  }

  const modelColumns = [
    { colKey: 'identifier', title: '标识', width: 180 },
    { colKey: 'name', title: '名称', minWidth: 120 },
    { colKey: 'thinking', title: '支持思考', width: 100 },
    { colKey: 'thinkingDepth', title: '思考深度', width: 100 },
    { colKey: 'action', title: '操作', width: 60 }
  ]

  const showModelDialog = ref(false)
  const modelSaving = ref(false)
  const modelForm = reactive<{
    identifier: string
    name: string
    thinking: boolean
    thinkingDepth: 'high' | 'max'
  }>({
    identifier: '',
    name: '',
    thinking: false,
    thinkingDepth: 'high'
  })

  function openAddModel() {
    modelForm.identifier = ''
    modelForm.name = ''
    modelForm.thinking = false
    modelForm.thinkingDepth = 'high'
    showModelDialog.value = true
  }

  function handleAddModelConfirm() {
    if (!modelForm.identifier) {
      MessageUtil.warning('请输入模型标识')
      return
    }
    if (!modelForm.name) {
      MessageUtil.warning('请输入显示名称')
      return
    }
    if (form.models.some((m) => m.identifier === modelForm.identifier)) {
      MessageUtil.warning('模型标识已存在')
      return
    }
    form.models.push({
      identifier: modelForm.identifier,
      name: modelForm.name,
      thinking: modelForm.thinking,
      thinkingDepth: modelForm.thinking ? modelForm.thinkingDepth : 'high'
    })
    showModelDialog.value = false
    MessageUtil.success('模型已添加')
  }

  function handleDeleteModel(row: AiModel) {
    const index = form.models.findIndex((m) => m.identifier === row.identifier)
    if (index > -1) form.models.splice(index, 1)
  }

  const fetching = ref(false)
  const showFetchDialog = ref(false)
  const fetchedModels = ref<Array<{ id: string; name: string }>>([])
  const selectedFetchModels = ref<string[]>([])
  const importingModels = ref(false)

  async function handleFetchModels() {
    const baseUrl = isOrca.value ? ORCA_ROUTER_BASE_URL : form.baseUrl
    if (!form.key) {
      MessageUtil.warning(isOrca.value ? '请先填写密钥' : '请先填写接口地址和密钥')
      return
    }
    if (!baseUrl) {
      MessageUtil.warning('请先填写接口地址')
      return
    }
    fetching.value = true
    try {
      const client = new OpenAI({
        baseURL: baseUrl,
        apiKey: form.key,
        dangerouslyAllowBrowser: true
      })
      const response = await client.models.list()
      const models = response.data || []
      fetchedModels.value = models
        .filter((m) => !form.models.some((fm) => fm.identifier === m.id))
        .map((m) => ({ id: m.id, name: m.id }))
      selectedFetchModels.value = fetchedModels.value.map((m) => m.id)
      showFetchDialog.value = fetchedModels.value.length > 0
      if (fetchedModels.value.length === 0) {
        MessageUtil.info('未获取到新模型，或所有模型已存在')
      }
    } catch (e) {
      MessageUtil.error('获取模型失败: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      fetching.value = false
    }
  }

  function handleImportModels() {
    if (selectedFetchModels.value.length === 0) {
      MessageUtil.warning('请至少选择一个模型')
      return
    }
    importingModels.value = true
    try {
      const matched = fetchedModels.value.filter((m) => selectedFetchModels.value.includes(m.id))
      for (const m of matched) {
        form.models.push({
          identifier: m.id,
          name: m.name,
          thinking: false,
          thinkingDepth: 'high'
        })
      }
      showFetchDialog.value = false
      MessageUtil.success(`已导入 ${matched.length} 个模型`)
    } finally {
      importingModels.value = false
    }
  }

  return {
    items,
    selectedId,
    collapsed,
    toggleCollapse,
    isCreating,
    provideType,
    isOrca,
    provideTypeOptions: PROVIDE_TYPE_OPTIONS,
    form,
    namePresets,
    providerPreset,
    canSave,
    canFetch,
    saving,
    fetching,
    onProvideTypeChange,
    onNameChange,
    selectItem,
    handleAdd,
    handleDelete,
    handleSave,
    modelColumns,
    showModelDialog,
    modelSaving,
    modelForm,
    openAddModel,
    handleAddModelConfirm,
    handleDeleteModel,
    showFetchDialog,
    fetchedModels,
    selectedFetchModels,
    importingModels,
    handleFetchModels,
    handleImportModels
  }
}
