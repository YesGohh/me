import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend, LineChart, Line, CartesianGrid, AreaChart, Area } from 'recharts'
import { billApi, Bill } from '../utils/api'
import { getCategoryInfo } from '../data/mockBills'

interface AnomalyBill extends Bill {
  anomalyScore: number
  anomalyReason: string
}

interface TrendAnalysis {
  currentMonth: { income: number; expense: number; balance: number }
  lastMonth: { income: number; expense: number; balance: number }
  lastYearMonth: { income: number; expense: number; balance: number }
  monthOverMonth: { incomeChange: number; expenseChange: number; balanceChange: number }
  yearOverYear: { incomeChange: number; expenseChange: number; balanceChange: number }
}

interface ConsumptionPattern {
  category: string
  categoryName: string
  frequency: number
  avgAmount: number
  peakDays: string[]
  trend: 'increasing' | 'stable' | 'decreasing'
  confidence: number
}

interface Prediction {
  month: string
  predictedIncome: number
  predictedExpense: number
  confidence: number
  trend: 'up' | 'down' | 'stable'
}

interface HealthAssessment {
  score: number
  level: 'excellent' | 'good' | 'fair' | 'poor'
  dimensions: {
    name: string
    score: number
    maxScore: number
    status: 'good' | 'warning' | 'danger'
  }[]
  suggestions: string[]
}

interface PersonalizedAdvice {
  priority: number
  category: string
  title: string
  description: string
  potentialSavings: number
  actionSteps: string[]
}

