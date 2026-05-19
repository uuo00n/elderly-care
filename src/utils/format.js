import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.locale('zh-cn')
dayjs.extend(relativeTime)

export function formatDateTime(value, pattern = 'YYYY-MM-DD HH:mm:ss') {
  if (!value) return '-'
  return dayjs(value).format(pattern)
}

export function formatDate(value, pattern = 'YYYY-MM-DD') {
  if (!value) return '-'
  return dayjs(value).format(pattern)
}

export function fromNow(value) {
  if (!value) return '-'
  return dayjs(value).fromNow()
}

export { dayjs }
