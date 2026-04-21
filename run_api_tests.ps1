# ===================================================
# Farmer Crop Bidding System - API Verification Tests
# ===================================================
$base  = "http://localhost:8080/api"
$ct    = "Content-Type: application/json"
$pass  = 0
$fail  = 0
$total = 6

function Write-Result($label, $status, $expectedStatus, $extra = "") {
    if ($status -eq $expectedStatus) {
        Write-Host "  [PASS] $label --> HTTP $status $extra" -ForegroundColor Green
        $script:pass++
    } else {
        Write-Host "  [FAIL] $label --> Got HTTP $status (expected $expectedStatus) $extra" -ForegroundColor Red
        $script:fail++
    }
}

Write-Host "`n============================================" -ForegroundColor White
Write-Host "  FARMER CROP BIDDING - API TESTS" -ForegroundColor White
Write-Host "============================================`n" -ForegroundColor White

# --------------------------------------------------
# TEST 1: POST /api/auth/register (FARMER) -> 201
# --------------------------------------------------
Write-Host "TEST 1: POST /api/auth/register (FARMER)" -ForegroundColor Cyan
$r1 = curl.exe -s -o "test_bodies\out_t1.json" -w "%{http_code}" `
    -X POST "$base/auth/register" -H $ct `
    --data-binary "@test_bodies/farmer_login.json" 2>$null

# farmer_login.json only has email/password; use a fresh unique farmer
$fresh = @{ name="FarmTest$(Get-Random -Maximum 9999)"; email="farmtest$(Get-Random -Maximum 9999)@test.com"; password="password123"; role="FARMER" } | ConvertTo-Json -Compress
$fresh | Out-File "test_bodies\fresh_farmer.json" -Encoding utf8 -NoNewline
$r1 = curl.exe -s -o "test_bodies\out_t1.json" -w "%{http_code}" `
    -X POST "$base/auth/register" -H $ct `
    --data-binary "@test_bodies/fresh_farmer.json"
$t1resp = Get-Content "test_bodies\out_t1.json" -Raw | ConvertFrom-Json
$t1Email = $t1resp.email
$t1Pass = "password123"
Write-Host "  Response: email=$t1Email, userId=$($t1resp.userId), role=$($t1resp.role)"
Write-Result "POST /api/auth/register (FARMER)" $r1 "201"

# --------------------------------------------------
# TEST 2: POST /api/auth/login -> 200 + JWT
# --------------------------------------------------
Write-Host "`nTEST 2: POST /api/auth/login (FARMER)" -ForegroundColor Cyan
$loginBody = @{ email=$t1Email; password=$t1Pass } | ConvertTo-Json -Compress
$loginBody | Out-File "test_bodies\fresh_login.json" -Encoding utf8 -NoNewline
$r2 = curl.exe -s -o "test_bodies\out_t2.json" -w "%{http_code}" `
    -X POST "$base/auth/login" -H $ct `
    --data-binary "@test_bodies/fresh_login.json"
$t2resp = Get-Content "test_bodies\out_t2.json" -Raw | ConvertFrom-Json
$farmerToken = $t2resp.token
Write-Host "  JWT (first 50): $($farmerToken.Substring(0, [Math]::Min(50,$farmerToken.Length)))..."
Write-Result "POST /api/auth/login -> 200 + JWT" $r2 "200" "(token=$(if($farmerToken){'present'}else{'MISSING'}))"

# --------------------------------------------------
# TEST 3: POST /api/crops (FARMER token) -> 201
# --------------------------------------------------
Write-Host "`nTEST 3: POST /api/crops (FARMER token)" -ForegroundColor Cyan
$startTime = (Get-Date).AddHours(1).ToString("yyyy-MM-ddTHH:mm:ss")
$endTime   = (Get-Date).AddHours(25).ToString("yyyy-MM-ddTHH:mm:ss")
$cropBody = @{
    name             = "Organic Wheat Premium"
    description      = "50kg batch fresh harvest"
    quantity         = 50.0
    unit             = "KG"
    basePrice        = 1500.00
    auctionStartTime = $startTime
    auctionEndTime   = $endTime
} | ConvertTo-Json -Compress
$cropBody | Out-File "test_bodies\crop_t3.json" -Encoding utf8 -NoNewline
$r3 = curl.exe -s -o "test_bodies\out_t3.json" -w "%{http_code}" `
    -X POST "$base/crops" -H $ct -H "Authorization: Bearer $farmerToken" `
    --data-binary "@test_bodies/crop_t3.json"
$t3resp = Get-Content "test_bodies\out_t3.json" -Raw | ConvertFrom-Json
$cropId = $t3resp.id
Write-Host "  Crop created: id=$cropId, name=$($t3resp.name), status=$($t3resp.status)"
Write-Result "POST /api/crops (FARMER token)" $r3 "201" "(cropId=$cropId, status=$($t3resp.status))"

# --------------------------------------------------
# TEST 4: PUT /api/admin/crops/{id}/approve -> 200
# --------------------------------------------------
Write-Host "`nTEST 4: PUT /api/admin/crops/$cropId/approve (ADMIN token)" -ForegroundColor Cyan
$r_adminLogin = curl.exe -s -o "test_bodies\out_admin.json" -w "%{http_code}" `
    -X POST "$base/auth/login" -H $ct `
    --data-binary "@test_bodies/admin_login.json"
