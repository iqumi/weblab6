import type { TodoRepository } from '../application/TodoRepository'
import {
  DEFAULT_PRIORITY,
  isPriority,
  isValidDate,
  normalizeDate,
  normalizeTags,
  type Todo
} from '../domain/todo'
import { isInteger, isRecord, parseJson } from '../utils/guards'

const STORAGE_KEY = 'todo-list:todos'

type TodoStorage = Pick<Storage, 'getItem' | 'setItem'>

function parseDate(value: unknown): string | null {
  return isValidDate(value) ? normalizeDate(value) : null
}

function parseTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  return normalizeTags(
    value.filter((tag): tag is string => typeof tag === 'string')
  )
}

function parseTodo(value: unknown): Todo | null {
  if (!isRecord(value)) {
    return null
  }

  const { id, ownerId, title, done, startDate, dueDate, priority, tags } = value
  if (
    !isInteger(id) ||
    !isInteger(ownerId) ||
    typeof title !== 'string' ||
    title.trim() === '' ||
    typeof done !== 'boolean'
  ) {
    return null
  }

  return {
    id,
    ownerId,
    title,
    done,
    startDate: parseDate(startDate),
    dueDate: parseDate(dueDate),
    priority: isPriority(priority) ? priority : DEFAULT_PRIORITY,
    tags: parseTags(tags)
  }
}

function parseTodos(items: unknown[]): Todo[] {
  const knownKeys = new Set<string>()
  const result: Todo[] = []

  for (const item of items) {
    const todo = parseTodo(item)
    const key = todo ? `${todo.ownerId}:${todo.id}` : ''
    if (todo && !knownKeys.has(key)) {
      knownKeys.add(key)
      result.push(todo)
    }
  }

  return result
}

function readAll(storage: TodoStorage): Todo[] {
  try {
    const stored = parseJson(storage.getItem(STORAGE_KEY) ?? 'null')
    if (!isRecord(stored) || !Array.isArray(stored.todos)) {
      return []
    }
    return parseTodos(stored.todos)
  } catch {
    return []
  }
}

function writeAll(storage: TodoStorage, todos: Todo[]): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ todos }))
  } catch {
    return
  }
}

export function createLocalStorageTodoRepository(
  storage: TodoStorage = localStorage
): TodoRepository {
  return {
    load(ownerId) {
      return readAll(storage).filter((todo) => todo.ownerId === ownerId)
    },

    save(ownerId, todos) {
      const otherTodos = readAll(storage).filter(
        (todo) => todo.ownerId !== ownerId
      )
      const ownTodos = todos.filter((todo) => todo.ownerId === ownerId)
      writeAll(storage, [...otherTodos, ...ownTodos])
    }
  }
}
