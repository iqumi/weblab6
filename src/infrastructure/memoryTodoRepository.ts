import type { TodoRepository } from '../application/TodoRepository'
import type { Todo } from '../domain/todo'

function copyTodo(todo: Todo): Todo {
  return { ...todo, tags: [...todo.tags] }
}

export function createMemoryTodoRepository(): TodoRepository {
  const todosByOwner = new Map<number, Todo[]>()

  return {
    load(ownerId) {
      return (todosByOwner.get(ownerId) ?? []).map(copyTodo)
    },

    save(ownerId, todos) {
      const ownTodos = todos.filter((todo) => todo.ownerId === ownerId)
      todosByOwner.set(ownerId, ownTodos.map(copyTodo))
    }
  }
}
