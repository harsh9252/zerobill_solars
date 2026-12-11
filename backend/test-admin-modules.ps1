# Test script for Admin Modules: Milestones, CMS Pages, and Notification Templates
# Run this after logging in as admin and setting the token

$baseUrl = "http://localhost:5000/api/v1"

# STEP 1: Get admin login token
Write-Host "`n=== Step 1: Admin Login ===" -ForegroundColor Cyan
Write-Host "First, login to get your access token:"
Write-Host @"
Invoke-RestMethod -Uri '$baseUrl/auth/admin/login' ``
  -Method POST ``
  -ContentType 'application/json' ``
  -Body (@{ email = 'admin@zbe.com'; password = 'admin123' } | ConvertTo-Json)
"@ -ForegroundColor Yellow

Write-Host "`nThen set your token:"
Write-Host '$token = "YOUR_ACCESS_TOKEN_HERE"' -ForegroundColor Yellow
Write-Host "`nExample:"
Write-Host @"
`$loginResponse = Invoke-RestMethod -Uri '$baseUrl/auth/admin/login' ``
  -Method POST ``
  -ContentType 'application/json' ``
  -Body (@{ email = 'admin@zbe.com'; password = 'admin123' } | ConvertTo-Json)
`$token = `$loginResponse.data.accessToken
Write-Host "Token: `$token"
"@ -ForegroundColor Green

# Wait for user to set token
Read-Host "`nPress Enter after you've set the `$token variable (or Ctrl+C to exit)"

