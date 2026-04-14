import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { billApi, BillStats } from '../utils/api'
import { Bill } from '../types/bill'
import { getCategoryInfo } from '../data/mockBills'

export function Dashboard() {
  const [stats, setStats] = useState<BillStats>({
    total_count: 0,
    total_income: 0,
    total_expense: 0,
    balance: 0
  })
  const [recentBills, setRecentBills] = useState<Bill[]>([])
  const [categoryStats, setCategoryStats] = useState<Array<{ name: string; value: number; color: string }>>([])
  const [trendData, setTrendData] = useState<Array<{ month: string; income: number; expense: number }>>([])
  const [, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [bills, billStats] = await Promise.all([
        billApi.getAll(),
        billApi.getStats()
      ])

      setStats(billStats)
      setRecentBills(bills.slice(0, 5))

      const categoryMap = new Map<string, number>()
      bills.forEach(bill => {
        if (bill.type === 'expense') {
          const current = categoryMap.get(bill.category) || 0
          categoryMap.set(bill.category, current + bill.amount)
        }
      })

      const categoryData = Array.from(categoryMap.entries())
        .map(([name, value]) => {
          const info = getCategoryInfo(name)
          return {
            name: info.name,
            value: Math.round(value * 100) / 100,
            color: info.color
          }
        })
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)

      setCategoryStats(categoryData)

      const monthlyData = new Map<string, { income: number; expense: number }>()
      bills.forEach(bill => {
        const month = bill.date.substring(0, 7)
        const existing = monthlyData.get(month) || { income: 0, expense: 0 }
        if (bill.type === 'income') {
          existing.income += bill.amount
        } else {
          existing.expense += bill.amount
        }
        monthlyData.set(month, existing)
      })

      const sortedMonths = Array.from(monthlyData.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-6)

      const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      const trend = sortedMonths.map(([month]) => ({
        month: monthNames[parseInt(month.split('-')[1]) - 1],
        income: Math.round((monthlyData.get(month)?.income || 0) * 100) / 100,
        expense: Math.round((monthlyData.get(month)?.expense || 0) * 100) / 100
      }))

      setTrendData(trend.length > 0 ? trend : [
        { month: '1月', income: 0, expense: 0 },
        { month: '2月', income: 0, expense: 0 },
        { month: '3月', income: 0, expense: 0 },
        { month: '4月', income: 0, expense: 0 },
        { month: '5月', income: 0, expense: 0 },
        { month: '6月', income: 0, expense: 0 },
      ])

    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-500">本月收入</span>
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <span className="text-green-600 text-lg">↑</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900">¥{stats.total_income.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-2">总收入</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-500">本月支出</span>
            <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
              <span className="text-red-600 text-lg">↓</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900">¥{stats.total_expense.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-2">总支出</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-500">本月结余</span>
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <span className="text-blue-600 text-lg">◈</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900">¥{stats.balance.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-2">余额</p>
        </div>
      </div>

      <div className="card p-6">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900">收支趋势</h3>
          <p className="text-sm text-gray-500">近6个月收支情况</p>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Line
                type="monotone"
                dataKey="income"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                name="收入"
              />
              <Line
                type="monotone"
                dataKey="expense"
                stroke="#EF4444"
                strokeWidth={2}
                dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}
                name="支出"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">消费分布</h3>
          {categoryStats.length > 0 ? (
            <div className="flex items-center gap-6">
              <div className="w-48 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {categoryStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-3">
                {categoryStats.slice(0, 4).map((cat, index) => (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{cat.name}</span>
                      <span className="text-gray-900 font-medium">¥{cat.value.toFixed(2)}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(cat.value / (categoryStats[0]?.value || 1)) * 100}%`,
                          backgroundColor: cat.color
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="text-sm">暂无消费数据</p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">近期账单</h3>
          {recentBills.length > 0 ? (
            <div className="space-y-3">
              {recentBills.map((bill) => {
                const category = getCategoryInfo(bill.category)
                return (
                  <div key={bill.id} className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${category.color}15` }}
                      >
                        <span style={{ color: category.color }}>{category.icon}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{bill.description}</p>
                        <p className="text-xs text-gray-500">{bill.date}</p>
                      </div>
                    </div>
                    <span
                      className="text-sm font-semibold"
                      style={{ color: bill.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)' }}
                    >
                      {bill.type === 'income' ? '+' : '-'}¥{bill.amount.toFixed(2)}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="text-sm">暂无账单记录</p>
            </div>
          )}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'bills' }))}
            className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-left"
          >
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mb-3">
              <span className="text-blue-600 text-xl">↑</span>
            </div>
            <p className="text-sm font-medium text-gray-900">导入账单</p>
          </button>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'bills' }))}
            className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-left"
          >
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center mb-3">
              <span className="text-green-600 text-xl">+</span>
            </div>
            <p className="text-sm font-medium text-gray-900">记一笔</p>
          </button>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'reports' }))}
            className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-left"
          >
            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center mb-3">
              <span className="text-purple-600 text-xl">◬</span>
            </div>
            <p className="text-sm font-medium text-gray-900">查看报表</p>
          </button>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'settings' }))}
            className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-left"
          >
            <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center mb-3">
              <span className="text-orange-600 text-xl">⚙</span>
            </div>
            <p className="text-sm font-medium text-gray-900">系统设置</p>
          </button>
        </div>
      </div>
    </div>
  )
}
