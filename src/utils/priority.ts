import type { Priority } from '../domain/todo'

export const PRIORITY_LABELS: Record<Priority, string> = {
  0: 'Низкий',
  1: 'Средний',
  2: 'Высокий',
  3: 'Срочный'
}
