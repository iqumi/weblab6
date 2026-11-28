import type { Todo } from '../domain/todo'

export interface TodoRepository {
  load(ownerId: number): Todo[]
  save(ownerId: number, todos: Todo[]): void
}
