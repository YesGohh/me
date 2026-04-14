import { Bill } from '../types/bill'

interface ImportPreviewProps {
  bills: Bill[]
  onConfirm: () => void
  onCancel: () => void
  stats: {
    total: number
    imported: number
    skipped: number
  }
  errors?: string[]
}

export function ImportPreview({ bills, onConfirm, onCancel, stats, errors }: ImportPreviewProps) {
  const totalIncome = bills.filter(b => b.type === 'income').reduce((sum, b) => sum + b.amount, 0)
  const totalExpense = bills.filter(b => b.type === 'expense').reduce((sum, b) => sum + b.amount, 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onCancel} />
      
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h3 className="text-xl font-semibold" style={{ color: 'var(--color-text)' }}>
              导入预览
            </h3>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
              共 {stats.imported} 笔账单（跳过 {stats.skipped} 笔）
            </p>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            ✕
          </button>
        </div>

        <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>总收入</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-success)' }}>
                +¥{totalIncome.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>总支出</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-danger)' }}>
                -¥{totalExpense.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>净收支</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
                {(totalIncome - totalExpense).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {errors && errors.length > 0 && (
          <div className="p-4 bg-yellow-50 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-sm font-medium mb-2" style={{ color: '#B45309' }}>
              警告信息（{errors.length} 条）
            </p>
            <div className="max-h-24 overflow-y-auto space-y-1">
              {errors.slice(0, 10).map((error, index) => (
                <p key={index} className="text-xs" style={{ color: '#92400E' }}>
                  {error}
                </p>
              ))}
              {errors.length > 10 && (
                <p className="text-xs" style={{ color: '#92400E' }}>
                  ... 还有 {errors.length - 10} 条
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-auto p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b sticky top-0" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--color-text-secondary)' }}>
                    日期
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--color-text-secondary)' }}>
                    分类
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--color-text-secondary)' }}>
                    描述
                  </th>
                  <th className="px-4 py-2 text-right text-xs font-medium uppercase" style={{ color: 'var(--color-text-secondary)' }}>
                    金额
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                {bills.slice(0, 50).map((bill, index) => (
                  <tr key={index} style={{ backgroundColor: 'var(--color-bg)' }}>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text)' }}>
                      {bill.date}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-1 rounded text-xs" style={{ backgroundColor: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}>
                        {bill.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text)' }}>
                      {bill.description}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium" 
                        style={{ color: bill.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {bill.type === 'income' ? '+' : '-'}¥{bill.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bills.length > 50 && (
              <p className="text-center py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                仅显示前 50 条，共 {bills.length} 条
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-3 p-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-lg font-medium border transition-colors hover:opacity-80"
            style={{ 
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-secondary)',
              backgroundColor: 'transparent',
            }}
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-lg font-medium transition-all hover:opacity-90"
            style={{ 
              backgroundColor: 'var(--color-primary)',
              color: 'white',
            }}
          >
            确认导入 ({stats.imported} 笔)
          </button>
        </div>
      </div>
    </div>
  )
}
