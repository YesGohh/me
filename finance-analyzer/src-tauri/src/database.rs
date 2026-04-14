use rusqlite::{Connection, Result, params};
use std::path::PathBuf;
use once_cell::sync::OnceCell;
use std::sync::Mutex;
use serde::{Deserialize, Serialize};

static DB: OnceCell<Mutex<Connection>> = OnceCell::new();

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Bill {
    pub id: i64,
    pub date: String,
    pub amount: f64,
    pub category: String,
    #[serde(rename = "type")]
    pub bill_type: String,
    pub source: String,
    pub description: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateBill {
    pub date: String,
    pub amount: f64,
    pub category: String,
    #[serde(rename = "type")]
    pub bill_type: String,
    pub source: String,
    pub description: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateBill {
    pub id: i64,
    pub date: String,
    pub amount: f64,
    pub category: String,
    #[serde(rename = "type")]
    pub bill_type: String,
    pub source: String,
    pub description: String,
}

pub fn init_database(app_data_dir: PathBuf) -> Result<()> {
    std::fs::create_dir_all(&app_data_dir).ok();
    let db_path = app_data_dir.join("finance.db");

    let conn = Connection::open(&db_path)?;

    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS bills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
            source TEXT NOT NULL,
            description TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
            icon TEXT,
            color TEXT,
            parent_id INTEGER REFERENCES categories(id),
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS analysis_cache (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            analysis_type TEXT NOT NULL,
            period TEXT NOT NULL,
            result TEXT NOT NULL,
            generated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT NOT NULL UNIQUE,
            value TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(date);
        CREATE INDEX IF NOT EXISTS idx_bills_category ON bills(category);
        CREATE INDEX IF NOT EXISTS idx_bills_type ON bills(type);
        "
    )?;

    DB.set(Mutex::new(conn))
        .map_err(|_| rusqlite::Error::InvalidQuery)?;

    log::info!("Database initialized at {:?}", db_path);
    Ok(())
}

pub fn get_connection() -> &'static Mutex<Connection> {
    DB.get().expect("Database not initialized")
}

// Bills CRUD operations
pub fn create_bill(bill: CreateBill) -> Result<Bill> {
    let conn = get_connection().lock().unwrap();
    
    conn.execute(
        "INSERT INTO bills (date, amount, category, type, source, description) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![bill.date, bill.amount, bill.category, bill.bill_type, bill.source, bill.description],
    )?;
    
    let id = conn.last_insert_rowid();
    
    let mut stmt = conn.prepare("SELECT id, date, amount, category, type, source, description, created_at FROM bills WHERE id = ?1")?;
    let created_bill = stmt.query_row([id], |row| {
        Ok(Bill {
            id: row.get(0)?,
            date: row.get(1)?,
            amount: row.get(2)?,
            category: row.get(3)?,
            bill_type: row.get(4)?,
            source: row.get(5)?,
            description: row.get(6)?,
            created_at: row.get(7)?,
        })
    })?;
    
    Ok(created_bill)
}

pub fn get_all_bills() -> Result<Vec<Bill>> {
    let conn = get_connection().lock().unwrap();
    
    let mut stmt = conn.prepare("SELECT id, date, amount, category, type, source, description, created_at FROM bills ORDER BY date DESC")?;
    let bills = stmt.query_map([], |row| {
        Ok(Bill {
            id: row.get(0)?,
            date: row.get(1)?,
            amount: row.get(2)?,
            category: row.get(3)?,
            bill_type: row.get(4)?,
            source: row.get(5)?,
            description: row.get(6)?,
            created_at: row.get(7)?,
        })
    })?.collect::<Result<Vec<_>>>()?;
    
    Ok(bills)
}

pub fn get_bill_by_id(id: i64) -> Result<Option<Bill>> {
    let conn = get_connection().lock().unwrap();
    
    let mut stmt = conn.prepare("SELECT id, date, amount, category, type, source, description, created_at FROM bills WHERE id = ?1")?;
    let bill = stmt.query_row([id], |row| {
        Ok(Bill {
            id: row.get(0)?,
            date: row.get(1)?,
            amount: row.get(2)?,
            category: row.get(3)?,
            bill_type: row.get(4)?,
            source: row.get(5)?,
            description: row.get(6)?,
            created_at: row.get(7)?,
        })
    }).ok();
    
    Ok(bill)
}

pub fn update_bill(bill: UpdateBill) -> Result<Option<Bill>> {
    let conn = get_connection().lock().unwrap();
    
    conn.execute(
        "UPDATE bills SET date = ?1, amount = ?2, category = ?3, type = ?4, source = ?5, description = ?6 WHERE id = ?7",
        params![bill.date, bill.amount, bill.category, bill.bill_type, bill.source, bill.description, bill.id],
    )?;
    
    drop(conn);
    get_bill_by_id(bill.id)
}

pub fn delete_bill(id: i64) -> Result<bool> {
    let conn = get_connection().lock().unwrap();
    
    let rows_affected = conn.execute("DELETE FROM bills WHERE id = ?1", [id])?;
    Ok(rows_affected > 0)
}

pub fn delete_all_bills() -> Result<usize> {
    let conn = get_connection().lock().unwrap();
    let count = conn.execute("DELETE FROM bills", [])?;
    Ok(count)
}

// Statistics
#[derive(Debug, Serialize, Deserialize)]
pub struct BillStats {
    pub total_count: i64,
    pub total_income: f64,
    pub total_expense: f64,
    pub balance: f64,
}

pub fn get_bill_stats() -> Result<BillStats> {
    let conn = get_connection().lock().unwrap();
    
    let total_count: i64 = conn.query_row("SELECT COUNT(*) FROM bills", [], |row| row.get(0))?;
    
    let total_income: f64 = conn.query_row(
        "SELECT COALESCE(SUM(amount), 0) FROM bills WHERE type = 'income'",
        [],
        |row| row.get(0)
    )?;
    
    let total_expense: f64 = conn.query_row(
        "SELECT COALESCE(SUM(amount), 0) FROM bills WHERE type = 'expense'",
        [],
        |row| row.get(0)
    )?;
    
    Ok(BillStats {
        total_count,
        total_income,
        total_expense,
        balance: total_income - total_expense,
    })
}

// Bulk insert bills
pub fn import_bills(bills: Vec<CreateBill>) -> Result<usize> {
    let conn = get_connection().lock().unwrap();
    let count = bills.len();
    
    let tx = conn.unchecked_transaction()?;
    
    for bill in bills {
        tx.execute(
            "INSERT INTO bills (date, amount, category, type, source, description) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![bill.date, bill.amount, bill.category, bill.bill_type, bill.source, bill.description],
        )?;
    }
    
    tx.commit()?;
    Ok(count)
}

// Initialize with sample data
pub fn init_sample_data() -> Result<()> {
    let conn = get_connection().lock().unwrap();
    
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM bills", [], |row| row.get(0))?;
    
    if count == 0 {
        let sample_bills = vec![
            ("2024-01-15", 2580.0, "工资", "income", "manual", "1月份工资"),
            ("2024-01-16", 45.5, "餐饮", "expense", "alipay", "午餐"),
            ("2024-01-16", 120.0, "交通", "expense", "wechat", "打车"),
            ("2024-01-17", 299.0, "购物", "expense", "alipay", "网购衣服"),
            ("2024-01-18", 88.0, "娱乐", "expense", "wechat", "电影票两张"),
            ("2024-01-19", 56.8, "餐饮", "expense", "alipay", "下午茶"),
            ("2024-01-20", 1500.0, "投资", "income", "manual", "基金收益"),
            ("2024-01-21", 320.0, "购物", "expense", "alipay", "日用品"),
            ("2024-01-22", 89.0, "交通", "expense", "wechat", "地铁月卡"),
            ("2024-01-23", 200.0, "医疗", "expense", "alipay", "买药"),
            ("2024-01-24", 68.0, "餐饮", "expense", "wechat", "晚餐"),
            ("2024-01-25", 500.0, "教育", "expense", "alipay", "在线课程"),
            ("2024-01-26", 1200.0, "购物", "expense", "alipay", "电子产品"),
            ("2024-01-27", 35.0, "餐饮", "expense", "wechat", "早餐"),
            ("2024-01-28", 300.0, "礼金", "income", "manual", "朋友还款"),
        ];
        
        for bill in sample_bills {
            conn.execute(
                "INSERT INTO bills (date, amount, category, type, source, description) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![bill.0, bill.1, bill.2, bill.3, bill.4, bill.5],
            )?;
        }
        
        log::info!("Sample data initialized");
    }
    
    Ok(())
}

// Category statistics
#[derive(Debug, Serialize, Deserialize)]
pub struct CategoryStats {
    pub category: String,
    pub total_amount: f64,
    pub count: i64,
    pub percentage: f64,
}

pub fn get_category_stats(bill_type: &str) -> Result<Vec<CategoryStats>> {
    let conn = get_connection().lock().unwrap();
    
    let total: f64 = conn.query_row(
        "SELECT COALESCE(SUM(amount), 0) FROM bills WHERE type = ?1",
        [bill_type],
        |row| row.get(0)
    )?;
    
    let mut stmt = conn.prepare(
        "SELECT category, SUM(amount), COUNT(*) FROM bills WHERE type = ?1 GROUP BY category ORDER BY SUM(amount) DESC"
    )?;
    
    let categories = stmt.query_map([bill_type], |row| {
        let amount: f64 = row.get(1)?;
        let percentage = if total > 0.0 { (amount / total) * 100.0 } else { 0.0 };
        Ok(CategoryStats {
            category: row.get(0)?,
            total_amount: amount,
            count: row.get(2)?,
            percentage: (percentage * 100.0).round() / 100.0,
        })
    })?.collect::<Result<Vec<_>>>()?;
    
    Ok(categories)
}

// Monthly statistics
#[derive(Debug, Serialize, Deserialize)]
pub struct MonthlyStats {
    pub month: String,
    pub income: f64,
    pub expense: f64,
    pub balance: f64,
}

pub fn get_monthly_stats() -> Result<Vec<MonthlyStats>> {
    let conn = get_connection().lock().unwrap();
    
    let mut stmt = conn.prepare(
        "SELECT 
            strftime('%Y-%m', date) as month,
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
        FROM bills 
        GROUP BY strftime('%Y-%m', date) 
        ORDER BY month DESC
        LIMIT 12"
    )?;
    
    let stats = stmt.query_map([], |row| {
        let income: f64 = row.get(1)?;
        let expense: f64 = row.get(2)?;
        Ok(MonthlyStats {
            month: row.get(0)?,
            income,
            expense,
            balance: income - expense,
        })
    })?.collect::<Result<Vec<_>>>()?;
    
    Ok(stats)
}

// Export bills to CSV
pub fn export_bills_to_csv() -> Result<String> {
    let bills = get_all_bills()?;
    
    let mut csv = String::from("ID,日期,金额,类型,分类,来源,描述,创建时间\n");
    
    for bill in bills {
        let line = format!(
            "{},{},{:.2},{},{},{},{},{}\n",
            bill.id,
            bill.date,
            bill.amount,
            bill.bill_type,
            bill.category,
            bill.source,
            bill.description.replace(",", ";"),
            bill.created_at
        );
        csv.push_str(&line);
    }
    
    Ok(csv)
}

// Backup database
pub fn backup_database(backup_path: &str) -> Result<()> {
    let conn = get_connection().lock().unwrap();
    
    let backup_sql = format!(
        "VACUUM INTO '{}'",
        backup_path.replace("'", "''")
    );
    
    conn.execute_batch(&backup_sql)?;
    
    Ok(())
}
