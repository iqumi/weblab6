import { createTodoService } from '../application/todoService'
import { createLocalStorageTodoRepository } from '../infrastructure/localStorageTodoRepository'

export const todoService = createTodoService(
  createLocalStorageTodoRepository()
)
