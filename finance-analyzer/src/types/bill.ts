export type BillType = 'income' | 'expense'
export type BillSource = 'alipay' | 'wechat' | 'manual' | 'other'

export interface Bill {
  id: number | string
  date: string
  amount: number
  type: BillType
  category: string
  description: string
  source: BillSource | string
  created_at: string
  
  // 通用字段
  transactionTime?: string  // 交易时间
  
  // 支付宝字段
  alipayTransactionType?: string  // 支付宝：交易分类
  alipayCounterpartyAccount?: string  // 支付宝：对方账号
  
  // 微信字段
  wechatTransactionType?: string  // 微信：交易类型（商户消费、转账等）
  
  // 通用字段（支付宝/微信都有）
  counterparty?: string  // 交易对方
  paymentMethod?: string  // 支付宝：收/付款方式 | 微信：支付方式
  transactionStatus?: string  // 支付宝：交易状态 | 微信：当前状态
  orderNo?: string  // 支付宝：交易订单号 | 微信：交易单号
  merchantOrderNo?: string  // 支付宝：商家订单号 | 微信：商户单号
  remark?: string  // 备注
}

export interface BillFilters {
  search: string
  type: BillType | 'all'
  category: string
  source: BillSource | 'all'
  dateRange: {
    start: string
    end: string
  }
  amountRange: {
    min: number
    max: number
  }
}

export interface BillFormData {
  date: string
  amount: string
  type: BillType
  category: string
  description: string
  source: BillSource | string
}

export const categories = {
  expense: ['餐饮', '交通', '购物', '娱乐', '医疗', '教育', '其他'],
  income: ['工资', '投资', '礼金', '其他'],
}

export const categoryDetails = [
  { id: 'food', name: '餐饮', icon: 'F', color: '#F59E0B' },
  { id: 'transport', name: '交通', icon: 'T', color: '#3B82F6' },
  { id: 'shopping', name: '购物', icon: 'S', color: '#EC4899' },
  { id: 'entertainment', name: '娱乐', icon: 'E', color: '#8B5CF6' },
  { id: 'medical', name: '医疗', icon: 'M', color: '#EF4444' },
  { id: 'education', name: '教育', icon: 'D', color: '#06B6D4' },
  { id: 'salary', name: '工资', icon: 'W', color: '#10B981' },
  { id: 'investment', name: '投资', icon: 'I', color: '#6366F1' },
  { id: 'gift', name: '礼金', icon: 'G', color: '#F472B6' },
  { id: 'other', name: '其他', icon: 'O', color: '#6B7280' },
]

export const sources = [
  { id: 'alipay', name: '支付宝', icon: 'A' },
  { id: 'wechat', name: '微信', icon: 'W' },
  { id: 'manual', name: '手动添加', icon: 'M' },
  { id: 'other', name: '其他', icon: 'O' },
]
