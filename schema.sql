CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  first_name TEXT, last_name TEXT, chinese_name TEXT, nric_passport TEXT, email TEXT, mobile TEXT,
  address TEXT, district_state TEXT, birth_date TEXT, place_of_birth TEXT, position TEXT, gender TEXT,
  religion TEXT, race TEXT, occupation TEXT, education_level TEXT, marital_status TEXT,
  company_name TEXT, company_registration_no TEXT, company_registration_date TEXT,
  company_contact_number TEXT, company_address TEXT, no_of_employee TEXT, nature_of_business TEXT,
  annual_turnover TEXT, paid_up_capital TEXT, company_email_address TEXT, company_website TEXT,
  membership_category TEXT
);

CREATE TABLE IF NOT EXISTS receipts (
  reference TEXT PRIMARY KEY REFERENCES members(reference),
  content_type TEXT NOT NULL,
  data BLOB NOT NULL
);
