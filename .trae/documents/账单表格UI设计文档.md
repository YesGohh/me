# 账单表格详细UI设计文档

## 1. 设计概述

### 1.1 设计目标
实现一套类似 Excel 的专业账单表格管理界面，支持：
- ✅ 多维度数据展示
- ✅ 列级排序功能
- ✅ Excel 风格列筛选
- ✅ 流畅的交互体验
- ✅ 响应式布局

### 1.2 核心特性
- **类似 Excel 的筛选体验**：点击列头弹出唯一值列表
- **多列排序**：支持日期、金额等关键字段排序
- **实时状态反馈**：筛选标签、排序指示器
- **零成本学习**：用户无需学习，上手即用

## 2. 表格结构设计

### 2.1 表格布局
```
┌────────────────────────────────────────────────────────────────────────────────────┐
│  表头区域 (thead)                                                                │
│  ┌────────┬────────┬────────┬────────┬────────┬────────┐                       │
│  │ 日期 ↓▼│ 分类 ▼ │ 描述 ▼ │ 收支 ▼ │ 来源 ▼ │ 金额 ↓▼│                       │
│  └────────┴────────┴────────┴────────┴────────┴────────┘                       │
├────────────────────────────────────────────────────────────────────────────────────┤
│  当前筛选状态栏 (筛选激活时显示)                                                  │
│  [日期(3)] [分类(2)] [收支(1)] [× 清除所有筛选]                                │
├────────────────────────────────────────────────────────────────────────────────────┤
│  数据区域 (tbody)                                                                │
│  ┌────────┬────────┬────────┬────────┬────────┬────────┐                       │
│  │2026-04-01│餐饮│ 早餐消费│支出│支付宝│ +25.00 │                       │
│  ├────────┼────────┼────────┼────────┼────────┼────────┤                       │
│  │2026-04-02│工资│ 月薪收入│收入│银行│ +8000.00 │                       │
│  └────────┴────────┴────────┴────────┴────────┴────────┘                       │
├────────────────────────────────────────────────────────────────────────────────────┤
│  分页栏                                                                       │
│  [上一页] [下一页] | 显示 1-10 条，共 100 条                                    │
└────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 表格列定义

| 列名 | 列宽 | 对齐方式 | 可排序 | 可筛选 | 显示内容 |
|------|------|---------|--------|--------|----------|
| 日期 | 120px | 左对齐 | ✅ | ✅ | YYYY-MM-DD 格式 |
| 分类 | 100px | 居中 | ❌ | ✅ | 彩色标签 (10种分类) |
| 描述 | 自适应 | 左对齐 | ❌ | ✅ | 纯文本，溢出省略 |
| 收支 | 80px | 居中 | ❌ | ✅ | 收入/支出标签 |
| 来源 | 80px | 居中 | ❌ | ✅ | 来源图标+名称 |
| 金额 | 120px | 右对齐 | ✅ | ✅ | ¥符号 + 金额 |

### 2.3 表格样式规范

#### 表头样式
```css
/* 表头容器 */
thead {
  background-color: var(--color-bg-secondary);  /* #F3F4F6 */
  border-bottom: 1px solid var(--color-border);
}

/* 表头单元格 */
th {
  padding: 0.75rem 1.5rem;  /* 12px 24px */
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
  position: relative;
}

/* 悬停效果 */
th:hover {
  background-color: #F3F4F6;  /* 悬停高亮 */
}
```

#### 数据行样式
```css
/* 数据行 */
tbody tr {
  transition: all 200ms ease;
  cursor: pointer;
}

tbody tr:hover {
  background-color: rgba(0, 0, 0, 0.02);  /* 悬停高亮 */
}

/* 数据单元格 */
td {
  padding: 1rem 1.5rem;  /* 16px 24px */
  font-size: 0.875rem;
  color: var(--color-text);
}
```

#### 分类标签样式
```css
/* 分类标签 */
.category-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;  /* 4px 10px */
  border-radius: 0.375rem;  /* 6px */
  font-size: 0.75rem;
  font-weight: 500;
}

/* 分类颜色映射 */
餐饮  → #F59E0B (amber)
交通  → #3B82F6 (blue)
购物  → #EC4899 (pink)
娱乐  → #8B5CF6 (violet)
医疗  → #EF4444 (red)
教育  → #06B6D4 (cyan)
工资  → #10B981 (green)
投资  → #6366F1 (indigo)
礼金  → #F472B6 (pink)
其他  → #6B7280 (gray)
```

#### 收支标签样式
```css
/* 收支标签 */
.type-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
}

