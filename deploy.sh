#!/bin/bash
# 服务器部署脚本

# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装PM2
sudo npm install -g pm2

# 安装Nginx
sudo apt install -y nginx

# 创建项目目录
mkdir -p ~/ai_agent_wecom
cd ~/ai_agent_wecom

# 这里需要上传你的项目文件
echo "请使用SCP或Git上传项目文件到 ~/ai_agent_wecom"
echo "然后运行以下命令："
echo ""
echo "cd ~/ai_agent_wecom"
echo "npm install"
echo "npm run build"
echo "pm2 start src/server.js --name wecom-ai"
echo "pm2 save"
echo "pm2 startup"
