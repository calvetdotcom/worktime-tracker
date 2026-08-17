#!/bin/bash
# 腾讯云轻量应用服务器 一键部署脚本
# 适用于 Ubuntu 22.04/24.04

set -e

APP_NAME="worktime-tracker"
APP_DIR="/opt/$APP_NAME"
REPO_URL="https://github.com/calvetdotcom/worktime-tracker.git"
NODE_VERSION="20"

echo "========================================"
echo "  Worktime Tracker 腾讯云一键部署"
echo "========================================"

# 检测是否在国内，使用国内镜像
if curl -s --connect-timeout 3 https://www.google.com > /dev/null 2>&1; then
    IS_CHINA=false
    echo "[INFO] 检测到国际网络环境"
else
    IS_CHINA=true
    echo "[INFO] 检测到国内网络环境，启用国内镜像加速"
fi

# 1. 更新系统
echo "[1/9] 更新系统包..."
sudo apt-get update -y
sudo apt-get upgrade -y

# 2. 安装必要工具
echo "[2/9] 安装 Git, curl, nginx..."
sudo apt-get install -y git curl nginx

# 3. 安装 Node.js
echo "[3/9] 安装 Node.js ${NODE_VERSION}..."
if ! command -v node &> /dev/null || [ "$(node -v | cut -d'v' -f2 | cut -d'.' -f1)" != "$NODE_VERSION" ]; then
    if [ "$IS_CHINA" = true ]; then
        # 使用国内 NodeSource 镜像
        curl -fsSL https://mirrors.tuna.tsinghua.edu.cn/nodesource/deb/setup_${NODE_VERSION}.x | sudo -E bash -
    else
        curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -
    fi
    sudo apt-get install -y nodejs
fi
node -v
npm -v

# 4. 配置国内 npm 镜像（可选）
if [ "$IS_CHINA" = true ]; then
    echo "[4/9] 配置 npm 国内镜像..."
    npm config set registry https://registry.npmmirror.com
    echo "npm 镜像已切换至 npmmirror"
else
    echo "[4/9] 跳过 npm 镜像配置..."
fi

# 5. 安装 PM2
echo "[5/9] 安装 PM2..."
sudo npm install -g pm2

# 6. 克隆代码
echo "[6/9] 拉取代码..."
if [ -d "$APP_DIR" ]; then
    echo "目录已存在，执行 git pull..."
    cd "$APP_DIR"
    git pull origin master
else
    sudo mkdir -p /opt
    sudo git clone "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
fi

# 7. 安装依赖并构建
echo "[7/9] 安装依赖并构建前端..."
if [ "$IS_CHINA" = true ]; then
    # 国内环境先尝试用镜像安装
    npm install --registry=https://registry.npmmirror.com || npm install
else
    sudo npm install
fi
sudo npm run build

# 8. 使用 PM2 启动
echo "[8/9] 启动服务..."
sudo pm2 delete "$APP_NAME" 2>/dev/null || true
sudo pm2 start npm --name "$APP_NAME" -- run server
sudo pm2 save

# 尝试配置 PM2 开机自启（兼容不同系统）
sudo pm2 startup systemd 2>/dev/null || true

# 9. 配置 Nginx 反向代理
echo "[9/9] 配置 Nginx..."

# 获取服务器公网 IP
PUBLIC_IP=$(curl -s --connect-timeout 5 https://ifconfig.me || curl -s --connect-timeout 5 http://169.254.169.254/latest/meta-data/public-ipv4 || echo "YOUR_SERVER_IP")

sudo tee /etc/nginx/sites-available/$APP_NAME > /dev/null << EOF
server {
    listen 80;
    server_name _;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/$APP_NAME

# 测试 Nginx 配置
if sudo nginx -t; then
    sudo systemctl restart nginx
    sudo systemctl enable nginx
else
    echo "[WARN] Nginx 配置测试失败，请手动检查"
fi

# 配置 UFW 防火墙（如果已安装）
if command -v ufw &> /dev/null; then
    sudo ufw allow 'Nginx Full' 2>/dev/null || true
    sudo ufw allow OpenSSH 2>/dev/null || true
    sudo ufw --force enable 2>/dev/null || true
fi

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "应用访问地址: http://$PUBLIC_IP"
echo ""
echo "常用命令:"
echo "  查看状态:  pm2 status"
echo "  查看日志:  pm2 logs $APP_NAME"
echo "  重启:      pm2 restart $APP_NAME"
echo "  停止:      pm2 stop $APP_NAME"
echo ""
echo "更新代码:"
echo "  cd $APP_DIR && git pull && npm run build && pm2 restart $APP_NAME"
echo ""
echo "数据库位置: $APP_DIR/server/data.db"
echo ""
echo "如需绑定域名+SSL:"
echo "  sudo apt install certbot python3-certbot-nginx -y"
echo "  sudo certbot --nginx -d your-domain.com"
echo ""
