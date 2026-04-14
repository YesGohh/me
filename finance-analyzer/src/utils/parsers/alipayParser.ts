import { Bill, BillType } from '../../types/bill'

export interface ParseResult {
  success: boolean
  bills: Bill[]
  errors: string[]
  debug?: string[]
  stats: {
    total: number
    imported: number
    skipped: number
  }
}

// 根据描述推断分类
function inferCategory(description: string, counterparty: string): string {
  const text = (description + counterparty).toLowerCase()
  
  if (text.includes('餐饮') || text.includes('食物') || text.includes('吃饭') || text.includes('饿了么') || text.includes('美团')) {
    return '餐饮'
  }
  if (text.includes('超市') || text.includes('购物') || text.includes('淘宝') || text.includes('京东')) {
    return '购物'
  }
  if (text.includes('交通') || text.includes('打车') || text.includes('地铁') || text.includes('公交')) {
    return '交通'
  }
  if (text.includes('电影') || text.includes('娱乐') || text.includes('游戏')) {
    return '娱乐'
  }
  if (text.includes('医疗') || text.includes('药店') || text.includes('医院')) {
    return '医疗'
  }
  if (text.includes('教育') || text.includes('课程') || text.includes('学费')) {
    return '教育'
  }
  if (text.includes('红包') || text.includes('礼金')) {
    return '礼金'
  }
  if (text.includes('还款')) {
    return '还款'
  }
  if (text.includes('投资') || text.includes('理财') || text.includes('基金')) {
    return '投资'
  }
  if (text.includes('转账')) {
    return '转账'
  }
  if (text.includes('公共服务') || text.includes('水') || text.includes('电') || text.includes('燃气') || text.includes('话费')) {
    return '公共服务'
  }
  
  return '其他'
}

