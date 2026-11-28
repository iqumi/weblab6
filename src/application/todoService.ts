import {
  applyDraft,
  buildTodo,
  nextTodoId,
  validateTodoDraft,
  type Todo,
  type TodoDraft,
  type TodoErrors
} from '../domain/todo'
import type { TodoRepository } from './TodoRepository'

export type TodoSaveResult =
  | { ok: true; todos: Todo[] }
  | { ok: false; errors: TodoErrors }

export function createTodoService(repository: TodoRepository) {
  function persist(ownerId: number, todos: Todo[]): Todo[] {
    repository.save(ownerId, todos)
    return todos
  }

  return {
    loadTodos(ownerId: number): Todo[] {
      return repository.load(ownerId)
    },

    createTodo(ownerId: number, draft: TodoDraft): TodoSaveResult {
      const errors = validateTodoDraft(draft)
      if (Object.keys(errors).length > 0) {
        return { ok: false, errors }
      }

      const todos = repository.load(ownerId)
      const todo = buildTodo(nextTodoId(todos), ownerId, draft)
      return { ok: true, todos: persist(ownerId, [...todos, todo]) }
    },

    updateTodo(ownerId: number, id: number, draft: TodoDraft): TodoSaveResult {
      const errors = validateTodoDraft(draft)
      if (Object.keys(errors).length > 0) {
        return { ok: false, errors }
      }

      const todos = repository.load(ownerId)
      if (!todos.some((todo) => todo.id === id)) {
        return { ok: false, errors: { form: 'Задача не найдена' } }
      }

      const updatedTodos = todos.map((todo) =>
        todo.id === id ? applyDraft(todo, draft) : todo
      )
      return { ok: true, todos: persist(ownerId, updatedTodos) }
    },

    setTodoDone(ownerId: number, id: number, done: boolean): Todo[] {
      const todos = repository.load(ownerId)
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, done } : todo
      )
      return persist(ownerId, updatedTodos)
    },

    removeTodo(ownerId: number, id: number): Todo[] {
      const todos = repository.load(ownerId)
      return persist(
        ownerId,
        todos.filter((todo) => todo.id !== id)
      )
    }
  }
}
