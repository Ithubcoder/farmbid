
$base = 'http://localhost:8080/api'
$ct   = @{'Content-Type' = 'application/json'}
$pass = 0
$fail = 0

function Test-Api {
    param($label, $method, $url, $body, $headers, $expectedStatus)
    Write-Host "`n=== $label ===" -ForegroundColor Cyan
    try {
        if ($body) {
            $r = Invoke-WebRequest -Uri $url -Method $method -Headers $headers -Body $body -ErrorAction Stop
        } else {
            $r = Invoke-WebRequest -Uri $url -Method $method -Headers $headers -ErrorAction Stop
        }
        if ($r.StatusCode -eq $expectedStatus) {
            Write-Host "PASS [HTTP $($r.StatusCode)]" -ForegroundColor Green
            Write-Host $r.Content
            $script:pass++
            return ($r.Content | ConvertFrom-Json)
        } else {
            Write-Host "FAIL - expected $expectedStatus got $($r.StatusCode)" -ForegroundColor Red
            $script:fail++
            return $null
        }
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        $errBody = ""
        try { $errBody = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream()).ReadToEnd() } catch {}
        Write-Host "FAIL [HTTP $statusCode] $errBody" -ForegroundColor Red
        $script:fail++
        return $null
    }
}

# -------------------------------------------------------------------
# 1. Register FARMER
# -------------------------------------------------------------------
$farmerReg = Test-Api `
    "TEST 1: POST /api/auth/register (FARMER) -> 201" `
    "POST" "$base/auth/register" `
    '{"name":"Test Farmer","email":"farmer_verify@test.com","password":"password123","role":"FARMER"}' `
    $ct 201

# -------------------------------------------------------------------
# 2. Login FARMER -> JWT
# -------------------------------------------------------------------
$farmerLogin = Test-Api `
    "TEST 2: POST /api/auth/login (FARMER) -> 200 + JWT" `
    "POST" "$base/auth/login" `
    '{"email":"farmer_verify@test.com","password":"password123"}' `
    $ct 200

$farmerToken = $farmerLogin.token
if ($farmerToken) {
    Write-Host "JWT received: $($farmerToken.Substring(0,[Math]::Min(40,$farmerToken.Length)))..." -ForegroundColor Yellow
} else {
    Write-Host "WARNING: No token in response!" -ForegroundColor Yellow
}

# -------------------------------------------------------------------
# 3. POST /api/crops (FARMER token) -> 201
# -------------------------------------------------------------------
$farmerAuthHeader = @{
    'Content-Type'  = 'application/json'
    'Authorization' = "Bearer $farmerToken"
}
$auctionStart = (Get-Date).AddHours(1).ToString("yyyy-MM-ddTHH:mm:ss")
$auctionEnd   = (Get-Date).AddHours(25).ToString("yyyy-MM-ddTHH:mm:ss")
$cropBody = "{`"name`":`"Test Wheat`",`"description`":`"Premium wheat 50kg`",`"quantity`":50.0,`"unit`":`"KG`",`"basePrice`":1500.00,`"auctionStartTime`":`"$auctionStart`",`"auctionEndTime`":`"$auctionEnd`"}"

$cropResp = Test-Api `
    "TEST 3: POST /api/crops (FARMER token) -> 201" `
    "POST" "$base/crops" `
    $cropBody $farmerAuthHeader 201

$cropId = $cropResp.id
Write-Host "Crop ID: $cropId" -ForegroundColor Yellow

# -------------------------------------------------------------------
# 4. Register + Login ADMIN, then approve crop -> 200
# -------------------------------------------------------------------
Write-Host "`n=== Logging in ADMIN ===" -ForegroundColor Cyan
$adminLogin = Test-Api `
    "Admin Login" `
    "POST" "$base/auth/login" `
    '{"email":"admin@farmerbidding.com","password":"admin123"}' `
    $ct 200

$adminToken = $adminLogin.token
$adminHeader = @{
    'Content-Type'  = 'application/json'
    'Authorization' = "Bearer $adminToken"
}

$approveResp = Test-Api `
    "TEST 4: PUT /api/admin/crops/$cropId/approve (ADMIN token) -> 200" `
    "PUT" "$base/admin/crops/$cropId/approve" `
    '{}' $adminHeader 200

$auctionId = $approveResp.id
Write-Host "Auction ID: $auctionId" -ForegroundColor Yellow

# -------------------------------------------------------------------
# 5. Register BIDDER, login, POST /api/bids -> 201
# -------------------------------------------------------------------
Test-Api `
    "Register BIDDER" `
    "POST" "$base/auth/register" `
    '{"name":"Test Bidder","email":"bidder_verify@test.com","password":"password123","role":"BIDDER"}' `
    $ct 201 | Out-Null

$bidderLogin = Test-Api `
    "Login BIDDER" `
    "POST" "$base/auth/login" `
    '{"email":"bidder_verify@test.com","password":"password123"}' `
    $ct 200

$bidderToken = $bidderLogin.token
$bidderHeader = @{
    'Content-Type'  = 'application/json'
    'Authorization' = "Bearer $bidderToken"
}

$bidBody = "{`"auctionId`":$auctionId,`"amount`":2000.00}"
$bidResp = Test-Api `
    "TEST 5: POST /api/bids (BIDDER token) -> 201" `
    "POST" "$base/bids" `
    $bidBody $bidderHeader 201

# -------------------------------------------------------------------
# 6. GET /api/auctions/{id} -> verify highest bid
# -------------------------------------------------------------------
$auctionResp = Test-Api `
    "TEST 6: GET /api/auctions/$auctionId -> highest bid" `
    "GET" "$base/auctions/$auctionId" `
    $null $ct 200

Write-Host "`nAuction highest bid: $($auctionResp.highestBid)" -ForegroundColor Yellow

# -------------------------------------------------------------------
# Summary
# -------------------------------------------------------------------
Write-Host "`n======================================" -ForegroundColor White
Write-Host "RESULTS: $pass PASSED | $fail FAILED" -ForegroundColor $(if ($fail -eq 0) { 'Green' } else { 'Red' })
Write-Host "======================================" -ForegroundColor White
