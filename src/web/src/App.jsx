import React, { useEffect, useState } from 'react'
import AdminPanel from './components/AdminPanel'
import UserPanel from './components/UserPanel'

export default function App(){
  const [tab, setTab] = useState('admin')
  const [health, setHealth] = useState('')
  useEffect(()=>{
    fetch('/api/health').then(r=>r.json()).then(j=> setHealth(`服务正常｜${j.time}`)).catch(()=> setHealth('无法连接后端'))
  },[])
  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">上下文主动提醒AI 控制台</h1>
      <div className="text-sm text-gray-500">{health}</div>
      <div className="flex gap-2">
        <button className={`btn ${tab==='admin'?'!bg-indigo-700':''}`} onClick={()=>setTab('admin')}>管理员面板</button>
        <button className={`btn ${tab==='user'?'!bg-indigo-700':''}`} onClick={()=>setTab('user')}>用户面板</button>
      </div>
      {tab==='admin'? <AdminPanel/> : <UserPanel/>}
      <footer className="text-xs text-gray-400 py-6">提示：所有文案均为中文；集成Qwen-Long、Notion、天气、企业微信与微信支付（示例）。</footer>
    </div>
  )
}
