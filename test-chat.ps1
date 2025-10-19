$fileId = "file-fe-4f7744cecf534e38b0d77bb7"
$url = "http://localhost:3000/api/chat/stream"

$payload = @{
    user_input = "请总结一下这个项目的主要功能和技术栈"
    file_ids = @($fileId)
    temperature = 0.7
} | ConvertTo-Json

Write-Host "Sending chat request with file_id: $fileId"
Write-Host "Question: 请总结一下这个项目的主要功能和技术栈"
Write-Host ""
Write-Host "AI Response:"
Write-Host "============"

try {
    # Use System.Net.HttpWebRequest for streaming
    $request = [System.Net.HttpWebRequest]::Create($url)
    $request.Method = "POST"
    $request.ContentType = "application/json; charset=utf-8"
    
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
    $request.ContentLength = $bytes.Length
    $requestStream = $request.GetRequestStream()
    $requestStream.Write($bytes, 0, $bytes.Length)
    $requestStream.Close()
    
    $response = $request.GetResponse()
    $responseStream = $response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($responseStream, [System.Text.Encoding]::UTF8)
    
    while (-not $reader.EndOfStream) {
        $line = $reader.ReadLine()
        if ($line -match "^data: (.+)") {
            $data = $matches[1].Trim()
            if ($data -ne "[DONE]") {
                try {
                    $json = $data | ConvertFrom-Json
                    if ($json.choices -and $json.choices[0].delta.content) {
                        Write-Host -NoNewline $json.choices[0].delta.content
                    }
                } catch {
                    # Skip invalid JSON
                }
            }
        }
    }
    Write-Host ""
    $reader.Close()
    $responseStream.Close()
    $response.Close()
} catch {
    Write-Host "Error: $_"
    if ($_.Exception.Response) {
        $errorStream = $_.Exception.Response.GetResponseStream()
        $errorReader = New-Object System.IO.StreamReader($errorStream)
        Write-Host "Response: $($errorReader.ReadToEnd())"
        $errorReader.Close()
    }
}
