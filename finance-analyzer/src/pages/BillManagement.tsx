import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { Bill, BillFormData, BillFilters } from '../types/bill'
import { getCategoryInfo, getSourceInfo } from '../data/mockBills'
import { BillFormModal } from '../components/BillFormModal'
import { FileUploader } from '../components/FileUploader'
import { parseAlipayFile, ParseResult } from '../utils/parsers/alipayParser'
import { parseWechatFile } from '../utils/parsers/wechatParser'
import { ImportPreview } from '../components/ImportPreview'
import { BillDetailModal } from '../components/BillDetailModal'
import { billApi, CreateBill } from '../utils/api'

type SortField = 'date' | 'amount' | null
type SortOrder = 'asc' | 'desc'
type ColumnFilter = {
  date: string[]
  category: string[]
  description: string[]
  source: string[]
  amount: string[]
  type: string[]
}

export function BillManagement() {
  const [bills, setBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<BillFilters>({
    search: '',
    type: 'all',
    category: '',
    source: 'all',
    dateRange: { start: '', end: '' },
    amountRange: { min: 0, max: 0 },
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBill, setEditingBill] = useState<Bill | null>(null)
  const [importResult, setImportResult] = useState<ParseResult | null>(null)
  const [pendingBills, setPendingBills] = useState<Bill[]>([])
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null)
  const [sortField, setSortField] = useState<SortField>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [activeFilterColumn, setActiveFilterColumn] = useState<string | null>(null)
  const [columnFilters, setColumnFilters] = useState<ColumnFilter>({
    date: [],
    category: [],
    description: [],
    source: [],
    amount: [],
    type: []
  })
  const filterDropdownRef = useRef<HTMLDivElement>(null)
  const tableHeaderRef = useRef<HTMLTableSectionElement>(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 })
  const itemsPerPage = 10
  const resizeObserverRef = useRef<ResizeObserver | null>(null)

  useEffect(() => {
    loadBills()
  }, [])

  const loadBills = async () => {
    try {
      setLoading(true)
      const data = await billApi.getAll()
      setBills(data)
    } catch (error) {
      console.error('Failed to load bills:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target as Node)) {
        setActiveFilterColumn(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const calculateDropdownPosition = useCallback(() => {
    if (!activeFilterColumn || !tableHeaderRef.current) return
    
    const columnIndex = ['date', 'category', 'description', 'source', 'amount'].indexOf(activeFilterColumn)
    const thElements = tableHeaderRef.current.querySelectorAll('th')
    const thElement = thElements[columnIndex]
    
    if (thElement) {
      const rect = thElement.getBoundingClientRect()
      setDropdownPosition({
        top: rect.bottom + 8,
        left: rect.left
      })
    }
  }, [activeFilterColumn])

  useEffect(() => {
    const tableElement = document.querySelector('thead')
    if (tableElement) {
      tableHeaderRef.current = tableElement as HTMLTableSectionElement
    }
  }, [])

  useEffect(() => {
    if (activeFilterColumn) {
      calculateDropdownPosition()
      
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect()
      }
      
      resizeObserverRef.current = new ResizeObserver(() => {
        requestAnimationFrame(calculateDropdownPosition)
      })
      
      const tableElement = document.querySelector('thead tr')
      if (tableElement) {
        resizeObserverRef.current.observe(tableElement)
      }
      
      const handleScroll = () => {
        requestAnimationFrame(calculateDropdownPosition)
      }
      
      window.addEventListener('scroll', handleScroll, true)
      window.addEventListener('resize', handleScroll)
      
      return () => {
        window.removeEventListener('scroll', handleScroll, true)
        window.removeEventListener('resize', handleScroll)
        if (resizeObserverRef.current) {
          resizeObserverRef.current.disconnect()
        }
      }
    }
  }, [activeFilterColumn, calculateDropdownPosition])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeFilterColumn) {
        setActiveFilterColumn(null)
      }
    }
    
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [activeFilterColumn])

  const getUniqueValues = (field: keyof ColumnFilter): string[] => {
    const values = bills.map(bill => {
      if (field === 'amount') {
        return bill.type === 'income' ? `+${bill.amount.toFixed(2)}` : `-${bill.amount.toFixed(2)}`
      }
      if (field === 'category') {
        return getCategoryInfo(bill.category).name
      }
      if (field === 'source') {
        return getSourceInfo(bill.source).name
      }
      if (field === 'description') {
        return bill.description
      }
      if (field === 'type') {
        return bill.type === 'income' ? '收入' : '支出'
      }
      return String(bill[field])
    })
    return Array.from(new Set(values)).sort()
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
    setCurrentPage(1)
  }

  const handleColumnFilter = (column: keyof ColumnFilter, value: string) => {
    setColumnFilters(prev => {
      const currentValues = prev[column]
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value]
      return { ...prev, [column]: newValues }
    })
    setCurrentPage(1)
  }

  const clearColumnFilter = (column: keyof ColumnFilter) => {
    setColumnFilters(prev => ({ ...prev, [column]: [] }))
    setCurrentPage(1)
  }

  const filteredBills = useMemo(() => {
    let result = bills.filter(bill => {
      if (filters.search && !bill.description.toLowerCase().includes(filters.search.toLowerCase()) && 
          !bill.category.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }
      if (filters.type !== 'all' && bill.type !== filters.type) {
        return false
      }
      if (filters.category && bill.category !== filters.category) {
        return false
      }
      if (filters.source !== 'all' && bill.source !== filters.source) {
        return false
      }
      if (filters.dateRange.start && bill.date < filters.dateRange.start) {
        return false
      }
      if (filters.dateRange.end && bill.date > filters.dateRange.end) {
        return false
      }
      if (filters.amountRange.min && bill.amount < filters.amountRange.min) {
        return false
      }
      if (filters.amountRange.max && bill.amount > filters.amountRange.max) {
        return false
      }
      
      if (columnFilters.category.length > 0) {
        const categoryName = getCategoryInfo(bill.category).name
        if (!columnFilters.category.includes(categoryName)) {
          return false
        }
      }
      
      if (columnFilters.source.length > 0) {
        const sourceName = getSourceInfo(bill.source).name
        if (!columnFilters.source.includes(sourceName)) {
          return false
        }
      }
      
      if (columnFilters.description.length > 0) {
        if (!columnFilters.description.includes(bill.description)) {
          return false
        }
      }
      
      if (columnFilters.date.length > 0) {
        if (!columnFilters.date.includes(bill.date)) {
          return false
        }
      }
      
      if (columnFilters.amount.length > 0) {
        const amountStr = bill.type === 'income' ? `+${bill.amount.toFixed(2)}` : `-${bill.amount.toFixed(2)}`
        if (!columnFilters.amount.includes(amountStr)) {
          return false
        }
      }
      
      if (columnFilters.type.length > 0) {
        const typeStr = bill.type === 'income' ? '收入' : '支出'
        if (!columnFilters.type.includes(typeStr)) {
          return false
        }
      }
      
      return true
    })
    
    if (sortField) {
      result = [...result].sort((a, b) => {
        let aVal: number | string
        let bVal: number | string
        
        if (sortField === 'date') {
          aVal = a.date
          bVal = b.date
        } else if (sortField === 'amount') {
          aVal = a.amount
          bVal = b.amount
        } else {
          return 0
        }
        
        if (sortOrder === 'asc') {
          return aVal > bVal ? 1 : -1
        } else {
          return aVal < bVal ? 1 : -1
        }
      })
    }
    
    return result
  }, [bills, filters, sortField, sortOrder, columnFilters])

  const paginatedBills = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredBills.slice(start, start + itemsPerPage)
  }, [filteredBills, currentPage])

  const totalPages = Math.ceil(filteredBills.length / itemsPerPage)

  const stats = useMemo(() => {
    const total = filteredBills.length
    const income = filteredBills.filter(b => b.type === 'income').length
    const expense = filteredBills.filter(b => b.type === 'expense').length
    return { total, income, expense }
  }, [filteredBills])

  const handleAddBill = async (data: BillFormData) => {
    try {
      const newBill: CreateBill = {
        date: data.date,
        amount: parseFloat(data.amount),
        category: data.category,
        type: data.type,
        source: data.source,
        description: data.description
      }
      const created = await billApi.create(newBill)
      setBills(prev => [created, ...prev])
      setIsModalOpen(false)
    } catch (error) {
      console.error('Failed to add bill:', error)
      alert('添加账单失败')
    }
  }

  const handleEditBill = async (data: BillFormData) => {
    if (editingBill) {
      try {
        const updateData = {
          id: typeof editingBill.id === 'string' ? parseInt(editingBill.id) : editingBill.id,
          date: data.date,
          amount: parseFloat(data.amount),
          category: data.category,
          type: data.type,
          source: data.source,
          description: data.description
        }
        const updated = await billApi.update(updateData)
        if (updated) {
          setBills(prev => prev.map(b => b.id === editingBill.id ? updated : b))
        }
        setEditingBill(null)
        setIsModalOpen(false)
      } catch (error) {
        console.error('Failed to update bill:', error)
        alert('更新账单失败')
      }
    }
  }

  const handleAlipayUpload = async (file: File) => {
    try {
      console.log('开始解析文件:', file.name)
      const result = await parseAlipayFile(file)
      console.log('解析结果:', result)
      
      if (result.success && result.bills.length > 0) {
        setImportResult(result)
        setPendingBills(result.bills)
        alert(`成功解析 ${result.bills.length} 条账单！`)
      } else {
        const errorMsg = result.errors.join('\n') + '\n\n调试信息:\n' + (result.debug || []).join('\n')
        console.error('解析失败:', errorMsg)
        alert(errorMsg)
      }
    } catch (error) {
      console.error('导入错误:', error)
      alert(`导入出错：${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  const handleConfirmImport = async () => {
    if (pendingBills.length > 0) {
      try {
        const billsToImport: CreateBill[] = pendingBills.map(b => ({
          date: b.date,
          amount: b.amount,
          category: b.category,
          type: b.type,
          source: b.source,
          description: b.description
        }))
        
        await billApi.import(billsToImport)
        await loadBills()
        setPendingBills([])
        setImportResult(null)
      } catch (error) {
        console.error('Failed to import bills:', error)
        alert('导入账单失败')
      }
    }
  }

  const handleCancelImport = () => {
    setPendingBills([])
    setImportResult(null)
  }

  const handleWechatUpload = async (file: File) => {
    try {
      console.log('开始解析微信文件:', file.name)
      const result = await parseWechatFile(file)
      console.log('微信解析结果:', result)
      
      if (result.success && result.bills.length > 0) {
        setImportResult(result)
        setPendingBills(result.bills)
        alert(`成功解析 ${result.bills.length} 条微信账单！`)
      } else {
        const errorMsg = result.errors.join('\n') + '\n\n调试信息:\n' + (result.debug || []).join('\n')
        console.error('解析失败:', errorMsg)
        alert(errorMsg)
      }
    } catch (error) {
      console.error('导入错误:', error)
      alert(`导入出错：${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(37, 99, 235, 0.1)' }}>
              <span className="text-2xl" style={{ color: 'var(--color-primary)' }}>☰</span>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>账单总数</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
              <span className="text-2xl" style={{ color: 'var(--color-success)' }}>↑</span>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>收入笔数</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-success)' }}>{stats.income}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
              <span className="text-2xl" style={{ color: 'var(--color-danger)' }}>↓</span>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>支出笔数</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--color-danger)' }}>{stats.expense}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col md:flex-row gap-3 flex-1">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="搜索账单..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: 'var(--color-border)',
                    backgroundColor: 'var(--color-bg)',
                    color: 'var(--color-text)',
                  }}
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }}>
                  🔍
                </span>
              </div>
            </div>
            
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2 rounded-lg font-medium transition-all hover:opacity-90"
              style={{ 
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
            >
              + 新增账单
            </button>
          </div>
        </div>
        
        {(sortField || Object.values(columnFilters).some(arr => arr.length > 0)) && (
          <div className="px-6 py-3 border-b flex items-center gap-3 flex-wrap select-none" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F9FAFB' }}>
            <span className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>当前筛选：</span>
            {sortField && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                按{sortField === 'date' ? '日期' : '金额'} {sortOrder === 'asc' ? '升序' : '降序'}
                <button 
                  onClick={() => setSortField(null)}
                  className="ml-1 hover:text-blue-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.date.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                日期 ({columnFilters.date.length})
                <button 
                  onClick={() => clearColumnFilter('date')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.category.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                分类 ({columnFilters.category.length})
                <button 
                  onClick={() => clearColumnFilter('category')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.description.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                描述 ({columnFilters.description.length})
                <button 
                  onClick={() => clearColumnFilter('description')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.source.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                来源 ({columnFilters.source.length})
                <button 
                  onClick={() => clearColumnFilter('source')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.amount.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                金额 ({columnFilters.amount.length})
                <button 
                  onClick={() => clearColumnFilter('amount')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            {columnFilters.type.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">
                收支 ({columnFilters.type.length})
                <button 
                  onClick={() => clearColumnFilter('type')}
                  className="ml-1 hover:text-emerald-900 font-bold opacity-70 hover:opacity-100 transition-opacity">×</button>
              </span>
            )}
            <button
              onClick={() => {
                setSortField(null)
                setColumnFilters({
                  date: [],
                  category: [],
                  description: [],
                  source: [],
                  amount: [],
                  type: []
                })
              }}
              className="text-xs font-medium text-red-600 hover:text-red-700 ml-auto transition-colors px-2 py-1 rounded hover:bg-red-50">
              清除所有筛选
            </button>
          </div>
        )}

        <div className="overflow-x-auto relative">
          <table className="w-full">
            <thead className="border-b" style={{ backgroundColor: '#F3F4F6', borderColor: 'var(--color-border)' }}>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all" 
                    style={{ color: 'var(--color-text-secondary)' }}
                    onClick={() => handleSort('date')}>
                  <div className="flex items-center gap-2">
                    <span className="select-none">日期</span>
                    <div className="flex flex-col select-none">
                      <span 
                        className={`text-xs leading-none transition-colors ${sortField === 'date' && sortOrder === 'asc' ? 'text-blue-600' : 'text-gray-300'}`}
                        style={{ marginBottom: '-2px' }}
                      >▲</span>
                      <span 
                        className={`text-xs leading-none transition-colors ${sortField === 'date' && sortOrder === 'desc' ? 'text-blue-600' : 'text-gray-300'}`}
                        style={{ marginTop: '-2px' }}
                      >▼</span>
                    </div>
                    {columnFilters.date.length > 0 && (
                      <span 
                        className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                        style={{ 
                          backgroundColor: '#DBEAFE', 
                          color: '#2563EB',
                          minWidth: '1.25rem',
                          textAlign: 'center'
                        }}
                      >
                        {columnFilters.date.length}
                      </span>
                    )}
                  </div>
                  <button 
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
                    style={{ backgroundColor: '#E5E7EB' }}
                    onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'date' ? null : 'date') }}>
                    <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all"
                    style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="flex items-center gap-2">
                    <span className="select-none">分类</span>
                    {columnFilters.category.length > 0 && (
                      <span 
                        className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                        style={{ 
                          backgroundColor: '#DBEAFE', 
                          color: '#2563EB',
                          minWidth: '1.25rem',
                          textAlign: 'center'
                        }}
                      >
                        {columnFilters.category.length}
                      </span>
                    )}
                  </div>
                  <button 
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
                    style={{ backgroundColor: '#E5E7EB' }}
                    onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'category' ? null : 'category') }}>
                    <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all"
                    style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="flex items-center gap-2">
                    <span className="select-none">描述</span>
                    {columnFilters.description.length > 0 && (
                      <span 
                        className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                        style={{ 
                          backgroundColor: '#DBEAFE', 
                          color: '#2563EB',
                          minWidth: '1.25rem',
                          textAlign: 'center'
                        }}
                      >
                        {columnFilters.description.length}
                      </span>
                    )}
                  </div>
                  <button 
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
                    style={{ backgroundColor: '#E5E7EB' }}
                    onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'description' ? null : 'description') }}>
                    <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all"
                    style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="flex items-center gap-2">
                    <span className="select-none">收支</span>
                    {columnFilters.type.length > 0 && (
                      <span 
                        className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                        style={{ 
                          backgroundColor: '#DBEAFE', 
                          color: '#2563EB',
                          minWidth: '1.25rem',
                          textAlign: 'center'
                        }}
                      >
                        {columnFilters.type.length}
                      </span>
                    )}
                  </div>
                  <button 
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
                    style={{ backgroundColor: '#E5E7EB' }}
                    onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'type' ? null : 'type') }}>
                    <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all"
                    style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="flex items-center gap-2">
                    <span className="select-none">来源</span>
                    {columnFilters.source.length > 0 && (
                      <span 
                        className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                        style={{ 
                          backgroundColor: '#DBEAFE', 
                          color: '#2563EB',
                          minWidth: '1.25rem',
                          textAlign: 'center'
                        }}
                      >
                        {columnFilters.source.length}
                      </span>
                    )}
                  </div>
                  <button 
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
                    style={{ backgroundColor: '#E5E7EB' }}
                    onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'source' ? null : 'source') }}>
                    <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider relative group cursor-pointer transition-all"
                    style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); handleSort('amount') }}>
                      <span className="select-none">金额</span>
                      <div className="flex flex-col select-none">
                        <span 
                          className={`text-xs leading-none transition-colors ${sortField === 'amount' && sortOrder === 'asc' ? 'text-blue-600' : 'text-gray-300'}`}
                          style={{ marginBottom: '-2px' }}
                        >▲</span>
                        <span 
                          className={`text-xs leading-none transition-colors ${sortField === 'amount' && sortOrder === 'desc' ? 'text-blue-600' : 'text-gray-300'}`}
                          style={{ marginTop: '-2px' }}
                        >▼</span>
                      </div>
                      {columnFilters.amount.length > 0 && (
                        <span 
                          className="ml-1 px-1.5 py-0.5 text-xs rounded-full font-medium select-none"
                          style={{ 
                            backgroundColor: '#DBEAFE', 
                            color: '#2563EB',
                            minWidth: '1.25rem',
                            textAlign: 'center'
                          }}
                        >
                          {columnFilters.amount.length}
                        </span>
                      )}
                    </div>
                    <button 
                      className="opacity-0 group-hover:opacity-100 transition-all p-1 rounded hover:bg-gray-200"
                      style={{ marginLeft: '0.5rem' }}
                      onClick={(e) => { e.stopPropagation(); setActiveFilterColumn(activeFilterColumn === 'amount' ? null : 'amount') }}>
                      <span className="text-sm select-none" style={{ color: '#374151' }}>▼</span>
                    </button>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center" style={{ color: 'var(--color-text-secondary)' }}>
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                      <p className="text-sm font-medium">加载中...</p>
                    </div>
                  </td>
                </tr>
              ) : paginatedBills.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center" style={{ color: 'var(--color-text-secondary)' }}>
                    <div className="flex flex-col items-center">
                      <span className="text-6xl mb-4 opacity-50">📋</span>
                      <p className="text-sm font-medium mb-1">暂无账单数据</p>
                      <p className="text-xs mb-4" style={{ color: '#9CA3AF' }}>点击下方按钮添加您的第一条账单记录</p>
                      <button 
                        onClick={() => setIsModalOpen(true)}
                        className="px-6 py-2.5 rounded-lg text-sm font-medium transition-all hover:opacity-90 shadow-sm"
                        style={{ 
                          backgroundColor: 'var(--color-primary)',
                          color: 'white',
                        }}
                      >
                        添加首条账单
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBills.map((bill) => {
                  const category = getCategoryInfo(bill.category)
                  const source = getSourceInfo(bill.source)
                  return (
                    <tr 
                      key={bill.id} 
                      className="transition-all duration-200 cursor-pointer hover:bg-gray-50 border-b border-gray-100"
                      style={{ 
                        backgroundColor: 'var(--color-bg)',
                      }}
                      onClick={() => setSelectedBill(bill)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm select-none" style={{ color: 'var(--color-text)', fontVariantNumeric: 'tabular-nums' }}>
                        {bill.date}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span 
                          className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium select-none"
                          style={{ 
                            backgroundColor: `${category.color}15`,
                            color: category.color 
                          }}
                        >
                          {category.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm truncate max-w-xs" style={{ color: 'var(--color-text)' }}>
                        {bill.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span 
                          className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium select-none"
                          style={{ 
                            backgroundColor: bill.type === 'income' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                            color: bill.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)'
                          }}
                        >
                          {bill.type === 'income' ? '收入' : '支出'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-center" style={{ color: 'var(--color-text-secondary)' }}>
                        {source.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-semibold select-none" 
                          style={{ 
                            color: bill.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)',
                            fontVariantNumeric: 'tabular-nums',
                            fontSize: '0.875rem'
                          }}>
                        {bill.type === 'income' ? '+¥' : '-¥'}{bill.amount.toFixed(2)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
          
          {activeFilterColumn && (
            <div 
              ref={filterDropdownRef}
              className="fixed z-[99999] bg-white border border-gray-200 rounded-lg"
              style={{ 
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`,
                minWidth: '260px',
                maxWidth: '380px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                overflow: 'hidden',
                animation: 'dropdown-fade-in 200ms ease-out'
              }}>
              <div className="px-4 py-3 border-b border-gray-100" style={{ backgroundColor: '#FAFAFA' }}>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-semibold text-gray-800 select-none">
                    {activeFilterColumn === 'date' ? '📅 日期筛选' :
                     activeFilterColumn === 'category' ? '🏷️ 分类筛选' :
                     activeFilterColumn === 'description' ? '📝 描述筛选' :
                     activeFilterColumn === 'source' ? '💳 来源筛选' :
                     activeFilterColumn === 'type' ? '💰 收支筛选' : '💵 金额筛选'}
                  </h3>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        const allValues = getUniqueValues(activeFilterColumn as keyof ColumnFilter)
                        setColumnFilters(prev => ({
                          ...prev,
                          [activeFilterColumn]: allValues
                        }))
                      }}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors px-2 py-1 rounded hover:bg-blue-50 border border-blue-200">
                      全选
                    </button>
                    <button
                      onClick={() => clearColumnFilter(activeFilterColumn as keyof ColumnFilter)}
                      className="text-xs font-medium text-red-600 hover:text-red-700 transition-colors px-2 py-1 rounded hover:bg-red-50 border border-red-200">
                      清除
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-500 select-none">
                  已选择 {columnFilters[activeFilterColumn as keyof ColumnFilter].length} 项
                </p>
              </div>
              <div className="max-h-64 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: '#CBD5E1 transparent' }}>
                {getUniqueValues(activeFilterColumn as keyof ColumnFilter).map(value => {
                  const count = bills.filter(bill => {
                    if (activeFilterColumn === 'category') return getCategoryInfo(bill.category).name === value
                    if (activeFilterColumn === 'source') return getSourceInfo(bill.source).name === value
                    if (activeFilterColumn === 'description') return bill.description === value
                    if (activeFilterColumn === 'date') return bill.date === value
                    if (activeFilterColumn === 'amount') {
                      const amountStr = bill.type === 'income' ? `+${bill.amount.toFixed(2)}` : `-${bill.amount.toFixed(2)}`
                      return amountStr === value
                    }
                    if (activeFilterColumn === 'type') {
                      const typeStr = bill.type === 'income' ? '收入' : '支出'
                      return typeStr === value
                    }
                    return false
                  }).length
                  
                  const isSelected = columnFilters[activeFilterColumn as keyof ColumnFilter].includes(value)
                  
                  return (
                    <label
                      key={value}
                      className={`flex items-center px-4 py-2 cursor-pointer transition-all select-none ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
                      <div 
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center mr-3 transition-all ${isSelected ? 'border-blue-600 bg-blue-600' : 'border-gray-300 bg-white'}`}
                        style={{ minWidth: '1rem', minHeight: '1rem' }}>
                        {isSelected && (
                          <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleColumnFilter(activeFilterColumn as keyof ColumnFilter, value)}
                        className="sr-only"
                      />
                      <span className={`text-xs flex-1 truncate ${isSelected ? 'font-medium text-blue-900' : 'text-gray-700'}`}>
                        {value}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 ${isSelected ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                        {count}
                      </span>
                    </label>
                  )
                })}
              </div>
              <div className="px-4 py-2 border-t border-gray-100" style={{ backgroundColor: '#FAFAFA' }}>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="select-none">共 {getUniqueValues(activeFilterColumn as keyof ColumnFilter).length} 项</span>
                  <span className="select-none">ESC 关闭</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {filteredBills.length > 0 && (
          <div className="px-6 py-4 border-t flex items-center justify-between select-none" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              显示 {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredBills.length)} 条，共 {filteredBills.length} 条
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded border text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-80"
                style={{ 
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                上一页
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 rounded border text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-80"
                style={{ 
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text)' }}>导入账单</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FileUploader
            onUpload={handleAlipayUpload}
            title="导入支付宝账单"
            description="支持 CSV、TXT 格式，包含交易记录"
            icon="💳"
            color="#1890FF"
            accept=".csv,.txt"
          />
          <FileUploader
            onUpload={handleWechatUpload}
            title="导入微信账单"
            description="支持 Excel 格式 (.xlsx)"
            icon="💬"
            color="#07C160"
            accept=".xlsx,.xls"
          />
        </div>
      </div>

      <BillFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingBill(null)
        }}
        onSubmit={editingBill ? handleEditBill : handleAddBill}
        editBill={editingBill}
      />

      <BillDetailModal
        bill={selectedBill}
        onClose={() => setSelectedBill(null)}
      />

      {importResult && pendingBills.length > 0 && (
        <ImportPreview
          bills={pendingBills}
          stats={importResult.stats}
          errors={importResult.errors}
          onConfirm={handleConfirmImport}
          onCancel={handleCancelImport}
        />
      )}
    </div>
  )
}