/* 收入样式 */
.income-tag {
  background-color: rgba(16, 185, 129, 0.1);  /* #10B981 @ 10% */
  color: #10B981;
}

/* 支出样式 */
.expense-tag {
  background-color: rgba(239, 68, 68, 0.1);  /* #EF4444 @ 10% */
  color: #EF4444;
}
```

#### 金额样式
```css
/* 金额单元格 */
.amount-cell {
  text-align: right;
  font-weight: 600;
  font-variant-numeric: tabular-nums;  /* 等宽数字 */
}

/* 收入金额 */
.income-amount {
  color: var(--color-success);  /* #10B981 */
}

/* 支出金额 */
.expense-amount {
  color: var(--color-danger);  /* #EF4444 */
}

/* 金额格式 */
.income-amount::before { content: '+¥'; }
.expense-amount::before { content: '-¥'; }
```

## 3. 排序功能设计

### 3.1 排序交互

#### 排序指示器
```
日期列：
┌────────────────────────┐
│ 日期  ▲▼               │  ← ▲ 和 ▼ 箭头
└────────────────────────┘

升序状态（点击后）：
┌────────────────────────┐
│ 日期  ▲（蓝色）        │  ← 蓝色向上箭头
│        ▼（灰色）      │
└────────────────────────┘

降序状态（再次点击）：
┌────────────────────────┐
│ 日期  ▲（灰色）        │
│        ▼（蓝色）      │  ← 蓝色向下箭头
└────────────────────────┘
```

#### 排序颜色规范
```css
/* 默认状态 */
.sort-icon-default {
  color: #9CA3AF;  /* gray-400 */
}

/* 激活状态 */
.sort-icon-active {
  color: #2563EB;  /* blue-600 */
}
```

### 3.2 可排序列

| 列名 | 排序方式 | 数据类型 | 默认顺序 |
|------|---------|---------|---------|
| 日期 | 升序/降序 | string (YYYY-MM-DD) | 降序（最新在前） |
| 金额 | 升序/降序 | number | 降序（最大在前） |

### 3.3 排序交互流程
1. 用户点击"日期"列头
2. 首次点击：按日期**降序**排列（最新日期在前）
3. 再次点击"日期"列头：切换为**升序**排列（最旧日期在前）
4. 点击其他可排序列（金额）：自动切换到该列降序
5. 分页重置：排序后自动回到第一页

## 4. 筛选功能设计（Excel 风格）

### 4.1 列头交互

#### 筛选按钮触发
```
默认状态：
┌──────────────────────────────┐
│ 分类                         │  ← 列名
└──────────────────────────────┘

悬停状态：
┌──────────────────────────────┐
│ 分类              ▼          │  ← 右侧出现 ▼ 按钮
└──────────────────────────────┘

筛选激活状态：
┌──────────────────────────────┐
│ 分类  [2]     ▼              │  ← 显示筛选计数徽章
└──────────────────────────────┘
```

#### 筛选徽章样式
```css
/* 筛选计数徽章 */
.filter-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;  /* 20px */
  height: 1.25rem;
  padding: 0 0.375rem;
  margin-left: 0.25rem;
  background-color: #DBEAFE;  /* blue-100 */
  color: #2563EB;  /* blue-600 */
  border-radius: 9999px;  /* pill shape */
  font-size: 0.75rem;
  font-weight: 500;
}

/* 悬停显示筛选按钮 */
th:hover .filter-dropdown-btn {
  opacity: 1;
}

.filter-dropdown-btn {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  padding: 0.25rem;
  border-radius: 0.25rem;
  transition: opacity 200ms ease;
}

