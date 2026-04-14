// 微信账单解析器 - 直接读取 Excel 文件
import { Bill, BillType } from '../../types/bill'
import * as XLSX from 'xlsx'

type ExcelCell = string | number | boolean | null | undefined
type ExcelRow = ExcelCell[]
type ExcelData = ExcelRow[]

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

function inferCategory(transactionType: string, description: string, counterparty: string): string {
  const text = (transactionType + description + counterparty).toLowerCase()
  
  if (text.includes('餐饮') || text.includes('食物') || text.includes('吃饭') || text.includes('美团') || text.includes('饿了么')) {
    return '餐饮'
  }
  if (text.includes('超市') || text.includes('购物') || text.includes('淘宝') || text.includes('京东') || text.includes('商城')) {
    return '购物'
  }
  if (text.includes('交通') || text.includes('打车') || text.includes('地铁') || text.includes('公交') || text.includes('一卡通')) {
    return '交通'
  }
  if (text.includes('电影') || text.includes('娱乐') || text.includes('游戏') || text.includes('会员')) {
    return '娱乐'
  }
  if (text.includes('医疗') || text.includes('药店') || text.includes('医院')) {
    return '医疗'
  }
  if (text.includes('教育') || text.includes('课程') || text.includes('学费')) {
    return '教育'
  }
  if (text.includes('红包')) {
    return '礼金'
  }
  if (text.includes('还款')) {
    return '还款'
  }
  if (text.includes('投资') || text.includes('理财')) {
    return '投资'
  }
  if (text.includes('转账')) {
    return '转账'
  }
  if (text.includes('话费') || text.includes('水费') || text.includes('电费') || text.includes('燃气')) {
    return '公共服务'
  }
  if (text.includes('充值')) {
    return '充值'
  }
  if (text.includes('提现')) {
    return '提现'
  }
  
  return '其他'
}

