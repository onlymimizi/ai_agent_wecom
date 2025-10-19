$filePath = "C:\Users\Lenovo\CodeBuddy\ai_agent_wecom\README.md"
$url = "http://localhost:3000/api/files"

Add-Type -AssemblyName System.Net.Http

$httpClient = New-Object System.Net.Http.HttpClient
$content = New-Object System.Net.Http.MultipartFormDataContent

# Read file and add to form
$fileStream = [System.IO.File]::OpenRead($filePath)
$fileName = [System.IO.Path]::GetFileName($filePath)
$streamContent = New-Object System.Net.Http.StreamContent($fileStream)
$content.Add($streamContent, "file", $fileName)

try {
    Write-Host "Uploading $fileName..."
    $response = $httpClient.PostAsync($url, $content).Result
    $responseContent = $response.Content.ReadAsStringAsync().Result
    
    if ($response.IsSuccessStatusCode) {
        Write-Host "Upload success!"
        $result = $responseContent | ConvertFrom-Json
        Write-Host "file_id: $($result.file_id)"
        Write-Host "hash: $($result.hash)"
        Write-Host "cached: $($result.cached)"
        Write-Host ""
        Write-Host "Full response:"
        $responseContent
    } else {
        Write-Host "Upload failed with status: $($response.StatusCode)"
        Write-Host "Response: $responseContent"
    }
} catch {
    Write-Host "Error: $_"
} finally {
    $fileStream.Close()
    $httpClient.Dispose()
}
