<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch
} from 'vue'
import { storeToRefs } from 'pinia'
import AppIcon from '../components/AppIcon.vue'
import CheckboxField from '../components/CheckboxField.vue'
import SearchBar from '../components/SearchBar.vue'
import TagSelect from '../components/TagSelect.vue'
import TodoDialog from '../components/TodoDialog.vue'
import TodoList from '../components/TodoList.vue'
import TodoTabs from '../components/TodoTabs.vue'
import type { TodoDraft, TodoErrors } from '../domain/todo'
import type { TodoView } from '../domain/todoRules'
import { useTodoStore } from '../stores/todo'

interface DialogState {
  isOpen: boolean
  editingId: number | null
  errors: TodoErrors
}

const NOW_REFRESH_INTERVAL_MS = 60_000

const VIEW_TABS: { id: TodoView; label: string }[] = [
  { id: 'search', label: 'Поиск' },
  { id: 'all', label: 'Все' },
  { id: 'today', label: 'На сегодня' },
  { id: 'week', label: 'Грядущие' },
  { id: 'done', label: 'Выполненные' }
]

const EMPTY_MESSAGES: Record<TodoView, string> = {
  search: 'Невыполненных задач нет',
  all: 'Задач пока нет. Добавьте первую!',
  today: 'На сегодня задач с дедлайном нет',
  week: 'На этой неделе задач с дедлайном нет',
  done: 'Выполненных задач пока нет'
}

const todoStore = useTodoStore()
const {
  activeView,
  query,
  tag,
  tags,
  showDoneToday,
  showDoneWeek,
  visibleTodos,
  hasSearchCriteria
} = storeToRefs(todoStore)

const listComponent = ref<InstanceType<typeof TodoList> | null>(null)
const addButton = ref<HTMLButtonElement | null>(null)
const dialog = reactive<DialogState>({
  isOpen: false,
  editingId: null,
  errors: {}
})
let refreshTimerId: number | undefined

const editingTodo = computed(() =>
  dialog.editingId === null
    ? null
    : (todoStore.findTodo(dialog.editingId) ?? null)
)

const emptyMessage = computed(() =>
  hasSearchCriteria.value
    ? 'Ничего не найдено'
    : EMPTY_MESSAGES[activeView.value]
)

const statusMessage = computed(() =>
  hasSearchCriteria.value ? `Найдено задач: ${visibleTodos.value.length}` : ''
)

function openDialog(editingId: number | null): void {
  dialog.editingId = editingId
  dialog.errors = {}
  dialog.isOpen = true
}

function closeDialog(): void {
  dialog.isOpen = false
}

function focusTodo(id: number | undefined): void {
  if (id === undefined) {
    addButton.value?.focus()
  } else {
    listComponent.value?.focusTask(id)
  }
}

async function applyChange(id: number, change: () => void): Promise<void> {
  const visible = visibleTodos.value
  const index = visible.findIndex((todo) => todo.id === id)
  const neighbor = visible[index + 1] ?? visible[index - 1]

  change()
  await nextTick()

  const isStillVisible = visibleTodos.value.some((todo) => todo.id === id)
  focusTodo(isStillVisible ? id : neighbor?.id)
}

async function saveTodo(draft: TodoDraft): Promise<void> {
  const editedId = dialog.editingId
  const errors =
    editedId === null
      ? todoStore.addTodo(draft)
      : todoStore.updateTodo(editedId, draft)

  dialog.errors = errors
  if (Object.keys(errors).length > 0) {
    return
  }

  closeDialog()
  if (editedId === null) {
    return
  }

  await nextTick()
  const isStillVisible = visibleTodos.value.some((todo) => todo.id === editedId)
  if (!isStillVisible) {
    addButton.value?.focus()
  }
}

function handleToggle(id: number): Promise<void> {
  return applyChange(id, () => todoStore.toggleTodo(id))
}

function handleRemove(id: number): Promise<void> {
  return applyChange(id, () => todoStore.removeTodo(id))
}

watch(activeView, () => todoStore.refreshNow())

onMounted(() => {
  todoStore.refreshNow()
  refreshTimerId = window.setInterval(
    () => todoStore.refreshNow(),
    NOW_REFRESH_INTERVAL_MS
  )
})

onUnmounted(() => {
  window.clearInterval(refreshTimerId)
  todoStore.resetView()
})
</script>

<template>
  <div class="page__content">
    <div class="page__heading">
      <h1 class="page__title">Список задач</h1>
      <button
        ref="addButton"
        type="button"
        class="button button--primary"
        @click="openDialog(null)"
      >
        <AppIcon name="plus" />
        Добавить задачу
      </button>
    </div>

    <TodoTabs
      v-model="activeView"
      :tabs="VIEW_TABS"
      label="Представления списка"
    >
      <div v-if="activeView === 'search'" class="toolbar">
        <SearchBar v-model="query" />
        <TagSelect v-model="tag" :tags="tags" />
      </div>

      <CheckboxField
        v-else-if="activeView === 'today'"
        id="show-done-today"
        v-model="showDoneToday"
        label="Показать выполненные"
      />

      <CheckboxField
        v-else-if="activeView === 'week'"
        id="show-done-week"
        v-model="showDoneWeek"
        label="Показать выполненные"
      />

      <p class="visually-hidden" role="status">{{ statusMessage }}</p>

      <TodoList
        ref="listComponent"
        :todos="visibleTodos"
        :empty-message="emptyMessage"
        @toggle="handleToggle"
        @edit="openDialog"
        @remove="handleRemove"
      />
    </TodoTabs>

    <TodoDialog
      :is-open="dialog.isOpen"
      :todo="editingTodo"
      :errors="dialog.errors"
      @submit="saveTodo"
      @close="closeDialog"
    />
  </div>
</template>
