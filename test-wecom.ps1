$url = "http://localhost:3000/api/wecom/send"

# 测试发送消息
$payload = @{
    content = "测试消息：AI智能体已启动"
    touser = "@all"  # 或者指定用户ID
} | ConvertTo-Json

Write-Host "发送企业微信测试消息..."

try {
    $response = Invoke-RestMethod -Uri $url -Method Post -Body $payload -ContentType "application/json"
    Write-Host "发送成功！"
    $response | ConvertTo-Json
} catch {
    Write-Host "发送失败: $_"
}