.filter-dropdown-btn:hover {
  background-color: #E5E7EB;  /* gray-200 */
}
```

### 4.2 筛选弹窗设计

#### 弹窗定位
```
相对于列头的定位：
- 水平位置：与列头左对齐
- 垂直位置：在列头下方 8px
- 弹窗宽度：min 250px, max 400px
- 弹窗高度：max 300px（超出滚动）
```

#### 弹窗结构
```
┌────────────────────────────────────────┐
│ 筛选 - 分类                        [清除]│  ← 标题栏
├────────────────────────────────────────┤
│ □ 餐饮                          (15)  │  ← 复选框 + 名称 + 计数
│ ☑ 交通                           (8)  │  ← 已选中项
│ □ 购物                          (22)  │
│ □ 娱乐                           (5)  │
│ □ 医疗                           (3)  │
│ ...                                    │  ← 超出高度滚动
└────────────────────────────────────────┘
```

#### 弹窗样式规范
```css
/* 弹窗容器 */
.filter-dropdown {
  position: fixed;
  z-index: 99999;  /* 最高层级 */
  background-color: white;
  border: 1px solid #E5E7EB;  /* gray-200 */
  border-radius: 0.5rem;  /* 8px */
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
              0 4px 6px -2px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  min-width: 250px;
  max-width: 400px;
}

/* 标题栏 */
.filter-header {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #E5E7EB;
  background-color: #F9FAFB;  /* gray-50 */
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-title {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;  /* gray-700 */
}

.clear-filter-btn {
  font-size: 0.75rem;
  color: #2563EB;  /* blue-600 */
  cursor: pointer;
}

.clear-filter-btn:hover {
  color: #1D4ED8;  /* blue-700 */
}

/* 选项列表 */
.filter-options {
  max-height: 16rem;  /* 256px */
  overflow-y: auto;
}

/* 单个选项 */
.filter-option {
  display: flex;
  align-items: center;
  padding: 0.5rem 1rem;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.filter-option:hover {
  background-color: #F3F4F6;  /* gray-100 */
}

/* 复选框 */
.filter-checkbox {
  width: 1rem;
  height: 1rem;
  margin-right: 0.75rem;
  accent-color: #2563EB;  /* blue-600 */
}

/* 选项名称 */
.filter-option-label {
  flex: 1;
  font-size: 0.875rem;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 选项计数 */
.filter-option-count {
  margin-left: 0.5rem;
  font-size: 0.75rem;
  color: #9CA3AF;  /* gray-400 */
}
```

### 4.3 可筛序列

| 列名 | 唯一值数量 | 筛选方式 | 显示格式 |
|------|-----------|---------|---------|
| 日期 | 动态 | 多选 | YYYY-MM-DD |
| 分类 | 10 | 多选 | 分类名称 |
| 描述 | 动态 | 多选 | 原始文本 |
| 收支 | 2 | 多选 | 收入/支出 |
| 来源 | 4 | 多选 | 来源名称 |
| 金额 | 动态 | 多选 | +¥xx.xx / -¥xx.xx |

### 4.4 筛选计数逻辑
```
每个选项后面的计数 = 该列所有数据中该值的数量
示例：筛选"餐饮"后显示 (15)
表示：所有账单中，有15条记录的"分类"列值是"餐饮"
```

### 4.5 筛选交互流程
1. 用户悬停到任意列头
2. 列头右侧显示 ▼ 按钮
3. 用户点击 ▼ 按钮
4. 弹出筛选框，显示该列所有唯一值
5. 用户勾选要筛选的值（可多选）
6. 表格实时更新，只显示匹配的行
7. 列头显示筛选计数徽章
8. 表格上方显示筛选状态标签

## 5. 筛选状态管理

### 5.1 筛选状态栏
```
显示条件：任意列有筛选时显示

┌────────────────────────────────────────────────────────────────────────────┐
│ 当前筛选：                                                                 │
│ [日期(3)] [餐饮(2)] [支出(5)] [× 清除所有筛选]                          │
└────────────────────────────────────────────────────────────────────────────┘

样式规范：
- 背景色：#F9FAFB (gray-50)
- 内边距：0.75rem 1.5rem (12px 24px)
- 边框底部：1px solid #E5E7EB
- 标签样式：圆角胶囊形状
```

### 5.2 筛选标签样式
```css
/* 筛选标签容器 */
.filter-tags {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

/* 筛选标签 */
.filter-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;  /* pill */
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
}

/* 日期标签 - 蓝色 */
.date-filter-tag {
  background-color: #DBEAFE;  /* blue-100 */
  color: #2563EB;
}

/* 其他标签 - 绿色 */
.category-filter-tag {
  background-color: #D1FAE5;  /* green-100 */
  color: #059669;
}

/* 关闭按钮 */
.filter-tag-close {
  margin-left: 0.25rem;
  font-weight: bold;
  opacity: 0.7;
}

.filter-tag-close:hover {
  opacity: 1;
}

/* 清除所有按钮 */
.clear-all-btn {
  margin-left: auto;
  font-size: 0.75rem;
  color: #EF4444;  /* red-600 */
  cursor: pointer;
}

.clear-all-btn:hover {
  color: #DC2626;  /* red-700 */
}
```

### 5.3 筛选标签数据结构
```typescript
interface FilterTags {
  date: string[]      // 选中的日期列表
  category: string[]  // 选中的分类列表
  description: string[] // 选中的描述列表
  source: string[]    // 选中的来源列表
  amount: string[]    // 选中的金额列表
  type: string[]      // 选中的收支类型列表
}
```

## 6. 弹窗设计

### 6.1 新增/编辑账单弹窗

#### 弹窗结构
```
┌──────────────────────────────────────────────────────┐
│  ✕                                                  │
│  新增账单 / 编辑账单                                 │  ← 标题（编辑时显示"编辑账单"）
├──────────────────────────────────────────────────────┤
│                                                      │
│  日期                                                │
│  ┌──────────────────────────────────────────────┐  │
│  │ 2026-04-14                                   │  │  ← 日期选择器
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  金额                                                │
│  ┌──────────────────────────────────────────────┐  │
│  │ ¥ │ 0.00                                    │  │  ← 金额输入框，带¥符号
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  类型                                                │
│  ┌──────────────────┬──────────────────┐           │
│  │      支出        │      收入        │           │  ← 类型切换按钮
│  └──────────────────┴──────────────────┘           │
│                                                      │
│  分类                                                │
│  ┌──────────────────────────────────────────────┐  │
│  │ 餐饮                                       ▼  │  │  ← 分类下拉框
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  来源                                                │
│  ┌──────────────────────────────────────────────┐  │
│  │ 手动                                       ▼  │  │  ← 来源下拉框
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  描述                                                │
│  ┌──────────────────────────────────────────────┐  │
│  │                                              │  │
│  │ 输入账单描述...                              │  │  ← 描述文本域
│  │                                              │  │
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  ┌────────────────┬────────────────┐             │
│  │     取消       │      添加       │             │  ← 操作按钮
│  └────────────────┴────────────────┘             │
└──────────────────────────────────────────────────────┘
```

#### 弹窗样式规范
```css
/* 遮罩层 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.5);  /* 50% 黑色 */
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 弹窗容器 */
.modal-container {
  position: relative;
  background-color: white;
  border-radius: 0.75rem;  /* 12px */
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  width: 100%;
  max-width: 32rem;  /* 512px */
  padding: 1.5rem;  /* 24px */
  margin: 1rem;  /* 移动端边距 */
}

/* 标题 */
.modal-title {
  font-size: 1.25rem;  /* 20px */
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 1.5rem;
}

/* 关闭按钮 */
.modal-close-btn {
  position: absolute;
  top: 1.5rem;
  right: 1.5rem;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  transition: background-color 200ms ease;
}

.modal-close-btn:hover {
  background-color: #F3F4F6;
}

/* 表单字段 */
.form-field {
  margin-bottom: 1rem;
}

.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 0.5rem;
}

.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;  /* 8px 12px */
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  font-size: 0.875rem;
  transition: all 200ms ease;
}

.form-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);  /* 蓝色环 */
}