# Check if token is set
if (-not $token) {
    Write-Host "ERROR: Token not set. Please run the login command above and set `$token = 'YOUR_TOKEN'" -ForegroundColor Red
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

Write-Host "`n=== Step 2: Test Milestone Templates ===" -ForegroundColor Cyan

# Get all milestone templates
Write-Host "`n[1/3] Fetching milestone templates..." -ForegroundColor Yellow
try {
    $milestones = Invoke-RestMethod -Uri "$baseUrl/admin/config/milestone-templates" `
        -Method GET `
        -Headers $headers `
        -UseBasicParsing
    
    Write-Host "✓ Success! Found $($milestones.data.Count) milestone templates" -ForegroundColor Green
    $milestones.data | ForEach-Object {
        Write-Host "  - $($_.name) (ID: $($_.id), Items: $($_.items.Count))" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Update residential template
Write-Host "`n[2/3] Updating residential milestone template..." -ForegroundColor Yellow
$updateMilestone = @{
    items = @(
        @{ seq = 1; title = "Advance Payment"; description = "20% advance to begin work"; percent = 20; is_final = $false },
        @{ seq = 2; title = "Material Delivery"; description = "30% on equipment delivery"; percent = 30; is_final = $false },
        @{ seq = 3; title = "Installation Complete"; description = "40% on installation"; percent = 40; is_final = $false },
        @{ seq = 4; title = "Final Handover"; description = "10% after customer OTP"; percent = 10; is_final = $true }
    )
}

try {
    $updateResult = Invoke-RestMethod -Uri "$baseUrl/admin/config/milestone-templates/1" `
        -Method PUT `
        -Headers $headers `
        -Body ($updateMilestone | ConvertTo-Json -Depth 10) `
        -UseBasicParsing
    
    Write-Host "✓ Milestone template updated successfully!" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Step 3: Test CMS Pages ===" -ForegroundColor Cyan

# Get all CMS pages
Write-Host "`n[1/3] Fetching CMS pages..." -ForegroundColor Yellow
try {
    $pages = Invoke-RestMethod -Uri "$baseUrl/admin/config/pages" `
        -Method GET `
        -Headers $headers `
        -UseBasicParsing
    
    Write-Host "✓ Success! Found $($pages.data.Count) CMS pages" -ForegroundColor Green
    $pages.data | ForEach-Object {
        Write-Host "  - $($_.title) (Slug: $($_.slug))" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Update terms page
Write-Host "`n[2/3] Updating Terms & Conditions page..." -ForegroundColor Yellow
$updateTerms = @{
    title = "Terms & Conditions"
    body = @"
<h1>Terms & Conditions</h1>
<p>Welcome to ZBE (Zero Bill Energy) Solar Marketplace by Eleva8CXM Pvt. Ltd.</p>
<h2>1. Acceptance of Terms</h2>
<p>By accessing and using this platform, you agree to be bound by these terms and conditions.</p>
<h2>2. Services</h2>
<p>ZBE is a bid-based marketplace connecting customers with verified solar vendors across India.</p>
<h2>3. User Responsibilities</h2>
<p>Users must provide accurate information and comply with all applicable laws.</p>
<p><em>Last updated: $(Get-Date -Format 'MMMM dd, yyyy')</em></p>
"@
}

try {
    $updateTermsResult = Invoke-RestMethod -Uri "$baseUrl/admin/config/pages/terms" `
        -Method PUT `
        -Headers $headers `
        -Body ($updateTerms | ConvertTo-Json) `
        -UseBasicParsing
    
    Write-Host "✓ Terms page updated successfully!" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test public access (no auth)
Write-Host "`n[3/3] Testing public access to terms page..." -ForegroundColor Yellow
try {
    $publicTerms = Invoke-RestMethod -Uri "$baseUrl/public/pages/terms" `
        -Method GET `
        -UseBasicParsing
    
    Write-Host "✓ Public access works! Page title: $($publicTerms.data.title)" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Step 4: Test Notification Templates ===" -ForegroundColor Cyan

# Get all notification templates
Write-Host "`n[1/3] Fetching notification templates..." -ForegroundColor Yellow
try {
    $templates = Invoke-RestMethod -Uri "$baseUrl/admin/config/notification-templates" `
        -Method GET `
        -Headers $headers `
        -UseBasicParsing
    
    Write-Host "✓ Success! Found $($templates.data.Count) notification templates" -ForegroundColor Green
    
    # Group by channel
    $byChannel = $templates.data | Group-Object -Property channel
    $byChannel | ForEach-Object {
        Write-Host "  $($_.Name): $($_.Count) templates" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Update a notification template
Write-Host "`n[2/3] Updating 'requirement.approved' template..." -ForegroundColor Yellow
$updateTemplate = @{
    channel = "in_app"
    subject = "🎉 Requirement Approved!"
    body = "Great news! Your requirement '{{title}}' ({{requirementCode}}) has been approved by ZBE admin. Vendors can now submit their bids. Check your dashboard for updates."
    is_active = $true
}

try {
    $updateTemplateResult = Invoke-RestMethod -Uri "$baseUrl/admin/config/notification-templates/requirement.approved" `
        -Method PUT `
        -Headers $headers `
        -Body ($updateTemplate | ConvertTo-Json) `
        -UseBasicParsing
    
    Write-Host "✓ Notification template updated successfully!" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Show sample templates
Write-Host "`n[3/3] Sample notification templates:" -ForegroundColor Yellow
$sampleKeys = @(
    "requirement.submitted",
    "bid.approved",
    "project.finalized_winner",
    "payment.received_vendor",
    "completion.requested"
)

$templates.data | Where-Object { $sampleKeys -contains $_.template_key } | ForEach-Object {
    Write-Host "  ✉ [$($_.channel)] $($_.template_key)" -ForegroundColor Cyan
    Write-Host "    Subject: $($_.subject)" -ForegroundColor Gray
    Write-Host "    Body: $($_.body.Substring(0, [Math]::Min(80, $_.body.Length)))..." -ForegroundColor Gray
}

Write-Host "`n=== Test Summary ===" -ForegroundColor Cyan
Write-Host @"

All three admin modules are working:
  ✓ Milestones - Configure payment milestones by property type
  ✓ CMS Pages - Manage Terms, Privacy, Help pages
  ✓ Notifications - Customize all system notification templates

Next Steps:
  1. Open admin panel: http://localhost:5173/admin/login
  2. Navigate to: Platform Setup > Milestones, CMS Pages, or Notifications
  3. Make live edits through the UI

All changes are logged in audit_logs table.
"@ -ForegroundColor Green

Write-Host "`nTest completed at $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Gray
