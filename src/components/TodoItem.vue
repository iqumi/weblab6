<script setup lang="ts">
import { computed } from 'vue'
import type { Todo } from '../domain/todo'
import { formatDateTime } from '../utils/dateTime'
import { PRIORITY_LABELS } from '../utils/priority'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  todo: Todo
}>()

const emit = defineEmits<{
  toggle: [id: number]
  edit: [id: number]
  remove: [id: number]
}>()

const ids = computed(() => {
  const prefix = `task-${props.todo.id}`
  return {
    checkbox: `${prefix}-done`,
    title: `${prefix}-title`,
    edit: `${prefix}-edit`,
    remove: `${prefix}-remove`
  }
})
</script>

<template>
  <li class="task" :class="{ 'task--done': todo.done }">
    <input
      :id="ids.checkbox"
      class="task__checkbox"
      type="checkbox"
      :checked="todo.done"
      @change="emit('toggle', todo.id)"
    />

    <div class="task__body">
      <label :id="ids.title" :for="ids.checkbox" class="task__title">{{
        todo.title
      }}</label>

      <div class="task__meta">
        <span class="priority" :class="`priority--${todo.priority}`">
          Приоритет: {{ PRIORITY_LABELS[todo.priority] }}
        </span>
        <span v-if="todo.startDate">
          Начало:
          <time :datetime="todo.startDate">{{
            formatDateTime(todo.startDate)
          }}</time>
        </span>
        <span v-if="todo.dueDate">
          Дедлайн:
          <time :datetime="todo.dueDate">{{
            formatDateTime(todo.dueDate)
          }}</time>
        </span>
        <ul v-if="todo.tags.length > 0" class="task__tags" aria-label="Метки">
          <li v-for="tag in todo.tags" :key="tag" class="tag">{{ tag }}</li>
        </ul>
      </div>
    </div>

    <div class="task__actions">
      <button
        :id="ids.edit"
        type="button"
        class="icon-button"
        :aria-labelledby="`${ids.edit} ${ids.title}`"
        @click="emit('edit', todo.id)"
      >
        <span class="visually-hidden">Редактировать задачу</span>
        <AppIcon name="edit" />
      </button>
      <button
        :id="ids.remove"
        type="button"
        class="icon-button icon-button--danger"
        :aria-labelledby="`${ids.remove} ${ids.title}`"
        @click="emit('remove', todo.id)"
      >
        <span class="visually-hidden">Удалить задачу</span>
        <AppIcon name="trash" />
      </button>
    </div>
  </li>
</template>
