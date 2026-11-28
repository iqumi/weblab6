<script setup lang="ts" generic="T extends string">
import { ref, useId } from 'vue'

const props = defineProps<{
  modelValue: T
  tabs: { id: T; label: string }[]
  label: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()

const baseId = useId()
const panelId = `${baseId}-panel`
const rootElement = ref<HTMLElement | null>(null)

function tabId(id: T): string {
  return `${baseId}-tab-${id}`
}

function activateTab(index: number): void {
  const tab = props.tabs[index]
  if (!tab) {
    return
  }
  emit('update:modelValue', tab.id)
  rootElement.value
    ?.querySelector<HTMLElement>(`[id="${tabId(tab.id)}"]`)
    ?.focus()
}

function handleKeydown(event: KeyboardEvent, index: number): void {
  const lastIndex = props.tabs.length - 1
  const targets: Record<string, number> = {
    ArrowRight: index === lastIndex ? 0 : index + 1,
    ArrowLeft: index === 0 ? lastIndex : index - 1,
    Home: 0,
    End: lastIndex
  }
  const target = targets[event.key]

  if (target !== undefined) {
    event.preventDefault()
    activateTab(target)
  }
}
</script>

<template>
  <div ref="rootElement" class="tabs">
    <div class="tabs__list" role="tablist" :aria-label="label">
      <button
        v-for="(tab, index) in tabs"
        :id="tabId(tab.id)"
        :key="tab.id"
        type="button"
        class="tabs__tab"
        role="tab"
        :aria-selected="tab.id === modelValue"
        :aria-controls="panelId"
        :tabindex="tab.id === modelValue ? 0 : -1"
        @click="emit('update:modelValue', tab.id)"
        @keydown="handleKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      :id="panelId"
      class="tabs__panel"
      role="tabpanel"
      :aria-labelledby="tabId(modelValue)"
    >
      <slot />
    </div>
  </div>
</template>
