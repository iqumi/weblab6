<script setup lang="ts">
defineProps<{
  id: string
  label: string
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function handleChange(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('update:modelValue', event.target.checked)
  }
}
</script>

<template>
  <div class="checkbox">
    <input
      :id="id"
      class="checkbox__input"
      type="checkbox"
      :checked="modelValue"
      @change="handleChange"
    />
    <label class="checkbox__label" :for="id">{{ label }}</label>
  </div>
</template>
