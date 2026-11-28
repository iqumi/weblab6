<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  type Todo,
  type TodoDraft,
  type TodoErrors,
  type TodoField
} from '../domain/todo'
import { focusFirstInvalidField } from '../utils/focus'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../utils/dateTime'
import { PRIORITY_LABELS } from '../utils/priority'
import FormField from './FormField.vue'

const EXTENDED_FIELDS: TodoField[] = [
  'startDate',
  'dueDate',
  'priority',
  'tags'
]

const props = defineProps<{
  isOpen: boolean
  todo: Todo | null
  errors: TodoErrors
}>()

const emit = defineEmits<{
  submit: [draft: TodoDraft]
  close: []
}>()

const dialogElement = ref<HTMLDialogElement | null>(null)
const formElement = ref<HTMLFormElement | null>(null)
const inputElement = ref<HTMLInputElement | null>(null)
const title = ref('')
const startDate = ref('')
const dueDate = ref('')
const priority = ref<number>(DEFAULT_PRIORITY)
const tagsText = ref('')
const isExtendedOpen = ref(false)
const fieldErrors = ref<TodoErrors>({})
let openerElement: HTMLElement | null = null

const isEditing = computed(() => props.todo !== null)
const heading = computed(() =>
  isEditing.value ? 'Редактирование задачи' : 'Новая задача'
)
const submitLabel = computed(() => (isEditing.value ? 'Сохранить' : 'Добавить'))

function hasExtendedValues(todo: Todo | null): boolean {
  return (
    todo !== null &&
    (todo.startDate !== null ||
      todo.dueDate !== null ||
      todo.priority !== DEFAULT_PRIORITY ||
      todo.tags.length > 0)
  )
}

function clearErrors(...fields: TodoField[]): void {
  for (const field of fields) {
    delete fieldErrors.value[field]
  }
}

async function openDialog(): Promise<void> {
  openerElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  title.value = props.todo?.title ?? ''
  startDate.value = toDateTimeLocalValue(props.todo?.startDate ?? null)
  dueDate.value = toDateTimeLocalValue(props.todo?.dueDate ?? null)
  priority.value = props.todo?.priority ?? DEFAULT_PRIORITY
  tagsText.value = props.todo?.tags.join(', ') ?? ''
  isExtendedOpen.value = hasExtendedValues(props.todo)
  fieldErrors.value = {}
  await nextTick()
  dialogElement.value?.showModal()
  inputElement.value?.focus()
  inputElement.value?.select()
}

function closeDialog(): void {
  dialogElement.value?.close()
}

function handleClose(): void {
  emit('close')
  if (openerElement?.isConnected) {
    openerElement.focus()
  }
  openerElement = null
}

function handleExtendedToggle(event: Event): void {
  if (event.target instanceof HTMLDetailsElement) {
    isExtendedOpen.value = event.target.open
  }
}

function handleSubmit(): void {
  emit('submit', {
    title: title.value,
    startDate: fromDateTimeLocalValue(startDate.value),
    dueDate: fromDateTimeLocalValue(dueDate.value),
    priority: priority.value,
    tags: tagsText.value.split(',')
  })
}

watch(
  () => props.isOpen,
  (isOpen) => {
    const isDialogOpen = dialogElement.value?.open ?? false
    if (isOpen && !isDialogOpen) {
      openDialog()
    } else if (!isOpen && isDialogOpen) {
      closeDialog()
    }
  }
)

watch(
  () => props.errors,
  async (errors) => {
    fieldErrors.value = { ...errors }
    if (EXTENDED_FIELDS.some((field) => errors[field])) {
      isExtendedOpen.value = true
    }
    await nextTick()
    if (Object.keys(errors).length > 0 && formElement.value) {
      focusFirstInvalidField(formElement.value)
    }
  }
)

watch(title, () => clearErrors('title', 'form'))
watch(startDate, () => clearErrors('startDate', 'dueDate'))
watch(dueDate, () => clearErrors('startDate', 'dueDate'))
watch(priority, () => clearErrors('priority'))
watch(tagsText, () => clearErrors('tags'))
</script>

<template>
  <dialog
    ref="dialogElement"
    class="modal"
    aria-labelledby="todo-dialog-title"
    @close="handleClose"
    @click.self="emit('close')"
  >
    <form
      ref="formElement"
      class="modal__form"
      novalidate
      @submit.prevent="handleSubmit"
    >
      <h2 id="todo-dialog-title" class="modal__title">{{ heading }}</h2>

      <p v-if="fieldErrors.form" class="notice notice--error" role="alert">
        {{ fieldErrors.form }}
      </p>

      <label class="modal__label" for="todo-dialog-input">Название</label>
      <input
        id="todo-dialog-input"
        ref="inputElement"
        v-model="title"
        class="field"
        name="title"
        type="text"
        maxlength="200"
        autocomplete="off"
        required
        :aria-invalid="fieldErrors.title ? 'true' : undefined"
        :aria-describedby="fieldErrors.title ? 'todo-dialog-error' : undefined"
      />
      <p
        v-if="fieldErrors.title"
        id="todo-dialog-error"
        class="modal__error"
        role="alert"
      >
        {{ fieldErrors.title }}
      </p>

      <details
        class="modal__extra"
        :open="isExtendedOpen"
        @toggle="handleExtendedToggle"
      >
        <summary class="modal__summary">Дополнительно</summary>

        <div class="modal__extra-fields">
          <FormField
            id="todo-dialog-start"
            v-model="startDate"
            label="Начало (дата и время)"
            type="datetime-local"
            :error="fieldErrors.startDate"
          />
          <FormField
            id="todo-dialog-due"
            v-model="dueDate"
            label="Дедлайн (дата и время)"
            type="datetime-local"
            :error="fieldErrors.dueDate"
          />

          <div class="form-field">
            <label class="form-field__label" for="todo-dialog-priority"
              >Приоритет</label
            >
            <select
              id="todo-dialog-priority"
              v-model.number="priority"
              class="field"
              name="priority"
              :aria-invalid="fieldErrors.priority ? 'true' : undefined"
              :aria-describedby="
                fieldErrors.priority ? 'todo-dialog-priority-error' : undefined
              "
            >
              <option v-for="level in PRIORITIES" :key="level" :value="level">
                {{ level }} — {{ PRIORITY_LABELS[level] }}
              </option>
            </select>
            <p
              v-if="fieldErrors.priority"
              id="todo-dialog-priority-error"
              class="form-field__error"
            >
              {{ fieldErrors.priority }}
            </p>
          </div>

          <FormField
            id="todo-dialog-tags"
            v-model="tagsText"
            label="Метки (через запятую)"
            :error="fieldErrors.tags"
          />
        </div>
      </details>

      <div class="modal__actions">
        <button
          type="button"
          class="button button--secondary"
          @click="emit('close')"
        >
          Отмена
        </button>
        <button type="submit" class="button button--primary">
          {{ submitLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>