/* 类型切换按钮 */
.type-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.type-btn {
  padding: 0.75rem;
  border: 2px solid var(--color-border);
  border-radius: 0.5rem;
  font-weight: 500;
  transition: all 200ms ease;
  cursor: pointer;
}

.type-btn-expense {
  /* 支出按钮默认样式 */
}

.type-btn-expense.active {
  border-color: var(--color-danger);
  background-color: rgba(239, 68, 68, 0.1);
  color: var(--color-danger);
}

.type-btn-income {
  /* 收入按钮默认样式 */
}

.type-btn-income.active {
  border-color: var(--color-success);
  background-color: rgba(16, 185, 129, 0.1);
  color: var(--color-success);
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 0.75rem;
  padding-top: 1rem;
}

.action-btn {
  flex: 1;
  padding: 0.75rem;
  border-radius: 0.5rem;
  font-weight: 500;
  transition: opacity 200ms ease;
  cursor: pointer;
}

.action-btn:hover {
  opacity: 0.9;
}

.btn-cancel {
  border: 1px solid var(--color-border);
  background-color: transparent;
  color: var(--color-text-secondary);
}

.btn-submit {
  background-color: var(--color-primary);
  color: white;
  border: none;
}
```

### 6.2 账单详情弹窗

#### 弹窗结构
```
┌────────────────────────────────────────────────────────────────────────────┐
│  ✕                                                                        │
│  账单详情                                                                  │
│  微信支付 / 支付宝 / 手动记录                                              │  ← 来源标识
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  交易时间                                                                  │
│  2026-04-14 10:30:25                                                      │
│  ────────────────────────────────────                                     │
│                                                                            │
│  交易对方                                                                  │
│  美团外卖                                                                  │
│  ────────────────────────────────────                                     │
│                                                                            │
│  商品说明                                                                  │
│  美团外卖-午餐                                                             │
│  ────────────────────────────────────                                     │
│                                                                            │
│  收/支                                                                     │
│  支出                           ← 绿色或红色高亮                           │
│  ────────────────────────────────────                                     │
│                                                                            │
│  金额(元)                                                                  │
│  ¥35.50                       ← 绿色或红色高亮+加粗                       │
│  ────────────────────────────────────                                     │
│                                                                            │
│  支付方式                                                                  │
│  微信支付                                                                  │
│  ────────────────────────────────────                                     │
│                                                                            │
│  当前状态                                                                  │
│  交易成功                                                                  │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │                            关闭                                     │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