// 解析金额
function parseAmount(amountStr: string): number {
  const cleaned = amountStr.replace(/[¥￥$垉",，。\s]/g, '').trim()
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : Math.abs(num)
}

// 解析日期
function parseDate(dateStr: string): string {
  const parts = dateStr.trim().split(/\s+/)[0]
  
  // 尝试多种日期格式
  const datePatterns = [
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/, // 2026-04-13 或 2026/04/13
    /^(\d{4})(\d{2})(\d{2})/, // 20260413
  ]
  
  for (const pattern of datePatterns) {
    const match = parts.match(pattern)
    if (match) {
      const [, year, month, day] = match
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }
  }
  
  return new Date().toISOString().split('T')[0]
}

// CSV解析
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if ((char === ',' || char === '\t') && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current.trim())
  return result
}

// 解析支付宝账单
function parseAlipayCSV(content: string): ParseResult {
  const errors: string[] = []
  const debug: string[] = []
  
  debug.push(`内容长度: ${content.length}`)
  
  const lines = content.split('\n')
  debug.push(`总行数: ${lines.length}`)
  
  let headerIndex = -1
  let headerFields: string[] = []
  
  // 查找表头行
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const line = lines[i].trim()
    
    if (line.length > 20 && (line.includes('交易时间') || line.includes('交易对方'))) {
      headerIndex = i
      headerFields = parseCSVLine(line)
      debug.push(`找到表头在行 ${i}: ${headerFields.slice(0, 7).join(', ')}`)
      break
    }
  }
  
  if (headerIndex === -1) {
    errors.push('未找到表头行')
    return {
      success: false,
      bills: [],
      errors,
      debug,
      stats: { total: 0, imported: 0, skipped: 0 }
    }
  }
  
  // 找到字段索引
  const dateIndex = headerFields.findIndex(f => f.includes('交易时间'))
  const typeIndex = headerFields.findIndex(f => f.includes('收/支'))
  const amountIndex = headerFields.findIndex(f => f === '金额')
  const descIndex = headerFields.findIndex(f => f.includes('商品说明'))
  const counterpartyIndex = headerFields.findIndex(f => f.includes('交易对方') && !f.includes('账号'))
  
  debug.push(`字段索引: 日期=${dateIndex}, 类型=${typeIndex}, 金额=${amountIndex}, 描述=${descIndex}, 对方=${counterpartyIndex}`)
  
  if (dateIndex === -1 || typeIndex === -1 || amountIndex === -1) {
    errors.push('表头字段不完整，缺少必要的列')
    return {
      success: false,
      bills: [],
      errors,
      debug,
      stats: { total: 0, imported: 0, skipped: 0 }
    }
  }
  
  const dataLines = lines.slice(headerIndex + 1)
  const bills: Bill[] = []
  let skipped = 0
  let errors2 = 0
  
  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i].trim()
    
    if (!line || line.length < 5) {
      skipped++
      continue
    }
    
    // 跳过分隔线等
    if (line.includes('------------------------') || line.includes('=')) {
      skipped++
      continue
    }
    
    const parts = parseCSVLine(line)
    
    if (parts.length < 7) {
      skipped++
      continue
    }
    
    const date = parts[dateIndex] || ''
    const type = parts[typeIndex] || ''
    const amountStr = parts[amountIndex] || ''
    const description = descIndex >= 0 ? (parts[descIndex] || '') : ''
    const counterparty = counterpartyIndex >= 0 ? (parts[counterpartyIndex] || '') : ''
    
    if (!date || !type) {
      skipped++
      continue
    }
    
    if (type !== '支出' && type !== '收入') {
      skipped++
      continue
    }
    
    const amount = parseAmount(amountStr)
    if (amount === 0) {
      skipped++
      if (errors2 < 3) {
        errors.push(`第 ${i + 1} 行: 金额为0`)
        errors2++
      }
      continue
    }
    
    const billType: BillType = type === '收入' ? 'income' : 'expense'
    const category = inferCategory(description, counterparty)
    
    const bill: Bill = {
      id: `alipay_${Date.now()}_${i}`,
      date: parseDate(date),
      amount: amount,
      type: billType,
      category: category,
      description: description || counterparty || '无描述',
      source: 'alipay',
      created_at: new Date().toISOString(),
      
      // 支付宝原始字段
      transactionTime: date,
      alipayTransactionType: parts[typeIndex + 1] || '',
      counterparty: counterparty,
      alipayCounterpartyAccount: counterpartyIndex >= 0 ? parts[counterpartyIndex] : '',
      paymentMethod: amountIndex + 1 < parts.length ? parts[amountIndex + 1] : '',
      transactionStatus: amountIndex + 2 < parts.length ? parts[amountIndex + 2] : '',
      orderNo: amountIndex + 3 < parts.length ? parts[amountIndex + 3] : '',
      merchantOrderNo: amountIndex + 4 < parts.length ? parts[amountIndex + 4] : '',
      remark: amountIndex + 5 < parts.length ? parts[amountIndex + 5] : '',
    }
    
    bills.push(bill)
  }
  
  if (bills.length === 0) {
    errors.push(`未解析到有效账单（跳过 ${skipped} 行）`)
  } else {
    debug.push(`成功解析 ${bills.length} 条账单`)
  }
  
  return {
    success: bills.length > 0,
    bills,
    errors,
    debug,
    stats: {
      total: dataLines.length,
      imported: bills.length,
      skipped: skipped
    }
  }
}

// 尝试多种编码读取文件
function tryParseWithEncodings(content: string): ParseResult {
  // 先尝试 UTF-8
  const result = parseAlipayCSV(content)
  if (result.success) {
    return result
  }
  
  // 如果UTF-8失败，可能是GBK编码，尝试重新解码
  // 注意：这里只是尝试，因为JavaScript原生不支持GBK
  // 更好的方法是使用其他库
  
  return result
}

export function parseAlipayFile(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        
        if (!content || content.trim().length === 0) {
          resolve({
            success: false,
            bills: [],
            errors: ['文件内容为空'],
            stats: { total: 0, imported: 0, skipped: 0 }
          })
          return
        }
        
        const result = tryParseWithEncodings(content)
        resolve(result)
      } catch (error) {
        resolve({
          success: false,
          bills: [],
          errors: [`解析失败: ${error instanceof Error ? error.message : '未知错误'}`],
          stats: { total: 0, imported: 0, skipped: 0 }
        })
      }
    }
    
    reader.onerror = () => {
      resolve({
        success: false,
        bills: [],
        errors: ['文件读取失败'],
        stats: { total: 0, imported: 0, skipped: 0 }
      })
    }
    
    // 尝试以 GBK 编码读取
    reader.readAsText(file, 'GBK')
  })
}
