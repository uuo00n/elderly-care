// 前端 CSV 导出（后端无导出端点时使用；当前表格数据直接落地）
// columns: [{ prop, label, formatter?(value, row) }]
export function exportCsv(filename, columns, rows) {
  const head = columns.map((c) => csvCell(c.label)).join(',')
  const body = (rows || []).map((row) => columns.map((c) => csvCell(formatCell(row, c))).join(','))
  // ﻿ BOM 让 Excel 正确识别 UTF-8 中文
  const content = `﻿${[head, ...body].join('\r\n')}`
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function formatCell(row, col) {
  const raw = row[col.prop]
  if (typeof col.formatter === 'function') return col.formatter(raw, row)
  return raw
}

function csvCell(value) {
  if (value == null) return ''
  const s = String(value)
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}
