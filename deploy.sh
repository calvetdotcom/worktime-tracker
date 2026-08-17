#!/bin/bash
# Oracle Cloud Always Free 一键部署脚本
# 适用于 Ubuntu 22.04/24.04 ARM64 或 AMD64

set -e

APP_NAME="worktime-tracker"
APP_DIR="/opt/$APP_NAME"
REPO_URL="https://github.com/calvetdotcom/worktime-tracker.git"
NODE_VERSION="20"

echo "========================================"
echo "  Worktime Tracker 一键部署脚本"
echo "========================================"

# 1. 更新系统
echo "[1/8] 更新系统包..."
sudo apt-get update -y
sudo apt-get upgrade -y

# 2. 安装必要工具
echo "[2/8] 安装 Git, curl, nginx..."
sudo apt-get install -y git curl nginx

# 3. 安装 Node.js
echo "[3/8] 安装 Node.js ${NODE_VERSION}..."
if ! command -v node &> /dev/null || [ "$(node -v | cut -d'v' -f2 | cut -d'.' -f1)" != "$NODE_VERSION" ]; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi
node -v
npm -v

# 4. 安装 PM2
echo "[4/8] 安装 PM2..."
sudo npm install -g pm2

# 5. 克隆代码
echo "[5/8] 拉取代码..."
if [ -d "$APP_DIR" ]; then
    echo "目录已存在，执行 git pull..."
    cd "$APP_DIR"
    git pull origin master
else
    sudo mkdir -p /opt
    sudo git clone "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
fi

# 6. 安装依赖并构建
echo "[6/8] 安装依赖并构建前端..."
sudo npm install
sudo npm run build

# 7. 使用 PM2 启动
echo "[7/8] 启动服务..."
sudo pm2 delete "$APP_NAME" 2>/dev/null || true
sudo pm2 start npm --name "$APP_NAME" -- run server
sudo pm2 save
sudo pm2 startup systemd -u ubuntu --hp /home/ubuntu 2>/dev/null || sudo pm2 startup systemd

# 8. 配置 Nginx 反向代理
echo "[8/8] 配置 Nginx..."
sudo tee /etc/nginx/sites-available/$APP_NAME << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/$APP_NAME
sudo nginx -t && sudo systemctl restart nginx

# 防火墙放行（Oracle Cloud 还需在控制台配置安全组）
sudo ufw allow 'Nginx Full' 2>/dev/null || true
sudo ufw allow OpenSSH 2>/dev/null || true
sudo ufw --force enable 2>/dev/null || true

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "应用访问地址: http://$(curl -s ifconfig.me)"
echo ""
echo "常用命令:"
echo "  查看状态:  pm2 status"
echo "  查看日志:  pm2 logs worktime-tracker"
echo "  重启:      pm2 restart worktime-tracker"
echo "  更新代码:  cd $APP_DIR && git pull && npm run build && pm2 restart worktime-tracker"
echo ""
echo "数据库位置: $APP_DIR/server/data.db"
echo ""
