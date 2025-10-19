$fileId = "file-fe-4f7744cecf534e38b0d77bb7"
$url = "http://localhost:3000/api/chat/stream"

$payload = @{
    user_input = "Please summarize this project in 3 sentences."
    file_ids = @($fileId)
    temperature = 0.7
} | ConvertTo-Json -Compress

Write-Host "Testing chat with file_id: $fileId"
Write-Host ""

# Use curl.exe (real curl, not PowerShell alias)
if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
    curl.exe -X POST $url -H "Content-Type: application/json" -d $payload --no-buffer
} else {
    Write-Host "curl.exe not found. Using Invoke-WebRequest..."
    try {
        $response = Invoke-WebRequest -Uri $url -Method Post -Body $payload -ContentType "application/json" -UseBasicParsing
        Write-Host $response.Content
    } catch {
        Write-Host "Error: $_"
    }
}
