<script setup lang="ts">
defineProps<{
  modelValue: string
  tags: string[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function handleChange(event: Event): void {
  if (event.target instanceof HTMLSelectElement) {
    emit('update:modelValue', event.target.value)
  }
}
</script>

<template>
  <div class="tag-select">
    <label class="visually-hidden" for="task-tag-filter"
      >Фильтр по метке</label
    >
    <select
      id="task-tag-filter"
      class="field"
      :value="modelValue"
      @change="handleChange"
    >
      <option value="">Все метки</option>
      <option v-for="tag in tags" :key="tag" :value="tag">{{ tag }}</option>
    </select>
  </div>
</template>
