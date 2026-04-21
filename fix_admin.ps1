# Register a temp admin to get a valid BCrypt hash of 'admin123', then update real admin
$ct = "Content-Type: application/json"

# 1. Register temp user with password admin123
$tempBody = '{"name":"TempAdmin","email":"tempadmin_hash@test.com","password":"admin123","role":"FARMER"}'
$tempBody | Out-File "test_bodies\temp_admin.json" -Encoding ascii -NoNewline

curl.exe -s -o "test_bodies\temp_admin_resp.json" -X POST "http://localhost:8080/api/auth/register" -H $ct --data-binary "@test_bodies/temp_admin.json"

# 2. Get the hashed password from DB
$hashResult = mysql -u root "-pmysql@mr" farmer_bidding_db -e "SELECT password FROM users WHERE email='tempadmin_hash@test.com';" 2>$null
Write-Host "Hash lines: $hashResult"
$hash = ($hashResult | Select-String '^\$2a').ToString().Trim()
Write-Host "BCrypt hash of admin123: $hash"

# 3. Update real admin password
if ($hash) {
    mysql -u root "-pmysql@mr" farmer_bidding_db -e "UPDATE users SET password='$hash' WHERE email='admin@farmbid.com';" 2>$null
    Write-Host "Admin password updated successfully."
    
    # 4. Test admin login
    '{"email":"admin@farmbid.com","password":"admin123"}' | Out-File "test_bodies\admin_login.json" -Encoding ascii -NoNewline
    $loginTest = curl.exe -s -w "`n---HTTP:%{http_code}---" -X POST "http://localhost:8080/api/auth/login" -H $ct --data-binary "@test_bodies/admin_login.json"
    Write-Host "Admin login test: $loginTest"
} else {
    Write-Host "ERROR: Could not retrieve hash from DB"
}

# Cleanup temp user
mysql -u root "-pmysql@mr" farmer_bidding_db -e "DELETE FROM users WHERE email='tempadmin_hash@test.com';" 2>$null