export function AnalysisReports() {
  const [, setBills] = useState<Bill[]>([])
  const [expenseStats, setExpenseStats] = useState<Array<{ name: string; value: number; color: string; percentage: number }>>([])
  const [incomeStats, setIncomeStats] = useState<Array<{ name: string; value: number; color: string; percentage: number }>>([])
  const [monthlyData, setMonthlyData] = useState<Array<{ month: string; income: number; expense: number; balance: number }>>([])
  const [loading, setLoading] = useState(true)
  const [, setHealthScore] = useState(0)
  const [savingsRate, setSavingsRate] = useState(0)
  const [anomalies, setAnomalies] = useState<AnomalyBill[]>([])
  const [trendAnalysis, setTrendAnalysis] = useState<TrendAnalysis | null>(null)
  const [fundFlow, setFundFlow] = useState<{ sources: Array<{ name: string; value: number }>; destinations: Array<{ name: string; value: number }> }>({ sources: [], destinations: [] })
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year'>('month')
  const [patterns, setPatterns] = useState<ConsumptionPattern[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [healthAssessment, setHealthAssessment] = useState<HealthAssessment | null>(null)
  const [personalizedAdvices, setPersonalizedAdvices] = useState<PersonalizedAdvice[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'patterns' | 'prediction' | 'health'>('overview')

  useEffect(() => {
    loadAnalysisData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadAnalysisData = async () => {
    try {
      setLoading(true)
      const [allBills, expenseCats, incomeCats, monthly, stats] = await Promise.all([
        billApi.getAll(),
        billApi.getCategoryStats('expense'),
        billApi.getCategoryStats('income'),
        billApi.getMonthlyStats(),
        billApi.getStats()
      ])

      setBills(allBills)

      const expenseTotal = expenseCats.reduce((sum, cat) => sum + cat.total_amount, 0)
      const expenseData = expenseCats.map(cat => {
        const info = getCategoryInfo(cat.category)
        return {
          name: info.name,
          value: cat.total_amount,
          color: info.color,
          percentage: expenseTotal > 0 ? (cat.total_amount / expenseTotal) * 100 : 0
        }
      })
      setExpenseStats(expenseData)

      const incomeTotal = incomeCats.reduce((sum, cat) => sum + cat.total_amount, 0)
      const incomeData = incomeCats.map(cat => {
        const info = getCategoryInfo(cat.category)
        return {
          name: info.name,
          value: cat.total_amount,
          color: info.color,
          percentage: incomeTotal > 0 ? (cat.total_amount / incomeTotal) * 100 : 0
        }
      })
      setIncomeStats(incomeData)

      const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      const trendData = monthly.slice(0, 12).reverse().map(stat => ({
        month: monthNames[parseInt(stat.month.split('-')[1]) - 1],
        fullMonth: stat.month,
        income: stat.income,
        expense: stat.expense,
        balance: stat.income - stat.expense
      }))
      setMonthlyData(trendData.length > 0 ? trendData : [])

      if (stats.total_income > 0) {
        const rate = ((stats.total_income - stats.total_expense) / stats.total_income) * 100
        setSavingsRate(Math.max(0, Math.round(rate)))
        setHealthScore(Math.min(100, Math.round(rate + 20)))
      }

      detectAnomalies(allBills)
      analyzeTrend(allBills, monthly)
      analyzeFundFlow(allBills)
      identifyConsumptionPatterns(allBills)
      generatePredictions(monthly)
      assessFinancialHealth(allBills, monthly, stats)
      generatePersonalizedAdvice(allBills, expenseCats)

    } catch (error) {
      console.error('Failed to load analysis data:', error)
    } finally {
      setLoading(false)
    }
  }

  const detectAnomalies = (billData: Bill[]) => {
    const expenses = billData.filter(b => b.type === 'expense')
    if (expenses.length < 5) {
      setAnomalies([])
      return
    }

    const amounts = expenses.map(e => e.amount)
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length
    const stdDev = Math.sqrt(amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length)

    if (stdDev === 0) {
      setAnomalies([])
      return
    }

    const categoryStats = new Map<string, { mean: number; stdDev: number }>()
    const categoryExpenses = new Map<string, number[]>()

    expenses.forEach(e => {
      if (!categoryExpenses.has(e.category)) {
        categoryExpenses.set(e.category, [])
      }
      categoryExpenses.get(e.category)!.push(e.amount)
    })

    categoryExpenses.forEach((amounts, category) => {
      const catMean = amounts.reduce((a, b) => a + b, 0) / amounts.length
      const catStdDev = Math.sqrt(amounts.reduce((sum, val) => sum + Math.pow(val - catMean, 2), 0) / amounts.length)
      categoryStats.set(category, { mean: catMean, stdDev: catStdDev || 1 })
    })

    const zScoreThreshold = 2
    const anomalyBills: AnomalyBill[] = []

    expenses.forEach(expense => {
      const categoryStat = categoryStats.get(expense.category)
      if (!categoryStat) return

      const zScore = Math.abs((expense.amount - categoryStat.mean) / categoryStat.stdDev)
      const globalZScore = Math.abs((expense.amount - mean) / stdDev)

      if (zScore > zScoreThreshold || globalZScore > 2.5) {
        let reason = ''
        if (zScore > zScoreThreshold) {
          reason = `超出该类别平均消费${zScore.toFixed(1)}个标准差`
        } else if (expense.amount > mean + 2.5 * stdDev) {
          reason = '异常高额消费'
        } else if (expense.amount < mean - 2.5 * stdDev) {
          reason = '异常低额消费'
        }

        anomalyBills.push({
          ...expense,
          anomalyScore: Math.round(zScore * 30),
          anomalyReason: reason
        })
      }
    })

    setAnomalies(anomalyBills.sort((a, b) => b.anomalyScore - a.anomalyScore).slice(0, 10))
  }

  const analyzeTrend = (billData: Bill[], monthlyStats: Array<{ month: string; income: number; expense: number }>) => {
    const now = new Date()
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const lastMonth = `${now.getFullYear()}-${String(now.getMonth()).padStart(2, '0')}`
    const lastYearMonth = `${now.getFullYear() - 1}-${String(now.getMonth() + 1).padStart(2, '0')}`

    const getMonthData = (month: string) => {
      const stat = monthlyStats.find(s => s.month === month)
      return stat || { income: 0, expense: 0 }
    }

    const current = getMonthData(currentMonth)
    const last = getMonthData(lastMonth)
    const lastYear = getMonthData(lastYearMonth)

    const calcChange = (current: number, prev: number) => {
      if (prev === 0) return current > 0 ? 100 : 0
      return ((current - prev) / prev) * 100
    }

    setTrendAnalysis({
      currentMonth: { income: current.income, expense: current.expense, balance: current.income - current.expense },
      lastMonth: { income: last.income, expense: last.expense, balance: last.income - last.expense },
      lastYearMonth: { income: lastYear.income, expense: lastYear.expense, balance: lastYear.income - lastYear.expense },
      monthOverMonth: {
        incomeChange: calcChange(current.income, last.income),
        expenseChange: calcChange(current.expense, last.expense),
        balanceChange: calcChange(current.income - current.expense, last.income - last.expense)
      },
      yearOverYear: {
        incomeChange: calcChange(current.income, lastYear.income),
        expenseChange: calcChange(current.expense, lastYear.expense),
        balanceChange: calcChange(current.income - current.expense, lastYear.income - lastYear.expense)
      }
    })
  }

  const analyzeFundFlow = (billData: Bill[]) => {
    const incomeBills = billData.filter(b => b.type === 'income')
    const expenseBills = billData.filter(b => b.type === 'expense')

    const sourceMap = new Map<string, number>()
    incomeBills.forEach(b => {
      const source = b.source === 'alipay' ? '支付宝' : b.source === 'wechat' ? '微信' : b.source === 'bank' ? '银行转账' : '其他'
      sourceMap.set(source, (sourceMap.get(source) || 0) + b.amount)
    })

    const destMap = new Map<string, number>()
    expenseBills.forEach(b => {
      const cat = getCategoryInfo(b.category)
      destMap.set(cat.name, (destMap.get(cat.name) || 0) + b.amount)
    })

    const totalIncome = incomeBills.reduce((sum, b) => sum + b.amount, 0)
    const totalExpense = expenseBills.reduce((sum, b) => sum + b.amount, 0)

    setFundFlow({
      sources: Array.from(sourceMap.entries()).map(([name, value]) => ({
        name,
        value: totalIncome > 0 ? (value / totalIncome) * 100 : 0
      })).sort((a, b) => b.value - a.value),
      destinations: Array.from(destMap.entries()).map(([name, value]) => ({
        name,
        value: totalExpense > 0 ? (value / totalExpense) * 100 : 0
      })).sort((a, b) => b.value - a.value)
    })
  }

  const identifyConsumptionPatterns = (billData: Bill[]) => {
    const expenses = billData.filter(b => b.type === 'expense')
    if (expenses.length < 10) {
      setPatterns([])
      return
    }

    const categoryMap = new Map<string, Bill[]>()
    expenses.forEach(e => {
      if (!categoryMap.has(e.category)) {
        categoryMap.set(e.category, [])
      }
      categoryMap.get(e.category)!.push(e)
    })

    const patterns: ConsumptionPattern[] = []

    categoryMap.forEach((categoryBills, category) => {
      if (categoryBills.length < 3) return

      const amounts = categoryBills.map(b => b.amount)
      const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length

      const dayCount = new Map<number, number>()
      categoryBills.forEach(b => {
        const day = new Date(b.date).getDay()
        dayCount.set(day, (dayCount.get(day) || 0) + 1)
      })

      const peakDays = Array.from(dayCount.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([day]) => ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][day])

      const amountsAsc = [...amounts].sort((a, b) => a - b)
      const q1 = amountsAsc[Math.floor(amountsAsc.length * 0.25)]
      const q3 = amountsAsc[Math.floor(amountsAsc.length * 0.75)]
      const trend = amounts[amounts.length - 1] > q3 ? 'increasing' :
                    amounts[amounts.length - 1] < q1 ? 'decreasing' : 'stable'

      const info = getCategoryInfo(category)

      patterns.push({
        category,
        categoryName: info.name,
        frequency: categoryBills.length,
        avgAmount,
        peakDays,
        trend,
        confidence: Math.min(100, Math.round((categoryBills.length / expenses.length) * 100 * 2))
      })
    })

    setPatterns(patterns.sort((a, b) => b.frequency - a.frequency).slice(0, 6))
  }

  const generatePredictions = (monthlyStats: Array<{ month: string; income: number; expense: number }>) => {
    if (monthlyStats.length < 3) {
      setPredictions([])
      return
    }

    const recentMonths = monthlyStats.slice(0, 6).reverse()

    const avgIncome = recentMonths.reduce((sum, m) => sum + m.income, 0) / recentMonths.length
    const avgExpense = recentMonths.reduce((sum, m) => sum + m.expense, 0) / recentMonths.length

    const incomeTrend = recentMonths.length >= 2
      ? (recentMonths[recentMonths.length - 1].income - recentMonths[0].income) / recentMonths.length
      : 0
    const expenseTrend = recentMonths.length >= 2
      ? (recentMonths[recentMonths.length - 1].expense - recentMonths[0].expense) / recentMonths.length
      : 0

    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月']
    const predictions: Prediction[] = []

    for (let i = 1; i <= 3; i++) {
      const predictedIncome = Math.max(0, avgIncome + incomeTrend * i)
      const predictedExpense = Math.max(0, avgExpense + expenseTrend * i)

      const trend: 'up' | 'down' | 'stable' =
        predictedIncome > avgIncome * 1.05 ? 'up' :
        predictedIncome < avgIncome * 0.95 ? 'down' : 'stable'

      predictions.push({
        month: monthNames[i],
        predictedIncome: Math.round(predictedIncome * 100) / 100,
        predictedExpense: Math.round(predictedExpense * 100) / 100,
        confidence: Math.max(50, 95 - i * 15),
        trend
      })
    }

    setPredictions(predictions)
  }

  const assessFinancialHealth = (
    billData: Bill[],
    monthlyStats: Array<{ month: string; income: number; expense: number }>,
    stats: { total_income: number; total_expense: number }
  ) => {
    const dimensions = []

    const savingsRate = stats.total_income > 0
      ? ((stats.total_income - stats.total_expense) / stats.total_income) * 100
      : 0
    dimensions.push({
      name: '储蓄能力',
      score: Math.min(25, Math.round(savingsRate * 0.5)),
      maxScore: 25,
      status: savingsRate >= 20 ? 'good' : savingsRate >= 10 ? 'warning' : 'danger'
    })

    const stability = monthlyStats.length >= 3
      ? 1 - (Math.max(...monthlyStats.map(m => Math.abs(m.income - m.expense))) /
          Math.max(...monthlyStats.map(m => m.income + m.expense)))
      : 0.5
    dimensions.push({
      name: '收支稳定性',
      score: Math.round(stability * 25),
      maxScore: 25,
      status: stability >= 0.7 ? 'good' : stability >= 0.4 ? 'warning' : 'danger'
    })

    const expenseRatio = stats.total_income > 0
      ? stats.total_expense / stats.total_income
      : 1
    dimensions.push({
      name: '支出控制',
      score: Math.max(0, Math.round((1 - expenseRatio) * 25)),
      maxScore: 25,
      status: expenseRatio <= 0.7 ? 'good' : expenseRatio <= 0.9 ? 'warning' : 'danger'
    })

    const expenseVariance = monthlyStats.length >= 2
      ? (() => {
          const expenses = monthlyStats.map(m => m.expense)
          const mean = expenses.reduce((a, b) => a + b, 0) / expenses.length
          const variance = expenses.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / expenses.length
          return Math.sqrt(variance) / mean
        })()
      : 0.5
    dimensions.push({
      name: '消费规律性',
      score: Math.max(0, Math.round((1 - expenseVariance) * 25)),
      maxScore: 25,
      status: expenseVariance <= 0.3 ? 'good' : expenseVariance <= 0.6 ? 'warning' : 'danger'
    })

    const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0)
    const level: 'excellent' | 'good' | 'fair' | 'poor' =
      totalScore >= 85 ? 'excellent' :
      totalScore >= 65 ? 'good' :
      totalScore >= 40 ? 'fair' : 'poor'

    const suggestions = []
    if (dimensions.find(d => d.name === '储蓄能力' && d.status !== 'good')) {
      suggestions.push('建议制定月度储蓄计划，将收入的20%用于储蓄')
    }
    if (dimensions.find(d => d.name === '支出控制' && d.status !== 'good')) {
      suggestions.push('控制不必要支出，尝试使用记账应用追踪消费')
    }
    if (dimensions.find(d => d.name === '消费规律性' && d.status !== 'good')) {
      suggestions.push('建立稳定的消费习惯，避免冲动消费')
    }
    if (billData.length < 20) {
      suggestions.push('建议坚持记录账单，更多数据有助于获得更准确的分析')
    }

    setHealthAssessment({ score: totalScore, level, dimensions, suggestions })
  }

  const generatePersonalizedAdvice = (
    billData: Bill[],
    expenseCats: Array<{ category: string; total_amount: number; percentage: number }>
  ) => {
    const advices: PersonalizedAdvice[] = []

    const topExpenses = expenseCats
      .sort((a, b) => b.total_amount - a.total_amount)
      .slice(0, 3)

    topExpenses.forEach((expense, idx) => {
      const info = getCategoryInfo(expense.category)
      let potentialSavings = 0
      let actionSteps: string[] = []

      switch (expense.category) {
        case '餐饮':
          potentialSavings = expense.total_amount * 0.15
          actionSteps = [
            '尝试自己做饭，每周减少2次外卖',
            '购买食材时选择性价比更高的超市',
            '使用优惠券和团购APP'
          ]
          break
        case '交通':
          potentialSavings = expense.total_amount * 0.2
          actionSteps = [
            '短距离出行选择步行或骑行',
            '使用公共交通代替打车',
            '申请交通卡享受折扣'
          ]
          break
        case '购物':
          potentialSavings = expense.total_amount * 0.25
          actionSteps = [
            '购物前列好清单，避免冲动消费',
            '比较价格后再购买',
            '利用节假日促销活动集中采购'
          ]
          break
        case '娱乐':
          potentialSavings = expense.total_amount * 0.3
          actionSteps = [
            '选择免费或低成本的娱乐方式',
            '利用视频平台会员分享',
            '控制娱乐消费频率'
          ]
          break
        default:
          potentialSavings = expense.total_amount * 0.1
          actionSteps = [
            '审视该类支出的必要性',
            '寻找更经济的替代方案'
          ]
      }

      advices.push({
        priority: idx + 1,
        category: expense.category,
        title: `优化${info.name}支出`,
        description: `${info.name}是您的主要支出之一，优化后可节省约¥${potentialSavings.toFixed(0)}/月`,
        potentialSavings,
        actionSteps
      })
    })

    if (advices.length < 3) {
      advices.push({
        priority: 4,
        category: 'general',
        title: '建立紧急储备金',
        description: '建议储备3-6个月的生活费用作为紧急备用金',
        potentialSavings: 0,
        actionSteps: [
          '开设独立的储蓄账户',
          '每月固定存入收入的10%',
          '仅在紧急情况下使用'
        ]
      })
    }

    setPersonalizedAdvices(advices)
  }

  const getHealthAdvice = () => {
    const advices = []

    if (savingsRate < 10) {
      advices.push({ type: 'danger', icon: '⚠️', title: '储蓄率过低', desc: '建议将储蓄率提高到收入的20%以上' })
    } else if (savingsRate >= 10 && savingsRate < 30) {
      advices.push({ type: 'warning', icon: '📈', title: '储蓄率一般', desc: '可以考虑增加储蓄，逐步提升到30%' })
    } else {
      advices.push({ type: 'success', icon: '✅', title: '储蓄率良好', desc: '继续保持，建议定期检查预算' })
    }

    if (anomalies.length > 0) {
      advices.push({ type: 'warning', icon: '🔍', title: '检测到异常消费', desc: `有${anomalies.length}笔可能异常的账单，建议核实` })
    }

    const topExpense = expenseStats[0]
    if (topExpense && topExpense.percentage > 40) {
      advices.push({ type: 'info', icon: '💡', title: '支出集中', desc: `${topExpense.name}占比过高(${topExpense.percentage.toFixed(1)}%),可适当控制` })
    }

    if (advices.length < 3) {
      advices.push({ type: 'info', icon: '📊', title: '定期分析', desc: '建议每月进行一次财务分析，了解收支趋势' })
    }

    return advices
  }

  const formatChange = (change: number) => {
    const sign = change >= 0 ? '+' : ''
    return `${sign}${change.toFixed(1)}%`
  }

  const getChangeColor = (change: number, isIncome: boolean) => {
    if (change === 0) return 'text-gray-500'
    if (isIncome) {
      return change > 0 ? 'text-green-600' : 'text-red-600'
    } else {
      return change < 0 ? 'text-green-600' : 'text-red-600'
    }
  }

  const getTrendIcon = (trend: 'increasing' | 'stable' | 'decreasing') => {
    switch (trend) {
      case 'increasing': return { icon: '📈', color: 'text-red-500' }
      case 'decreasing': return { icon: '📉', color: 'text-green-500' }
      default: return { icon: '➡️', color: 'text-gray-500' }
    }
  }

  const getStatusColor = (status: 'good' | 'warning' | 'danger') => {
    switch (status) {
      case 'good': return { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' }
      case 'warning': return { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-300' }
      default: return { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' }
    }
  }

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="card p-12 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>AI分析中...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">智能财务分析</h2>
              <p className="text-sm text-gray-500">AI驱动的消费洞察与预测</p>
            </div>
            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
              {([
                { key: 'overview', label: '总览' },
                { key: 'patterns', label: '消费模式' },
                { key: 'prediction', label: '智能预测' },
                { key: 'health', label: '健康评估' }
              ] as const).map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === tab.key
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6">
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">消费类别分布</h3>
                    <p className="text-sm text-gray-500">支出分类统计</p>
                  </div>
                  {expenseStats.length > 0 ? (
                    <div className="space-y-4">
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={expenseStats}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {expenseStats.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                              formatter={(value: number) => [`¥${value.toFixed(2)}`, '金额']}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {expenseStats.map((stat, idx) => (
                          <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }}></div>
                              <span className="text-sm font-medium text-gray-700">{stat.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold text-gray-900">¥{stat.value.toFixed(2)}</span>
                              <span className="text-xs text-gray-500 w-12 text-right">{stat.percentage.toFixed(1)}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <p>暂无消费数据</p>
                    </div>
                  )}
                </div>

                <div className="card p-6">
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">收入来源分布</h3>
                    <p className="text-sm text-gray-500">收入分类统计</p>
                  </div>
                  {incomeStats.length > 0 ? (
                    <div className="space-y-4">
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={incomeStats}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {incomeStats.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                              formatter={(value: number) => [`¥${value.toFixed(2)}`, '金额']}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {incomeStats.map((stat, idx) => (
                          <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }}></div>
                              <span className="text-sm font-medium text-gray-700">{stat.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold text-gray-900">¥{stat.value.toFixed(2)}</span>
                              <span className="text-xs text-gray-500 w-12 text-right">{stat.percentage.toFixed(1)}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <p>暂无收入数据</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="card p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">收支趋势分析</h3>
                    <p className="text-sm text-gray-500">同比/环比分析</p>
                  </div>
                  <div className="flex gap-2">
                    {(['month', 'quarter', 'year'] as const).map(period => (
                      <button
                        key={period}
                        onClick={() => setSelectedPeriod(period)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          selectedPeriod === period
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {period === 'month' ? '月' : period === 'quarter' ? '季度' : '年'}
                      </button>
                    ))}
                  </div>
                </div>

                {trendAnalysis ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-xs text-blue-600 font-medium mb-2">本月收入</p>
                      <p className="text-2xl font-bold text-blue-900">¥{trendAnalysis.currentMonth.income.toFixed(2)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-gray-500">环比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.monthOverMonth.incomeChange, true)}`}>
                          {formatChange(trendAnalysis.monthOverMonth.incomeChange)}
                        </span>
                        <span className="text-xs text-gray-500">同比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.yearOverYear.incomeChange, true)}`}>
                          {formatChange(trendAnalysis.yearOverYear.incomeChange)}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 bg-red-50 rounded-lg">
                      <p className="text-xs text-red-600 font-medium mb-2">本月支出</p>
                      <p className="text-2xl font-bold text-red-900">¥{trendAnalysis.currentMonth.expense.toFixed(2)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-gray-500">环比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.monthOverMonth.expenseChange, false)}`}>
                          {formatChange(trendAnalysis.monthOverMonth.expenseChange)}
                        </span>
                        <span className="text-xs text-gray-500">同比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.yearOverYear.expenseChange, false)}`}>
                          {formatChange(trendAnalysis.yearOverYear.expenseChange)}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-xs text-green-600 font-medium mb-2">本月结余</p>
                      <p className="text-2xl font-bold text-green-900">¥{trendAnalysis.currentMonth.balance.toFixed(2)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-gray-500">环比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.monthOverMonth.balanceChange, true)}`}>
                          {formatChange(trendAnalysis.monthOverMonth.balanceChange)}
                        </span>
                        <span className="text-xs text-gray-500">同比</span>
                        <span className={`text-xs font-medium ${getChangeColor(trendAnalysis.yearOverYear.balanceChange, true)}`}>
                          {formatChange(trendAnalysis.yearOverYear.balanceChange)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-500 mb-6">
                    <p>暂无趋势数据</p>
                  </div>
                )}

                {monthlyData.length > 0 && (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                          formatter={(value: number) => [`¥${value.toFixed(2)}`]}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981', r: 4 }} name="收入" />
                        <Line type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={2} dot={{ fill: '#EF4444', r: 4 }} name="支出" />
                        <Line type="monotone" dataKey="balance" stroke="#2563EB" strokeWidth={2} dot={{ fill: '#2563EB', r: 4 }} name="结余" strokeDasharray="5 5" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">资金流向分析</h3>
                  <p className="text-sm text-gray-500">收入来源与支出去向</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-medium text-green-700 mb-4 flex items-center gap-2">
                      <span>📥</span> 收入来源
                    </h4>
                    {fundFlow.sources.length > 0 ? (
                      <div className="space-y-3">
                        {fundFlow.sources.map((source, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="text-sm text-gray-700 w-20">{source.name}</span>
                            <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-green-500 rounded-full transition-all duration-500"
                                style={{ width: `${source.value}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-14 text-right">{source.value.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-8">暂无收入数据</p>
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-red-700 mb-4 flex items-center gap-2">
                      <span>📤</span> 支出去向
                    </h4>
                    {fundFlow.destinations.length > 0 ? (
                      <div className="space-y-3">
                        {fundFlow.destinations.map((dest, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="text-sm text-gray-700 w-20">{dest.name}</span>
                            <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-red-500 rounded-full transition-all duration-500"
                                style={{ width: `${dest.value}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-14 text-right">{dest.value.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-8">暂无支出数据</p>
                    )}
                  </div>
                </div>
              </div>

              {anomalies.length > 0 && (
                <div className="card p-6 border-l-4 border-amber-400">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <span className="text-amber-500">⚠️</span> 异常消费检测
                    </h3>
                    <p className="text-sm text-gray-500">基于Z-score算法检测异常账单</p>
                  </div>
                  <div className="space-y-3">
                    {anomalies.slice(0, 5).map((bill, idx) => {
                      const category = getCategoryInfo(bill.category)
                      return (
                        <div key={idx} className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${category.color}20` }}>
                              <span style={{ color: category.color }}>{category.icon}</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{bill.description}</p>
                              <p className="text-xs text-gray-500">{bill.date} · {category.name}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-red-600">-¥{bill.amount.toFixed(2)}</p>
                            <p className="text-xs text-amber-600">{bill.anomalyReason}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">智能建议</h3>
                  <p className="text-sm text-gray-500">基于您的消费习惯</p>
                </div>
                <div className="space-y-3">
                  {getHealthAdvice().map((advice, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 p-4 rounded-lg ${
                        advice.type === 'success' ? 'bg-green-50' :
                        advice.type === 'warning' ? 'bg-amber-50' :
                        advice.type === 'danger' ? 'bg-red-50' :
                        'bg-blue-50'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        advice.type === 'success' ? 'bg-green-100' :
                        advice.type === 'warning' ? 'bg-amber-100' :
                        advice.type === 'danger' ? 'bg-red-100' :
                        'bg-blue-100'
                      }`}>
                        <span className="text-sm">{advice.icon}</span>
                      </div>
                      <div>
                        <p className={`text-sm font-medium ${
                          advice.type === 'success' ? 'text-green-900' :
                          advice.type === 'warning' ? 'text-amber-900' :
                          advice.type === 'danger' ? 'text-red-900' :
                          'text-blue-900'
                        }`}>{advice.title}</p>
                        <p className={`text-xs mt-0.5 ${
                          advice.type === 'success' ? 'text-green-700' :
                          advice.type === 'warning' ? 'text-amber-700' :
                          advice.type === 'danger' ? 'text-red-700' :
                          'text-blue-700'
                        }`}>{advice.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'patterns' && (
            <div className="space-y-6">
              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">🔄 消费行为模式识别</h3>
                  <p className="text-sm text-gray-500">AI分析您的消费习惯和周期性</p>
                </div>

                {patterns.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {patterns.map((pattern, idx) => {
                      const info = getCategoryInfo(pattern.category)
                      const trendInfo = getTrendIcon(pattern.trend)
                      return (
                        <div key={idx} className="p-4 border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${info.color}20` }}>
                                <span style={{ color: info.color }}>{info.icon}</span>
                              </div>
                              <span className="font-medium text-gray-900">{pattern.categoryName}</span>
                            </div>
                            <span className={`text-lg ${trendInfo.color}`}>{trendInfo.icon}</span>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-500">消费频次</span>
                              <span className="font-medium">{pattern.frequency}次</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">平均金额</span>
                              <span className="font-medium">¥{pattern.avgAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">高峰时段</span>
                              <span className="font-medium text-gray-700">{pattern.peakDays.join('、')}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">趋势</span>
                              <span className={`font-medium capitalize ${pattern.trend === 'increasing' ? 'text-red-600' : pattern.trend === 'decreasing' ? 'text-green-600' : 'text-gray-600'}`}>
                                {pattern.trend === 'increasing' ? '上升' : pattern.trend === 'decreasing' ? '下降' : '稳定'}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">置信度</span>
                              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 rounded-full"
                                  style={{ width: `${pattern.confidence}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-medium text-blue-600">{pattern.confidence}%</span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-4xl mb-4">📊</p>
                    <p className="text-sm">数据不足，需要更多账单记录才能分析消费模式</p>
                    <p className="text-xs text-gray-400 mt-2">建议至少记录20笔以上的消费</p>
                  </div>
                )}
              </div>

              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">📋 个性化优化建议</h3>
                  <p className="text-sm text-gray-500">基于您的消费模式定制的省钱方案</p>
                </div>

                {personalizedAdvices.length > 0 ? (
                  <div className="space-y-4">
                    {personalizedAdvices.map((advice, idx) => (
                      <div key={idx} className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <span className="inline-block px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded mb-2">
                              优先级 {advice.priority}
                            </span>
                            <h4 className="font-semibold text-gray-900">{advice.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{advice.description}</p>
                          </div>
                          {advice.potentialSavings > 0 && (
                            <div className="text-right">
                              <p className="text-2xl font-bold text-green-600">¥{advice.potentialSavings.toFixed(0)}</p>
                              <p className="text-xs text-gray-500">月均节省</p>
                            </div>
                          )}
                        </div>
                        <div className="bg-white/60 rounded-lg p-3">
                          <p className="text-xs font-medium text-gray-700 mb-2">执行步骤：</p>
                          <ul className="space-y-1">
                            {advice.actionSteps.map((step, stepIdx) => (
                              <li key={stepIdx} className="flex items-start gap-2 text-sm text-gray-600">
                                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 text-xs font-medium">
                                  {stepIdx + 1}
                                </span>
                                {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-4xl mb-4">💡</p>
                    <p className="text-sm">开始记录账单，获取个性化建议</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'prediction' && (
            <div className="space-y-6">
              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">🔮 消费预测模型</h3>
                  <p className="text-sm text-gray-500">基于历史数据预测未来3个月的收支趋势</p>
                </div>

                {predictions.length > 0 ? (
                  <>
                    <div className="h-80 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          ...monthlyData.slice(-3),
                          ...predictions.map(p => ({
                            month: p.month,
                            income: p.predictedIncome,
                            expense: p.predictedExpense,
                            isPrediction: true
                          }))
                        ]}>
                          <defs>
                            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                            formatter={(value: number) => [`¥${value.toFixed(2)}`]}
                          />
                          <Legend />
                          <Area type="monotone" dataKey="income" stroke="#10B981" fillOpacity={1} fill="url(#colorIncome)" name="收入" />
                          <Area type="monotone" dataKey="expense" stroke="#EF4444" fillOpacity={1} fill="url(#colorExpense)" name="支出" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {predictions.map((pred, idx) => (
                        <div key={idx} className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl border border-purple-100">
                          <div className="flex items-center justify-between mb-3">
                            <span className="font-semibold text-gray-900">{pred.month}</span>
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              pred.trend === 'up' ? 'bg-green-100 text-green-700' :
                              pred.trend === 'down' ? 'bg-red-100 text-red-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {pred.trend === 'up' ? '📈' : pred.trend === 'down' ? '📉' : '➡️'}
                              {pred.trend === 'up' ? '增长' : pred.trend === 'down' ? '下降' : '持平'}
                            </span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">预测收入</span>
                              <span className="font-medium text-green-600">¥{pred.predictedIncome.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">预测支出</span>
                              <span className="font-medium text-red-600">¥{pred.predictedExpense.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">预测结余</span>
                              <span className={`font-medium ${pred.predictedIncome - pred.predictedExpense >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                ¥{(pred.predictedIncome - pred.predictedExpense).toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-purple-100">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">预测置信度</span>
                              <div className="flex-1 h-2 bg-white rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-purple-500 rounded-full"
                                  style={{ width: `${pred.confidence}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-medium text-purple-600">{pred.confidence}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">⚠️</span>
                        <div>
                          <p className="font-medium text-amber-900">预测说明</p>
                          <p className="text-sm text-amber-700 mt-1">
                            此预测基于您{monthlyData.length}个月的历史数据。预测结果仅供参考，实际收支可能受到多种因素影响。
                            建议结合预算规划来更好地管理财务。
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-4xl mb-4">📈</p>
                    <p className="text-sm">需要至少3个月的历史数据才能进行预测</p>
                    <p className="text-xs text-gray-400 mt-2">继续记录账单，AI将为您生成更准确的预测</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'health' && healthAssessment && (
            <div className="space-y-6">
              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">🏥 财务健康度评估</h3>
                  <p className="text-sm text-gray-500">多维度评估您的财务健康状况</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                  <div className="lg:col-span-1 text-center">
                    <div className="relative inline-block">
                      <svg className="w-40 h-40 transform -rotate-90">
                        <circle
                          cx="80"
                          cy="80"
                          r="70"
                          stroke="#E5E7EB"
                          strokeWidth="12"
                          fill="none"
                        />
                        <circle
                          cx="80"
                          cy="80"
                          r="70"
                          stroke={healthAssessment.score >= 70 ? '#10B981' : healthAssessment.score >= 40 ? '#F59E0B' : '#EF4444'}
                          strokeWidth="12"
                          fill="none"
                          strokeLinecap="round"
                          strokeDasharray={`${healthAssessment.score * 4.4} 440`}
                          className="transition-all duration-1000"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-4xl font-bold text-gray-900">{healthAssessment.score}</span>
                        <span className="text-sm text-gray-500">总分100</span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <span className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                        healthAssessment.level === 'excellent' ? 'bg-green-100 text-green-700' :
                        healthAssessment.level === 'good' ? 'bg-blue-100 text-blue-700' :
                        healthAssessment.level === 'fair' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {healthAssessment.level === 'excellent' ? '🌟 优秀' :
                         healthAssessment.level === 'good' ? '👍 良好' :
                         healthAssessment.level === 'fair' ? '⚠️ 一般' : '💪 需改善'}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-2 space-y-4">
                    {healthAssessment.dimensions.map((dim, idx) => {
                      const colors = getStatusColor(dim.status)
                      return (
                        <div key={idx} className={`p-4 rounded-lg border ${colors.border} ${colors.bg}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{dim.name}</span>
                            <span className={`text-sm font-semibold ${colors.text}`}>
                              {dim.score}/{dim.maxScore}
                            </span>
                          </div>
                          <div className="h-3 bg-white/50 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-1000 ${
                                dim.status === 'good' ? 'bg-green-500' :
                                dim.status === 'warning' ? 'bg-amber-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${(dim.score / dim.maxScore) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {healthAssessment.suggestions.length > 0 && (
                  <div className="border-t border-gray-200 pt-6">
                    <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <span>💡</span> 改善建议
                    </h4>
                    <ul className="space-y-2">
                      {healthAssessment.suggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm text-gray-600">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 text-xs font-medium">
                            {idx + 1}
                          </span>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