#### 详情弹窗样式
```css
/* 详情项 */
.detail-item {
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--color-border);
}

.detail-item:last-child {
  border-bottom: none;
}

/* 详情标签 */
.detail-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 0.25rem;
}

/* 详情值 */
.detail-value {
  font-size: 0.875rem;
  color: var(--color-text);
  word-break: break-all;
}

/* 高亮值（金额、收支） */
.detail-value.highlight {
  font-weight: 600;
}

.detail-value.income {
  color: var(--color-success);
}

.detail-value.expense {
  color: var(--color-danger);
}
```

### 6.3 弹窗交互

#### 打开/关闭动画
```css
/* 打开动画 */
@keyframes modal-fade-in {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 关闭动画 */
@keyframes modal-fade-out {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.95);
  }
}

.modal-container {
  animation: modal-fade-in 200ms ease-out;
}

/* 遮罩渐变 */
.modal-overlay {
  transition: opacity 200ms ease;
}
```

#### 键盘快捷键
- `Escape`：关闭弹窗
- `Enter`：提交表单（表单弹窗）
- `Tab`：表单字段切换

## 7. 分页设计

### 7.1 分页结构
```
┌────────────────────────────────────────────────────────────────────────────┐
│  显示 1-10 条，共 100 条                                                    │
│                                                                             │
│  [上一页]  [下一页]                                                         │
└────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 分页样式
```css
/* 分页容器 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--color-border);
}

/* 信息文本 */
.pagination-info {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

/* 分页按钮 */
.pagination-btn {
  padding: 0.5rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  background-color: transparent;
  transition: all 200ms ease;
  cursor: pointer;
}

.pagination-btn:hover:not(:disabled) {
  opacity: 0.8;
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

## 8. 导入区域设计

### 8.1 导入卡片
```
┌────────────────────────────────────────────────────────────────────────────┐
│  导入账单                                                                   │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────┐  ┌────────────────────────────┐         │
│  │                            │  │                            │         │
│  │  💳                       │  │  💬                        │         │
│  │                            │  │                            │         │
│  │  导入支付宝账单             │  │  导入微信账单              │         │
│  │                            │  │                            │         │
│  │  支持 CSV、TXT 格式         │  │  支持 Excel 格式 (.xlsx)   │         │
│  │                            │  │                            │         │
│  │  ┌────────────────────┐   │  │  ┌────────────────────┐   │         │
│  │  │ 点击上传或拖拽文件  │   │  │  │ 点击上传或拖拽文件  │   │         │
│  │  └────────────────────┘   │  │  └────────────────────┘   │         │
│  │                            │  │                            │         │
│  └────────────────────────────┘  └────────────────────────────┘         │
└────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 导入卡片样式
```css
/* 导入卡片容器 */
.import-section {
  margin-top: 1.5rem;
}

.import-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}

/* 单个导入卡片 */
.import-card {
  padding: 1.5rem;
  border: 2px dashed var(--color-border);
  border-radius: 0.75rem;
  transition: all 200ms ease;
  cursor: pointer;
}

.import-card:hover {
  border-color: var(--color-primary);
  background-color: rgba(37, 99, 235, 0.02);
}

/* 支付宝卡片 */
.alipay-card:hover {
  border-color: #1890FF;
  background-color: rgba(24, 144, 255, 0.02);
}

/* 微信卡片 */
.wechat-card:hover {
  border-color: #07C160;
  background-color: rgba(7, 193, 96, 0.02);
}

/* 上传图标 */
.upload-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

/* 标题 */
.upload-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 0.5rem;
}

