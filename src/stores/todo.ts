import { defineStore } from 'pinia'
import type { Todo, TodoDraft, TodoErrors } from '../domain/todo'
import { collectTags, selectTodos, type TodoView } from '../domain/todoRules'
import type { TodoSaveResult } from '../application/todoService'
import { todoService } from '../setup/todo'
import { useUserStore } from './user'

interface TodoState {
  todos: Todo[]
  activeView: TodoView
  query: string
  tag: string
  showDoneToday: boolean
  showDoneWeek: boolean
  now: number
}

const NOT_AUTHENTICATED_ERRORS: TodoErrors = {
  form: 'Войдите в аккаунт, чтобы работать с задачами'
}

export const useTodoStore = defineStore('todo', {
  state: (): TodoState => ({
    todos: [],
    activeView: 'all',
    query: '',
    tag: '',
    showDoneToday: false,
    showDoneWeek: false,
    now: Date.now()
  }),

  getters: {
    tags: (state): string[] => collectTags(state.todos),

    visibleTodos: (state): Todo[] =>
      selectTodos(state.todos, {
        view: state.activeView,
        now: new Date(state.now),
        query: state.query,
        tag: state.tag,
        showDone:
          state.activeView === 'today'
            ? state.showDoneToday
            : state.showDoneWeek
      }),

    hasSearchCriteria: (state): boolean =>
      state.activeView === 'search' &&
      (state.query.trim() !== '' || state.tag !== '')
  },

  actions: {
    currentOwnerId(): number | null {
      return useUserStore().currentUser?.id ?? null
    },

    findTodo(id: number): Todo | undefined {
      return this.todos.find((todo) => todo.id === id)
    },

    applyTodos(todos: Todo[]): void {
      this.todos = todos
      if (this.tag !== '' && !this.tags.includes(this.tag)) {
        this.tag = ''
      }
    },

    applySaveResult(result: TodoSaveResult): TodoErrors {
      if (!result.ok) {
        return result.errors
      }
      this.applyTodos(result.todos)
      return {}
    },

    load(): void {
      const ownerId = this.currentOwnerId()
      this.applyTodos(ownerId === null ? [] : todoService.loadTodos(ownerId))
    },

    addTodo(draft: TodoDraft): TodoErrors {
      const ownerId = this.currentOwnerId()
      if (ownerId === null) {
        return NOT_AUTHENTICATED_ERRORS
      }
      return this.applySaveResult(todoService.createTodo(ownerId, draft))
    },

    updateTodo(id: number, draft: TodoDraft): TodoErrors {
      const ownerId = this.currentOwnerId()
      if (ownerId === null) {
        return NOT_AUTHENTICATED_ERRORS
      }
      return this.applySaveResult(todoService.updateTodo(ownerId, id, draft))
    },

    toggleTodo(id: number): void {
      const ownerId = this.currentOwnerId()
      const todo = this.findTodo(id)
      if (ownerId !== null && todo) {
        this.applyTodos(todoService.setTodoDone(ownerId, id, !todo.done))
      }
    },

    removeTodo(id: number): void {
      const ownerId = this.currentOwnerId()
      if (ownerId !== null) {
        this.applyTodos(todoService.removeTodo(ownerId, id))
      }
    },

    refreshNow(): void {
      this.now = Date.now()
    },

    resetView(): void {
      this.activeView = 'all'
      this.query = ''
      this.tag = ''
      this.showDoneToday = false
      this.showDoneWeek = false
    }
  }
})
