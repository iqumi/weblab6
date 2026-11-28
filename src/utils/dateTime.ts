const DISPLAY_FORMAT = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function toDateTimeLocalValue(isoDate: string | null): string {
  if (isoDate === null) {
    return ''
  }

  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDateTimeLocalValue(value: string): string | null {
  if (value === '') {
    return null
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toISOString()
}

export function formatDateTime(isoDate: string): string {
  return DISPLAY_FORMAT.format(new Date(isoDate))
}
