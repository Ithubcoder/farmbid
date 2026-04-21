INSERT INTO users (name, email, password, role, created_at)
VALUES (
  'Admin',
  'admin@farmbid.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHHG',
  'ADMIN',
  NOW()
) ON DUPLICATE KEY UPDATE id=id;
