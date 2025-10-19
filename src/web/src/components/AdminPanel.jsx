import React from 'react'

export default function AdminPanel(){
  return (
    <div className="p-4 border rounded">
      <h2 className="text-xl font-bold mb-4">管理员面板</h2>
      <p className="text-gray-600">管理功能开发中...</p>
      <div className="mt-4 space-y-2">
        <p className="text-sm">可用API端点：</p>
        <ul className="text-xs text-gray-500 ml-4 list-disc">
          <li>POST /api/files - 上传文件</li>
          <li>POST /api/chat/stream - 流式对话</li>
          <li>GET /api/users - 获取用户列表</li>
          <li>POST /api/reminders - 创建提醒</li>
          <li>GET /api/tasks/sync - 同步Notion任务</li>
        </ul>
      </div>
    </div>
  )
}
