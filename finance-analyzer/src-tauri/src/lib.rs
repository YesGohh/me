use tauri::Manager;
use database::{Bill, CreateBill, UpdateBill, BillStats, CategoryStats, MonthlyStats};

mod database;

#[tauri::command]
fn get_bills() -> Result<Vec<Bill>, String> {
    database::get_all_bills().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_bill(bill: CreateBill) -> Result<Bill, String> {
    database::create_bill(bill).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_bill(id: i64) -> Result<Option<Bill>, String> {
    database::get_bill_by_id(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_bill(bill: UpdateBill) -> Result<Option<Bill>, String> {
    database::update_bill(bill).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_bill(id: i64) -> Result<bool, String> {
    database::delete_bill(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_all_bills() -> Result<usize, String> {
    database::delete_all_bills().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_bill_stats() -> Result<BillStats, String> {
    database::get_bill_stats().map_err(|e| e.to_string())
}

#[tauri::command]
fn import_bills(bills: Vec<CreateBill>) -> Result<usize, String> {
    database::import_bills(bills).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_category_stats(bill_type: String) -> Result<Vec<CategoryStats>, String> {
    database::get_category_stats(&bill_type).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_monthly_stats() -> Result<Vec<MonthlyStats>, String> {
    database::get_monthly_stats().map_err(|e| e.to_string())
}

#[tauri::command]
fn export_bills_csv() -> Result<String, String> {
    database::export_bills_to_csv().map_err(|e| e.to_string())
}

#[tauri::command]
fn backup_data(backup_path: String) -> Result<String, String> {
    database::backup_database(&backup_path).map_err(|e| e.to_string())?;
    Ok("Backup completed".to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      let app_data_dir = app.path().app_data_dir().expect("Failed to get app data dir");
      database::init_database(app_data_dir).expect("Failed to initialize database");
      
      database::init_sample_data().expect("Failed to initialize sample data");

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
        get_bills,
        create_bill,
        get_bill,
        update_bill,
        delete_bill,
        delete_all_bills,
        get_bill_stats,
        import_bills,
        get_category_stats,
        get_monthly_stats,
        export_bills_csv,
        backup_data
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
