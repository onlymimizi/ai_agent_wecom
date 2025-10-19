$filePath = "C:\Users\Lenovo\CodeBuddy\ai_agent_wecom\README.md"
$url = "http://localhost:3000/api/files"

# Read file content
$fileBytes = [System.IO.File]::ReadAllBytes((Resolve-Path $filePath))
$fileEnc = [System.Text.Encoding]::GetEncoding('iso-8859-1').GetString($fileBytes)

# Create boundary
$boundary = [System.Guid]::NewGuid().ToString()
ngrok http 3000
# Build multipart/form-data body
$LF = "`r`n"
$bodyLines = (
    "--$boundary",
    "Content-Disposition: form-data; name=`"file`"; filename=`"$filePath`"",
    "Content-Type: application/octet-stream$LF",
    $fileEnc,
    "--$boundary--$LF"
) -join $LF

# Send request
try {
    $response = Invoke-RestMethod -Uri $url -Method Post -ContentType "multipart/form-data; boundary=$boundary" -Body $bodyLines
    Write-Host "Upload success!"
    Write-Host "file_id: $($response.file_id)"
    Write-Host "hash: $($response.hash)"
    Write-Host "cached: $($response.cached)"
    $response | ConvertTo-Json
} catch {
    Write-Host "Upload failed: $_"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $reader.BaseStream.Position = 0
        $reader.DiscardBufferedData()
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response body: $responseBody"
    }
    Write-Host "Error details: $($_.Exception.Message)"
}