function parseAmount(amountStr: ExcelCell): number {
  if (typeof amountStr === 'number') {
    return Math.abs(amountStr)
  }
  const cleaned = String(amountStr).replace(/[¥￥$垉",，。\s]/g, '').trim()
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : Math.abs(num)
}

function parseDate(dateStr: ExcelCell): string {
  if (!dateStr) return new Date().toISOString().split('T')[0]
  
  if (typeof dateStr === 'number') {
    const date = XLSX.SSF.parse_date_code(dateStr)
    return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`
  }
  
  const parts = String(dateStr).trim().split(/\s+/)[0]
  
  const datePatterns = [
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/,
    /^(\d{4})(\d{2})(\d{2})/,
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

function extractBillsFromExcel(data: ExcelData): ParseResult {
  const errors: string[] = []
  const debug: string[] = []
  const bills: Bill[] = []
  
  debug.push(`Excel 数据行数: ${data.length}`)
  
  if (data.length === 0) {
    errors.push('Excel 文件为空')
    return { success: false, bills: [], errors, debug, stats: { total: 0, imported: 0, skipped: 0 } }
  }
  
  let headerIndex = -1
  let headers: string[] = []
  
  for (let i = 0; i < Math.min(data.length, 30); i++) {
    const row = data[i]
    if (!row || row.length === 0) continue
    
    const rowStr = row.map((cell: ExcelCell) => String(cell || '')).join('')
    
    const hasDateTime = rowStr.includes('交易时间')
    const hasType = rowStr.includes('交易类型')
    const hasCounterparty = rowStr.includes('交易对方')
    
    if (rowStr.length > 20 && hasDateTime && (hasType || hasCounterparty)) {
      headerIndex = i
      headers = row.map((cell: ExcelCell) => String(cell || '').trim())
      debug.push(`找到表头在行 ${i}: ${headers.slice(0, 8).join(' | ')}`)
      break
    }
  }
  
  if (headerIndex === -1) {
    errors.push('未找到表头行，请检查文件格式是否正确')
    debug.push(`搜索了前30行，未找到包含"交易时间"的表头`)
    return { success: false, bills: [], errors, debug, stats: { total: 0, imported: 0, skipped: 0 } }
  }
  
  const dateIndex = headers.findIndex(f => f.includes('交易时间'))
  const typeIndex = headers.findIndex(f => f.includes('收/支'))
  const amountIndex = headers.findIndex(f => f.includes('金额'))
  const descIndex = headers.findIndex(f => f.includes('商品'))
  const counterpartyIndex = headers.findIndex(f => f.includes('交易对方'))
  const transactionTypeIndex = headers.findIndex(f => f.includes('交易类型'))
  const paymentMethodIndex = headers.findIndex(f => f.includes('支付方式'))
  const statusIndex = headers.findIndex(f => f.includes('当前状态'))
  const orderNoIndex = headers.findIndex(f => f.includes('交易单号'))
  const merchantOrderNoIndex = headers.findIndex(f => f.includes('商户单号'))
  const remarkIndex = headers.findIndex(f => f.includes('备注'))
  
  debug.push(`字段索引: 日期=${dateIndex}, 类型=${typeIndex}, 金额=${amountIndex}`)
  
  if (dateIndex === -1 || amountIndex === -1) {
    errors.push('表头字段不完整，缺少必要的列')
    return { success: false, bills: [], errors, debug, stats: { total: 0, imported: 0, skipped: 0 } }
  }
  
  const dataRows = data.slice(headerIndex + 1)
  let skipped = 0
  
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i]
    if (!row || row.length === 0) {
      skipped++
      continue
    }
    
    const date = row[dateIndex]
    const type = String(row[typeIndex] || '').trim()
    const amountStr = row[amountIndex]
    const description = descIndex >= 0 ? String(row[descIndex] || '').trim() : ''
    const counterparty = counterpartyIndex >= 0 ? String(row[counterpartyIndex] || '').trim() : ''
    const transactionType = transactionTypeIndex >= 0 ? String(row[transactionTypeIndex] || '').trim() : ''
    const paymentMethod = paymentMethodIndex >= 0 ? String(row[paymentMethodIndex] || '').trim() : ''
    const status = statusIndex >= 0 ? String(row[statusIndex] || '').trim() : ''
    const orderNo = orderNoIndex >= 0 ? String(row[orderNoIndex] || '').trim() : ''
    const merchantOrderNo = merchantOrderNoIndex >= 0 ? String(row[merchantOrderNoIndex] || '').trim() : ''
    const remark = remarkIndex >= 0 ? String(row[remarkIndex] || '').trim() : ''
    
    if (!date || String(date).trim().length < 5) {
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
      continue
    }
    
    const billType: BillType = type === '收入' ? 'income' : 'expense'
    const category = inferCategory(transactionType, description, counterparty)
    
    const bill: Bill = {
      id: `wechat_${Date.now()}_${i}`,
      date: parseDate(date),
      amount: amount,
      type: billType,
      category: category,
      description: description || counterparty || '无描述',
      source: 'wechat',
      created_at: new Date().toISOString(),
      transactionTime: String(date),
      wechatTransactionType: transactionType,
      counterparty: counterparty,
      paymentMethod: paymentMethod,
      transactionStatus: status,
      orderNo: orderNo,
      merchantOrderNo: merchantOrderNo,
      remark: remark,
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
      total: dataRows.length,
      imported: bills.length,
      skipped: skipped
    }
  }
}

export function parseWechatFile(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    const debug: string[] = []
    
    try {
      debug.push(`文件名: ${file.name}`)
      debug.push(`文件大小: ${file.size} bytes`)
      
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer)
          const workbook = XLSX.read(data, { type: 'array' })
          
          debug.push(`Excel Sheet 数: ${workbook.SheetNames.length}`)
          
          const firstSheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[firstSheetName]
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as ExcelData
          
          const result = extractBillsFromExcel(jsonData)
          result.debug = [...debug, ...(result.debug || [])]
          resolve(result)
          
        } catch (error) {
          resolve({
            success: false,
            bills: [],
            errors: [`Excel 解析失败: ${error instanceof Error ? error.message : '未知错误'}`],
            debug,
            stats: { total: 0, imported: 0, skipped: 0 }
          })
        }
      }
      
      reader.onerror = () => {
        resolve({
          success: false,
          bills: [],
          errors: ['文件读取失败'],
          debug,
          stats: { total: 0, imported: 0, skipped: 0 }
        })
      }
      
      reader.readAsArrayBuffer(file)
      
    } catch (error) {
      resolve({
        success: false,
        bills: [],
        errors: ['解析失败: ' + (error instanceof Error ? error.message : '未知错误')],
        debug,
        stats: { total: 0, imported: 0, skipped: 0 }
      })
    }
  })
}