/* 说明 */
.upload-description {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  margin-bottom: 1rem;
}

/* 上传按钮 */
.upload-btn {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text);
  background-color: white;
  transition: all 200ms ease;
  cursor: pointer;
}

.upload-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}
```

## 9. 交互状态设计

### 9.1 悬停状态
```css
/* 表格行悬停 */
tbody tr:hover {
  background-color: rgba(0, 0, 0, 0.02);
}

/* 按钮悬停 */
button:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 卡片悬停 */
.card:hover {
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}
```

### 9.2 焦点状态
```css
/* 输入框焦点 */
input:focus,
select:focus,
textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

/* 按钮焦点 */
button:focus {
  outline: none;
  box-shadow: 0 0 0 2px white, 0 0 0 4px var(--color-primary);
}
```

### 9.3 禁用状态
```css
/* 禁用按钮 */
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

/* 禁用输入框 */
input:disabled {
  background-color: #F3F4F6;
  cursor: not-allowed;
}
```

### 9.4 加载状态
```css
/* 加载动画 */
.loading-spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 骨架屏 */
.skeleton {
  background: linear-gradient(
    90deg,
    #F3F4F6 25%,
    #E5E7EB 50%,
    #F3F4F6 75%
  );
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
}

@keyframes skeleton-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
```

## 10. 响应式设计

### 10.1 断点定义
```css
/* 移动端 */
@media (max-width: 640px) {
  /* 隐藏部分列 */
  .hide-mobile {
    display: none;
  }
  
  /* 调整表格 */
  table {
    font-size: 0.75rem;
  }
  
  /* 调整弹窗 */
  .modal-container {
    max-width: 100%;
    margin: 0;
    border-radius: 0;
  }
}

/* 平板端 */
@media (min-width: 641px) and (max-width: 1024px) {
  /* 调整列宽 */
  th, td {
    padding: 0.75rem 1rem;
  }
}

