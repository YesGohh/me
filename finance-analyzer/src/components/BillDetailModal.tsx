import { Bill } from '../types/bill'

interface BillDetailModalProps {
  bill: Bill | null
  onClose: () => void
}

export function BillDetailModal({ bill, onClose }: BillDetailModalProps) {
  if (!bill) return null

  const isAlipay = bill.source === 'alipay'
  const isWechat = bill.source === 'wechat'

  const details = []

  // 交易时间（通用）
  if (bill.transactionTime || bill.date) {
    details.push({ label: '交易时间', value: bill.transactionTime || bill.date })
  }

  // 微信特定字段
  if (isWechat) {
    if (bill.wechatTransactionType) {
      details.push({ label: '交易类型', value: bill.wechatTransactionType })
    }
    if (bill.counterparty) {
      details.push({ label: '交易对方', value: bill.counterparty })
    }
  }

  // 支付宝特定字段
  if (isAlipay) {
    if (bill.counterparty) {
      details.push({ label: '交易对方', value: bill.counterparty })
    }
    if (bill.alipayCounterpartyAccount) {
      details.push({ label: '对方账号', value: bill.alipayCounterpartyAccount })
    }
  }

  // 商品/描述（通用）
  details.push({ label: isWechat ? '商品' : '商品说明', value: bill.description || '-' })

  // 收/支（通用）
  details.push({ label: '收/支', value: bill.type === 'income' ? '收入' : '支出', highlight: true, isIncome: bill.type === 'income' })

  // 金额（通用）
  details.push({ label: '金额(元)', value: `¥${bill.amount.toFixed(2)}`, highlight: true, isIncome: bill.type === 'income' })

  // 微信特定字段
  if (isWechat) {
    if (bill.paymentMethod) {
      details.push({ label: '支付方式', value: bill.paymentMethod })
    }
    if (bill.transactionStatus) {
      details.push({ label: '当前状态', value: bill.transactionStatus })
    }
  }

  // 支付宝特定字段
  if (isAlipay) {
    if (bill.paymentMethod) {
      details.push({ label: '收/付款方式', value: bill.paymentMethod })
    }
    if (bill.transactionStatus) {
      details.push({ label: '交易状态', value: bill.transactionStatus })
    }
  }

  // 交易单号（通用）
  if (bill.orderNo) {
    details.push({ label: isWechat ? '交易单号' : '交易订单号', value: bill.orderNo })
  }

  // 商户单号（通用）
  if (bill.merchantOrderNo) {
    details.push({ label: isWechat ? '商户单号' : '商家订单号', value: bill.merchantOrderNo })
  }

  // 备注（通用）
  if (bill.remark) {
    details.push({ label: '备注', value: bill.remark })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4" style={{ borderColor: 'var(--color-border)' }}>
        <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold" style={{ color: 'var(--color-text)' }}>
                账单详情
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                {isWechat ? '微信支付' : isAlipay ? '支付宝' : '手动记录'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <div className="space-y-4">
            {details.map((detail, index) => (
              <div 
                key={index}
                className="flex items-start py-3 border-b last:border-b-0"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="w-32 flex-shrink-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                    {detail.label}
                  </p>
                </div>
                <div className="flex-1">
                  <p 
                    className="text-sm break-all"
                    style={{ 
                      color: detail.highlight 
                        ? (detail.isIncome ? 'var(--color-success)' : 'var(--color-danger)')
                        : 'var(--color-text)',
                      fontWeight: detail.highlight ? 'bold' : 'normal'
                    }}
                  >
                    {detail.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-lg font-medium transition-all hover:opacity-90"
              style={{ 
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
