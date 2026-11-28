import type { Todo } from './todo'

export type TodoView = 'search' | 'all' | 'today' | 'week' | 'done'

export interface TodoSelection {
  view: TodoView
  now: Date
  query: string
  tag: string
  showDone: boolean
}

const DAYS_IN_WEEK = 7

function compareOptionalDates(first: string | null, second: string | null) {
  if (first === null && second === null) {
    return 0
  }
  if (first === null) {
    return 1
  }
  if (second === null) {
    return -1
  }
  return Date.parse(first) - Date.parse(second)
}

export function compareTodos(first: Todo, second: Todo): number {
  return (
    Number(first.done) - Number(second.done) ||
    second.priority - first.priority ||
    compareOptionalDates(first.dueDate, second.dueDate) ||
    compareOptionalDates(first.startDate, second.startDate) ||
    first.id - second.id
  )
}

export function sortTodos(todos: readonly Todo[]): Todo[] {
  return [...todos].sort(compareTodos)
}

export function matchesQuery(todo: Todo, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase()
  return (
    normalizedQuery === '' || todo.title.toLowerCase().includes(normalizedQuery)
  )
}

export function hasTag(todo: Todo, tag: string): boolean {
  const normalizedTag = tag.trim().toLowerCase()
  return (
    normalizedTag === '' ||
    todo.tags.some((todoTag) => todoTag.toLowerCase() === normalizedTag)
  )
}

export function collectTags(todos: readonly Todo[]): string[] {
  const tagsByKey = new Map<string, string>()

  for (const todo of todos) {
    for (const tag of todo.tags) {
      const key = tag.toLowerCase()
      if (!tagsByKey.has(key)) {
        tagsByKey.set(key, tag)
      }
    }
  }

  return [...tagsByKey.values()].sort((first, second) =>
    first.localeCompare(second)
  )
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function startOfDay(date: Date): Date {
  return addDays(date, 0)
}

function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK
  return addDays(date, -daysSinceMonday)
}

function isDueBetween(todo: Todo, start: Date, end: Date): boolean {
  if (todo.dueDate === null) {
    return false
  }
  const due = Date.parse(todo.dueDate)
  return due >= start.getTime() && due < end.getTime()
}

export function isDueToday(todo: Todo, now: Date): boolean {
  const start = startOfDay(now)
  return isDueBetween(todo, start, addDays(start, 1))
}

export function isDueThisWeek(todo: Todo, now: Date): boolean {
  const start = startOfWeek(now)
  return isDueBetween(todo, start, addDays(start, DAYS_IN_WEEK))
}

function isInView(todo: Todo, selection: TodoSelection): boolean {
  const { view, now, query, tag, showDone } = selection

  switch (view) {
    case 'search':
      return !todo.done && matchesQuery(todo, query) && hasTag(todo, tag)
    case 'all':
      return true
    case 'today':
      return (showDone || !todo.done) && isDueToday(todo, now)
    case 'week':
      return (showDone || !todo.done) && isDueThisWeek(todo, now)
    case 'done':
      return todo.done
  }
}

export function selectTodos(
  todos: readonly Todo[],
  selection: TodoSelection
): Todo[] {
  return sortTodos(todos.filter((todo) => isInView(todo, selection)))
}