/* 桌面端 */
@media (min-width: 1025px) {
  /* 全功能展示 */
}
```

### 10.2 移动端优化
```css
/* 表格横向滚动 */
.table-container {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

/* 固定列宽 */
th, td {
  min-width: 80px;
}

/* 触摸优化 */
@media (pointer: coarse) {
  /* 增大触摸目标 */
  button,
  input,
  select {
    min-height: 44px;
  }
}
```

## 11. 无数据状态

### 11.1 空状态设计
```
┌────────────────────────────────────────────────────────────────────────────┐
│                                                                            │
│                              📋                                           │
│                                                                            │
│                            暂无账单数据                                    │
│                                                                            │
│                      ┌────────────────────────┐                          │
│                      │      添加首条账单       │                          │
│                      └────────────────────────┘                          │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### 11.2 空状态样式
```css
.empty-state {
  padding: 3rem 1rem;
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.empty-title {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  margin-bottom: 1.5rem;
}

.empty-action {
  padding: 0.75rem 1.5rem;
  background-color: var(--color-primary);
  color: white;
  border-radius: 0.5rem;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 200ms ease;
}

.empty-action:hover {
  opacity: 0.9;
}
```

## 12. 可访问性设计

### 12.1 键盘导航
```css
/* 焦点顺序 */
.tab-order {
  tab-index: 0;
}

/* 跳过链接 */
.skip-link {
  position: absolute;
  top: -40px;
  left: 0;
  background: var(--color-primary);
  color: white;
  padding: 8px;
  z-index: 100;
}

.skip-link:focus {
  top: 0;
}
```

### 12.2 ARIA 属性
```html
<!-- 表格 -->
<table role="grid" aria-label="账单列表">
  <thead>
    <tr>
      <th scope="col" aria-sort="descending">
        日期
        <button aria-label="筛选日期">▼</button>
      </th>
    </tr>
  </thead>
</table>

<!-- 筛选弹窗 -->
<div role="dialog" aria-label="筛选 - 日期" aria-modal="true">
  <div role="group" aria-label="日期选项">
    <label>
      <input type="checkbox" aria-checked="true">
      2026-04-14 (5)
    </label>
  </div>
</div>

<!-- 弹窗 -->
<div role="dialog" aria-labelledby="modal-title" aria-modal="true">
  <h2 id="modal-title">新增账单</h2>
</div>
```

### 12.3 屏幕阅读器
```css
/* 隐藏但可读 */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* 实时区域 */
.live-region {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
```

## 13. 技术实现要点

### 13.1 React 组件结构
```typescript
// BillManagement.tsx
const BillManagement: React.FC = () => {
  // 状态管理
  const [bills, setBills] = useState<Bill[]>([])
  const [sortField, setSortField] = useState<SortField>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [columnFilters, setColumnFilters] = useState<ColumnFilter>({
    date: [],
    category: [],
    description: [],
    source: [],
    amount: [],
    type: []
  })
  const [activeFilterColumn, setActiveFilterColumn] = useState<string | null>(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 })
  
  // 筛选逻辑
  const filteredBills = useMemo(() => {
    return bills
      .filter(applyFilters)
      .sort(applySorting)
  }, [bills, columnFilters, sortField, sortOrder])
  
  // 获取唯一值
  const getUniqueValues = (field: string): string[] => {
    return Array.from(new Set(bills.map(bill => bill[field])))
  }
  
  // 渲染
  return (
    <div className="bill-management">
      <TableHeader />
      <FilterTags />
      <DataTable />
      <Pagination />
      <FilterDropdown />
      <BillFormModal />
      <BillDetailModal />
    </div>
  )
}
```

### 13.2 性能优化
```typescript
// 虚拟滚动（大数据量）
const VirtualTable: React.FC = () => {
  const rowVirtualizer = useVirtualizer({
    count: filteredBills.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 64, // 估算行高
    overscan: 10, // 预渲染数量
  })
  
  return (
    <div ref={tableContainerRef} style={{ height: '600px', overflow: 'auto' }}>
      <div style={{ height: rowVirtualizer.getTotalSize() }}>
        {rowVirtualizer.getVirtualItems().map(virtualRow => (
          <TableRow key={virtualRow.index} data={filteredBills[virtualRow.index]} />
        ))}
      </div>
    </div>
  )
}

// 防抖筛选
const debouncedFilter = useMemo(
  () => debounce((value) => setFilters(value), 300),
  []
)

// 缓存唯一值
const uniqueValuesCache = useMemo(() => {
  return {
    date: getUniqueValues('date'),
    category: getUniqueValues('category'),
    // ...
  }
}, [bills])
```

### 13.3 状态持久化
```typescript
// 本地存储
useEffect(() => {
  const savedFilters = localStorage.getItem('billFilters')
  if (savedFilters) {
    setColumnFilters(JSON.parse(savedFilters))
  }
}, [])

useEffect(() => {
  localStorage.setItem('billFilters', JSON.stringify(columnFilters))
}, [columnFilters])

// URL 参数同步
const syncWithURL = () => {
  const params = new URLSearchParams(window.location.search)
  if (params.has('date')) {
    setColumnFilters(prev => ({
      ...prev,
      date: params.get('date')!.split(',')
    }))
  }
}

useEffect(syncWithURL, [])
```

## 14. 总结

### 14.1 设计原则
1. **Excel 体验**：熟悉的筛选和排序交互
2. **即时反馈**：所有操作都有视觉反馈
3. **清晰层次**：信息分组明确，优先级分明
4. **零学习成本**：用户无需文档即可上手
5. **性能优先**：大数据量也能流畅操作

### 14.2 关键指标
- **筛选响应时间**：< 100ms
- **排序响应时间**：< 50ms
- **弹窗打开时间**：< 200ms
- **支持数据量**：10,000+ 条记录
- **可访问性**：WCAG 2.1 AA 标准

### 14.3 后续优化方向
1. 添加列宽可拖拽调整
2. 添加高级筛选（金额范围、日期范围）

---

**文档版本**：1.0
**创建时间**：2026-04-14
**状态**：已完成
**维护者**：财务分析系统开发团队
