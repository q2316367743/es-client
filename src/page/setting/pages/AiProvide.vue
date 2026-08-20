<template>
  <page-layout>
    <template #title>
      <span>AI 设置</span>
      <t-button
        theme="primary"
        variant="text"
        shape="square"
        class="ml-8px"
        @click="toggleCollapse()"
      >
        <template #icon>
          <view-list-icon />
        </template>
      </t-button>
    </template>
    <div class="ai-setting-layout">
      <div :class="['ai-setting-sidebar', { 'is-collapsed': collapsed }]">
        <div class="ai-setting-sidebar__header">
          <span class="ai-setting-sidebar__title">提供方列表</span>
          <t-button theme="primary" size="small" @click="handleAdd">
            <template #icon><AddIcon /></template>
            新增
          </t-button>
        </div>
        <div class="ai-setting-sidebar__list">
          <div
            v-for="item in items"
            :key="item.id"
            :class="['ai-setting-sidebar__item', { 'is-active': selectedId === item.id }]"
          >
            <div class="ai-setting-sidebar__item-content" @click="selectItem(item.id)">
              <span class="ai-setting-sidebar__item-name">{{ item.name || '未命名' }}</span>
            </div>
            <t-popconfirm content="确定删除此提供方？" @confirm="handleDelete(item.id)">
              <t-button theme="danger" variant="text" size="small">
                <template #icon><DeleteIcon /></template>
              </t-button>
            </t-popconfirm>
          </div>
          <t-empty v-if="items.length === 0" description="暂无提供方，点击新增添加" />
        </div>
      </div>

      <div class="ai-setting-main">
        <template v-if="!selectedId && !isCreating">
          <t-empty description="请选择一个提供方或新增" class="mt-25vh" />
        </template>
        <template v-else>
          <t-form :data="form" layout="vertical" class="ai-setting-form">
            <t-form-item label="提供方类型" name="provideType">
              <t-radio-group
                v-model="provideType"
                theme="button"
                variant="primary-filled"
                :options="provideTypeOptions"
                @change="onProvideTypeChange"
              />
            </t-form-item>
            <t-form-item v-if="!isOrca" label="名称" name="name">
              <t-auto-complete
                v-model="form.name"
                :options="namePresets"
                allow-input
                filterable
                clearable
                creatable
                placeholder="选择或输入，例如：OpenAI、DeepSeek"
                @change="onNameChange"
              />
            </t-form-item>
            <t-form-item v-if="!isOrca" label="接口地址" name="baseUrl">
              <t-input v-model="form.baseUrl" placeholder="例如：https://api.openai.com/v1" />
            </t-form-item>
            <t-form-item label="密钥" name="key">
              <div class="flex items-center w-full">
                <t-input
                  v-model="form.key"
                  type="password"
                  placeholder="请输入 API Key"
                  allow-clear
                />
                <t-link
                  v-if="providerPreset && providerPreset.invitation"
                  theme="primary"
                  class="shrink-0 ml-8px"
                  :href="providerPreset.invitation"
                  target="_blank"
                >
                  立即获取接口密钥
                </t-link>
              </div>
            </t-form-item>
            <t-form-item>
              <t-space>
                <t-button theme="primary" :loading="saving" :disabled="!canSave" @click="handleSave">
                  保存
                </t-button>
                <t-button :disabled="!canFetch" :loading="fetching" @click="handleFetchModels">
                  从接口获取模型
                </t-button>
              </t-space>
            </t-form-item>
          </t-form>

          <t-divider />

          <div class="model-section">
            <div class="model-section__header">
              <span class="model-section__title">模型列表</span>
              <t-button size="small" @click="openAddModel">
                <template #icon><AddIcon /></template>
                添加模型
              </t-button>
            </div>
            <t-table
              v-if="form.models.length > 0"
              :data="form.models"
              :columns="modelColumns"
              row-key="id"
              size="small"
              hover
              :bordered="true"
              table-layout="fixed"
              style="margin-top: 12px"
            >
              <template #identifier="{ row }">
                <t-tag variant="light" size="small">{{ row.identifier }}</t-tag>
              </template>
              <template #thinking="{ row }">
                <t-switch v-model="row.thinking" size="small" />
              </template>
              <template #thinkingDepth="{ row }">
                <t-select
                  v-if="row.thinking"
                  v-model="row.thinkingDepth"
                  size="small"
                  style="width: 80px"
                >
                  <t-option value="high" label="高" />
                  <t-option value="max" label="最大" />
                </t-select>
                <span v-else class="text-muted">-</span>
              </template>
              <template #action="{ row }">
                <t-button
                  theme="danger"
                  variant="text"
                  size="small"
                  @click="handleDeleteModel(row)"
                >
                  <template #icon><DeleteIcon /></template>
                </t-button>
              </template>
            </t-table>
            <t-empty v-else description="暂无模型，请从接口获取或手动添加" style="margin-top: 12px" />
          </div>
        </template>
      </div>
    </div>

    <t-dialog
      v-model:visible="showModelDialog"
      header="添加模型"
      :confirm-btn="{ content: '添加', loading: modelSaving }"
      @confirm="handleAddModelConfirm"
      @cancel="showModelDialog = false"
    >
      <t-form :data="modelForm" layout="vertical">
        <t-form-item label="模型标识" name="identifier">
          <t-input v-model="modelForm.identifier" placeholder="例如：gpt-4o、deepseek-chat" />
        </t-form-item>
        <t-form-item label="显示名称" name="name">
          <t-input v-model="modelForm.name" placeholder="例如：GPT-4o、DeepSeek Chat" />
        </t-form-item>
        <t-form-item label="支持思考" name="thinking">
          <t-switch v-model="modelForm.thinking" />
        </t-form-item>
        <t-form-item v-if="modelForm.thinking" label="思考深度" name="thinkingDepth">
          <t-select v-model="modelForm.thinkingDepth" style="width: 120px">
            <t-option value="high" label="高" />
            <t-option value="max" label="最大" />
          </t-select>
        </t-form-item>
      </t-form>
    </t-dialog>

    <t-dialog
      v-model:visible="showFetchDialog"
      header="选择要导入的模型"
      :confirm-btn="{ content: '导入选中', loading: importingModels }"
      @confirm="handleImportModels"
      @cancel="showFetchDialog = false"
    >
      <t-checkbox-group v-model="selectedFetchModels">
        <t-checkbox
          v-for="m in fetchedModels"
          :key="m.id"
          :value="m.id"
          :label="`${m.id}${m.name ? ' (' + m.name + ')' : ''}`"
        />
      </t-checkbox-group>
      <t-empty v-if="fetchedModels.length === 0" description="未获取到模型数据" />
    </t-dialog>
  </page-layout>
</template>

<script lang="ts" setup>
import { AddIcon, DeleteIcon, ViewListIcon } from 'tdesign-icons-vue-next'
import { useAiProvideEditor } from './ai-provide/useAiProvideEditor'

const {
  items,
  selectedId,
  collapsed,
  toggleCollapse,
  isCreating,
  provideType,
  isOrca,
  provideTypeOptions,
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
} = useAiProvideEditor()
</script>

<style scoped lang="less" src="./ai-provide/AiProvide.less"></style>
