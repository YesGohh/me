import { invoke } from '@tauri-apps/api/core'

export interface Bill {
  id: number
  date: string
  amount: number
  category: string
  type: 'income' | 'expense'
  source: string
  description: string
  created_at: string
}

export interface CreateBill {
  date: string
  amount: number
  category: string
  type: 'income' | 'expense'
  source: string
  description: string
}

export interface UpdateBill {
  id: number
  date: string
  amount: number
  category: string
  type: 'income' | 'expense'
  source: string
  description: string
}

export interface BillStats {
  total_count: number
  total_income: number
  total_expense: number
  balance: number
}

export interface CategoryStats {
  category: string
  total_amount: number
  count: number
  percentage: number
}

export interface MonthlyStats {
  month: string
  income: number
  expense: number
  balance: number
}

export const billApi = {
  async getAll(): Promise<Bill[]> {
    return await invoke<Bill[]>('get_bills')
  },

  async get(id: number): Promise<Bill | null> {
    return await invoke<Bill | null>('get_bill', { id })
  },

  async create(bill: CreateBill): Promise<Bill> {
    return await invoke<Bill>('create_bill', { bill })
  },

  async update(bill: UpdateBill): Promise<Bill | null> {
    return await invoke<Bill | null>('update_bill', { bill })
  },

  async delete(id: number): Promise<boolean> {
    return await invoke<boolean>('delete_bill', { id })
  },

  async deleteAll(): Promise<number> {
    return await invoke<number>('delete_all_bills')
  },

  async getStats(): Promise<BillStats> {
    return await invoke<BillStats>('get_bill_stats')
  },

  async import(bills: CreateBill[]): Promise<number> {
    return await invoke<number>('import_bills', { bills })
  },

  async getCategoryStats(billType: 'income' | 'expense'): Promise<CategoryStats[]> {
    return await invoke<CategoryStats[]>('get_category_stats', { billType })
  },

  async getMonthlyStats(): Promise<MonthlyStats[]> {
    return await invoke<MonthlyStats[]>('get_monthly_stats')
  },

  async exportToCSV(): Promise<string> {
    return await invoke<string>('export_bills_csv')
  },

  async backupData(backupPath: string): Promise<string> {
    return await invoke<string>('backup_data', { backupPath })
  }
}
