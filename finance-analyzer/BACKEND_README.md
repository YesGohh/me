# 后端实现总结

## 技术栈
- **后端框架**: Tauri (Rust)
- **数据库**: SQLite (通过 rusqlite)
- **前端**: React + TypeScript

## 数据库架构

### 表结构

#### bills (账单表)
```sql
CREATE TABLE bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,           -- 日期 (格式: YYYY-MM-DD)
    amount REAL NOT NULL,         -- 金额
    category TEXT NOT NULL,       -- 分类
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),  -- 类型: 收入/支出
    source TEXT NOT NULL,         -- 来源: alipay/wechat/manual/other
    description TEXT,             -- 描述
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

#### categories (分类表)
```sql
CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
    icon TEXT,
    color TEXT,
    parent_id INTEGER REFERENCES categories(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

#### analysis_cache (分析缓存表)
```sql
CREATE TABLE analysis_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_type TEXT NOT NULL,
    period TEXT NOT NULL,
    result TEXT NOT NULL,
    generated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

#### user_settings (用户设置表)
```sql
CREATE TABLE user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

## API 接口

### 账单操作
- `get_bills()` - 获取所有账单
- `get_bill(id)` - 根据ID获取单个账单
- `create_bill(bill)` - 创建新账单
- `update_bill(bill)` - 更新账单
- `delete_bill(id)` - 删除账单
- `delete_all_bills()` - 删除所有账单
- `import_bills(bills)` - 批量导入账单

### 统计功能
- `get_bill_stats()` - 获取账单统计（总数、总收入、总支出、余额）
- `get_category_stats(bill_type)` - 获取分类统计（支持 income/expense）
- `get_monthly_stats()` - 获取月度统计

## 数据初始化

启动时自动初始化示例数据：
- 15条示例账单记录
- 涵盖工资、餐饮、交通、购物、娱乐、投资、医疗、教育、礼金等分类
- 包含支付宝、微信、手动添加等来源

## 前端集成

前端通过 `@tauri-apps/api/core` 的 `invoke` 函数调用后端接口。

### API 调用示例 (src/utils/api.ts)
```typescript
import { invoke } from '@tauri-apps/api/core'

// 获取所有账单
const bills = await invoke('get_bills')

// 创建账单
const newBill = await invoke('create_bill', {
  bill: {
    date: '2024-01-15',
    amount: 100.0,
    category: '餐饮',
    type: 'expense',
    source: 'alipay',
    description: '午餐'
  }
})

// 获取统计信息
const stats = await invoke('get_bill_stats')
```

## 数据目录

数据库文件位置：
- Windows: `%APPDATA%/com.finance.analyzer/finance.db`
- macOS: `~/Library/Application Support/com.finance.analyzer/finance.db`
- Linux: `~/.local/share/com.finance.analyzer/finance.db`

## 性能优化

1. **索引优化**: 在 date、category、type 字段上创建了索引
2. **事务处理**: 批量导入使用事务提高性能
3. **连接池**: 使用 OnceCell 和 Mutex 管理数据库连接
