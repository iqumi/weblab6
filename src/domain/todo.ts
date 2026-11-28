export const PRIORITIES = [0, 1, 2, 3] as const

export type Priority = (typeof PRIORITIES)[number]

export const DEFAULT_PRIORITY: Priority = 0

export interface Todo {
  id: number
  ownerId: number
  title: string
  done: boolean
  startDate: string | null
  dueDate: string | null
  priority: Priority
  tags: string[]
}

export interface TodoDraft {
  title: string
  startDate: string | null
  dueDate: string | null
  priority: number
  tags: string[]
}

export type TodoField = keyof TodoDraft | 'form'

export type TodoErrors = Partial<Record<TodoField, string>>

type TodoContent = Pick<
  Todo,
  'title' | 'startDate' | 'dueDate' | 'priority' | 'tags'
>

const ISO_DATE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/

export function isPriority(value: unknown): value is Priority {
  return PRIORITIES.some((priority) => priority === value)
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }

  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6])

  if (month < 1 || month > 12) {
    return false
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const isCalendarValid =
    day >= 1 && day <= daysInMonth && hour <= 23 && minute <= 59 && second <= 59

  return isCalendarValid && !Number.isNaN(Date.parse(value))
}

export function normalizeDate(value: string): string {
  return new Date(Date.parse(value)).toISOString()
}

export function normalizeTags(tags: readonly string[]): string[] {
  const knownKeys = new Set<string>()
  const result: string[] = []

  for (const tag of tags) {
    const name = tag.trim().replace(/\s+/g, ' ')
    const key = name.toLowerCase()
    if (name !== '' && !knownKeys.has(key)) {
      knownKeys.add(key)
      result.push(name)
    }
  }

  return result
}

export function validateTodoDraft(draft: TodoDraft): TodoErrors {
  const errors: TodoErrors = {}
  const { startDate, dueDate } = draft

  if (draft.title.trim() === '') {
    errors.title = 'Введите название задачи'
  }

  if (startDate !== null && !isValidDate(startDate)) {
    errors.startDate = 'Укажите корректные дату и время начала'
  }

  if (dueDate !== null && !isValidDate(dueDate)) {
    errors.dueDate = 'Укажите корректные дату и время дедлайна'
  }

  if (
    startDate !== null &&
    dueDate !== null &&
    !errors.startDate &&
    !errors.dueDate &&
    Date.parse(dueDate) < Date.parse(startDate)
  ) {
    errors.dueDate = 'Дедлайн не может быть раньше начала'
  }

  if (!isPriority(draft.priority)) {
    errors.priority = 'Выберите приоритет от 0 до 3'
  }

  return errors
}

function toTodoContent(draft: TodoDraft): TodoContent {
  return {
    title: draft.title.trim(),
    startDate: draft.startDate === null ? null : normalizeDate(draft.startDate),
    dueDate: draft.dueDate === null ? null : normalizeDate(draft.dueDate),
    priority: isPriority(draft.priority) ? draft.priority : DEFAULT_PRIORITY,
    tags: normalizeTags(draft.tags)
  }
}

export function buildTodo(
  id: number,
  ownerId: number,
  draft: TodoDraft
): Todo {
  return { id, ownerId, done: false, ...toTodoContent(draft) }
}

export function applyDraft(todo: Todo, draft: TodoDraft): Todo {
  return { ...todo, ...toTodoContent(draft) }
}

export function nextTodoId(todos: readonly Todo[]): number {
  return todos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1
}