$adminResp  = Get-Content "test_bodies\out_admin.json" -Raw | ConvertFrom-Json
$adminToken = $adminResp.token
Write-Host "  Admin login HTTP=$r_adminLogin, token=$(if($adminToken){'OK'}else{'MISSING - check admin credentials!'})"
if (-not $adminToken) {
    Write-Host "  Admin body: $(Get-Content 'test_bodies\out_admin.json' -Raw)" -ForegroundColor Yellow
}
"{}" | Out-File "test_bodies\empty.json" -Encoding utf8 -NoNewline
$r4 = curl.exe -s -o "test_bodies\out_t4.json" -w "%{http_code}" `
    -X PUT "$base/admin/crops/$cropId/approve" `
    -H $ct -H "Authorization: Bearer $adminToken" `
    --data-binary "@test_bodies/empty.json"
$t4resp    = Get-Content "test_bodies\out_t4.json" -Raw
$auctionId = ($t4resp | ConvertFrom-Json).id
Write-Host "  Auction created: id=$auctionId"
Write-Host "  Raw: $($t4resp.Substring(0,[Math]::Min(200,$t4resp.Length)))"
Write-Result "PUT /api/admin/crops/$cropId/approve (ADMIN)" $r4 "200" "(auctionId=$auctionId)"

# --------------------------------------------------
# TEST 5: POST /api/bids (BIDDER token) -> 201
# --------------------------------------------------
Write-Host "`nTEST 5: POST /api/bids (BIDDER token)" -ForegroundColor Cyan
$freshBidder = @{ name="BidTest$(Get-Random -Maximum 9999)"; email="bidtest$(Get-Random -Maximum 9999)@test.com"; password="password123"; role="BIDDER" } | ConvertTo-Json -Compress
$freshBidder | Out-File "test_bodies\fresh_bidder.json" -Encoding utf8 -NoNewline
curl.exe -s -o NUL -X POST "$base/auth/register" -H $ct --data-binary "@test_bodies/fresh_bidder.json" | Out-Null
$bidderCreds = $freshBidder | ConvertFrom-Json
$bidderLoginBody = @{ email=$bidderCreds.email; password="password123" } | ConvertTo-Json -Compress
$bidderLoginBody | Out-File "test_bodies\bidder_login_fresh.json" -Encoding utf8 -NoNewline
$r_bidderLogin = curl.exe -s -o "test_bodies\out_bidder.json" -w "%{http_code}" `
    -X POST "$base/auth/login" -H $ct `
    --data-binary "@test_bodies/bidder_login_fresh.json"
$bidderResp  = Get-Content "test_bodies\out_bidder.json" -Raw | ConvertFrom-Json
$bidderToken = $bidderResp.token
Write-Host "  Bidder login HTTP=$r_bidderLogin, token=$(if($bidderToken){'OK'}else{'MISSING'})"
$bidBody = @{ auctionId=$auctionId; amount=2000.00 } | ConvertTo-Json -Compress
$bidBody | Out-File "test_bodies\bid_t5.json" -Encoding utf8 -NoNewline
$r5 = curl.exe -s -o "test_bodies\out_t5.json" -w "%{http_code}" `
    -X POST "$base/bids" -H $ct -H "Authorization: Bearer $bidderToken" `
    --data-binary "@test_bodies/bid_t5.json"
$t5resp = Get-Content "test_bodies\out_t5.json" -Raw
Write-Host "  Bid response: $($t5resp.Substring(0,[Math]::Min(200,$t5resp.Length)))"
Write-Result "POST /api/bids (BIDDER token)" $r5 "201"

# --------------------------------------------------
# TEST 6: GET /api/auctions/{id} -> correct highest bid
# --------------------------------------------------
Write-Host "`nTEST 6: GET /api/auctions/$auctionId" -ForegroundColor Cyan
$r6 = curl.exe -s -o "test_bodies\out_t6.json" -w "%{http_code}" `
    "$base/auctions/$auctionId"
$t6resp     = Get-Content "test_bodies\out_t6.json" -Raw | ConvertFrom-Json
$highestBid = $t6resp.currentHighestBid
Write-Host "  Auction id=$($t6resp.id), currentHighestBid=$highestBid, status=$($t6resp.status)"
$bidCorrect  = $highestBid -eq 2000
Write-Result "GET /api/auctions/$auctionId (currentHighestBid=2000)" $r6 "200" "(currentHighestBid=$highestBid, correct=$(if($bidCorrect){'YES'}else{'NO - expected 2000'}))"
if (-not $bidCorrect -and $r6 -eq "200") {
    Write-Host ('  [WARN] Highest bid mismatch - got ' + $highestBid + ', expected 2000') -ForegroundColor Yellow
    $script:pass--; $script:fail++
}

# --------------------------------------------------
# Final Summary
# --------------------------------------------------
$sc = if ($fail -eq 0) { 'Green' } else { 'Yellow' }
$summary = '  RESULTS: ' + $pass + '/' + $total + ' PASSED | ' + $fail + ' FAILED'
Write-Host ''
Write-Host '============================================' -ForegroundColor White
Write-Host $summary -ForegroundColor $sc
Write-Host '============================================' -ForegroundColor White
Write-Host ''
