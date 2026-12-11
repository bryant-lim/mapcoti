// Single list of stored fields, shared by the registration API and the admin pages.
export const FIELDS = {
  first_name: 'First Name',
  last_name: 'Last Name',
  chinese_name: 'Chinese Full Name',
  nric_passport: 'NRIC / Passport No',
  email: 'Email',
  mobile: 'Mobile',
  address: 'Address',
  district_state: 'District / State',
  birth_date: 'Birth Date',
  place_of_birth: 'Place of Birth',
  position: 'Position',
  gender: 'Gender',
  religion: 'Religion',
  race: 'Race',
  occupation: 'Occupation',
  education_level: 'Education Level',
  marital_status: 'Marital Status',
  company_name: 'Company Name',
  company_registration_no: 'Company Registration Number',
  company_registration_date: 'Company Registration Date',
  company_contact_number: 'Company Contact Number',
  company_address: 'Company Address',
  no_of_employee: 'No. of Employee',
  nature_of_business: 'Nature of Business',
  annual_turnover: 'Annual Turnover',
  paid_up_capital: 'Paid-Up Capital',
  company_email_address: 'Company Email Address',
  company_website: 'Company Website',
  membership_category: 'Membership Category',
};

export const REQUIRED = ['first_name', 'last_name', 'nric_passport', 'email', 'mobile', 'membership_category'];

export const CATEGORIES = [
  'INDIVIDUAL YEARLY MEMBERSHIP (RM100.00)',
  'INDIVIDUAL LIFETIME MEMBERSHIP (RM300.00)',
  'CORPORATE YEARLY MEMBERSHIP (RM500.00)',
  'CORPORATE LIFETIME MEMBERSHIP (RM1,000.00)',
];
