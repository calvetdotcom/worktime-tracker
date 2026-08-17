# Oracle Cloud 永久免费 VPS 部署 WorkTime Tracker — 超详细图文教程

---

## 第一部分：注册 Oracle Cloud 账号

### 步骤 1：访问注册页面
打开浏览器，访问：https://www.oracle.com/cloud/free/

点击页面上的 **"Start for free"** 或 **"免费开始"** 按钮。

### 步骤 2：填写账户信息
1. **国家/地区**：选择 **"中国"** 或你所在的国家
2. **姓名**：填写真实姓名（拼音或中文）
3. **邮箱**：使用 Gmail / Outlook / 企业邮箱（避免 QQ/163 邮箱，可能收不到验证邮件）
4. **密码**：设置高强度密码（至少 12 位，含大小写+数字+符号）

### 步骤 3：验证邮箱
登录你的邮箱，查找来自 Oracle 的验证邮件，点击验证链接。

### 步骤 4：填写详细信息
1. **公司信息**：可以填个人名字，或 "Individual"
2. **地址**：填写真实地址（拼音格式即可）
3. **电话号码**：填写真实手机号，会收到验证码

### 步骤 5：绑定信用卡（关键步骤）
> ⚠️ **重要说明**：Oracle Cloud 免费层需要信用卡验证身份，但**不会扣费**。你的信用卡仅用于验证，只要不升级付费服务，永远不会产生费用。

支持的信用卡：
- Visa
- Mastercard
- American Express

填写信用卡信息时：
- 卡号、有效期、CVV 按实际填写
- 账单地址与信用卡登记地址一致

验证时可能会有一笔 **$1 的预授权冻结**，几天后自动解冻退回。

### 步骤 6：等待审核
提交后，Oracle 会审核你的账户（通常几分钟到几小时）。审核通过后，你会收到邮件通知。

---

## 第二部分：创建免费 VPS 实例

### 步骤 1：登录 Oracle Cloud 控制台
访问：https://cloud.oracle.com/
使用刚注册的邮箱和密码登录。

### 步骤 2：进入实例创建页面
1. 登录后，点击左上角 **"导航菜单"**（三条横线 ☰）
2. 选择 **"计算" → "实例"**（Compute → Instances）
3. 点击蓝色按钮 **"创建实例"**（Create Instance）

### 步骤 3：配置实例（关键配置）

#### 名称
```
worktime-server
```

#### 可用性域（Availability Domain）
选择离你最近的区域，如：
- 亚太地区：Tokyo / Seoul / Singapore
- 美国：Phoenix / Ashburn / San Jose

> 💡 **提示**：不同区域的免费额度可能不同，如果某个区域无法创建免费实例，换另一个区域试试。

#### 镜像（Image）
点击 **"更改镜像"**（Change Image）
选择：
```
Oracle Linux 8
```
或
```
Canonical Ubuntu 22.04
```

> 推荐 **Ubuntu 22.04**，教程命令基于此系统。

#### 形状（Shape）— 这是最关键的选择
点击 **"更改形状"**（Change Shape）

选择 **"VM.Standard.A1.Flex"**（ARM 处理器）：
- OCPU：拖动到 **4**（最大免费额度）
- 内存：拖动到 **24 GB**（最大免费额度）

**或者**选择 **"VM.Standard.E2.1.Micro"**（AMD 处理器）：
- 固定配置：1 OCPU + 1 GB 内存
- 最多可创建 **2 个** 这样的实例

> 💡 **推荐选择 ARM（A1.Flex）**：4核24G 配置更高，运行 Node.js 绰绰有余。

#### 网络配置
1. **虚拟云网络（VCN）**：选择 **"新建虚拟云网络"**（Create new virtual cloud network）
2. **子网**：选择 **"新建子网"**（Create new subnet）
3. **公共子网**：勾选 **"分配公共 IPv4 地址"**（Assign a public IPv4 address）

#### 添加 SSH 密钥（重要）
选择 **"生成新的密钥对"**（Generate new key pair）

1. 点击 **"保存私有密钥"**（Save Private Key）
   - 下载 `.key` 文件，保存到安全位置（如 `C:\Users\你的用户名\.ssh\oracle-key.key`）
2. 点击 **"保存公共密钥"**（Save Public Key）
   - 也保存备用

> ⚠️ **务必保存好私钥！** 这是登录服务器的唯一凭证，丢失后无法恢复。

### 步骤 4：创建实例
点击底部蓝色按钮 **"创建"**（Create）。

等待 1-2 分钟，实例状态变为 **"运行中"**（Running）。

---

## 第三部分：配置防火墙（入站规则）

实例创建后，需要放行 3000 端口，否则外部无法访问。

### 步骤 1：进入实例详情页
1. 点击左侧导航菜单 ☰ → **"计算" → "实例"**
2. 点击你刚创建的实例名称 `worktime-server`

### 步骤 2：查看子网信息
在实例详情页：
1. 找到 **"主 VNIC"**（Primary VNIC）区域
2. 点击 **"子网"** 链接（如 `subnet-xxx`）

### 步骤 3：编辑安全列表
1. 在子网页面，点击左侧 **"安全列表"**（Security Lists）
2. 点击默认安全列表（如 `Default Security List`）

### 步骤 4：添加入站规则
点击 **"添加入站规则"**（Add Ingress Rules）

填写以下信息：
| 字段 | 值 |
|------|-----|
| 无状态（Stateless） | 否（保持默认） |
| 源类型（Source Type） | CIDR |
| 源 CIDR（Source CIDR） | `0.0.0.0/0` |
| IP 协议（IP Protocol） | TCP |
| 目标端口范围（Destination Port Range） | `3000` |
| 描述（Description） | WorkTime Tracker |

点击 **"添加入站规则"** 保存。

> 💡 如果需要 SSH 登录，确认已有规则放行端口 22（通常默认就有）。

---

## 第四部分：SSH 登录服务器并部署

### 步骤 1：获取服务器公网 IP
在实例详情页，找到 **"公共 IP"**（Public IP），例如：
```
192.0.2.123
```

### 步骤 2：SSH 登录（Windows）

#### 方式 A：使用 PowerShell / Git Bash
```powershell
# 先修改私钥权限（Windows 10/11）
icacls "C:\Users\你的用户名\.ssh\oracle-key.key" /inheritance:r
icacls "C:\Users\你的用户名\.ssh\oracle-key.key" /grant:r "$($env:USERNAME):(R)"

# SSH 登录
ssh -i "C:\Users\你的用户名\.ssh\oracle-key.key" ubuntu@192.0.2.123
```

#### 方式 B：使用 PuTTY（传统方式）
1. 下载 PuTTY 和 PuTTYgen
2. 用 PuTTYgen 加载 `.key` 文件，导出为 `.ppk` 格式
3. PuTTY 中：Host Name 填 `ubuntu@192.0.2.123`
4. Connection → SSH → Auth → Private key file：选择 `.ppk` 文件
5. 点击 Open 连接

> 如果是 **Oracle Linux**，用户名用 `opc` 代替 `ubuntu`：
> ```bash
> ssh -i ~/.ssh/oracle-key.key opc@192.0.2.123
> ```

### 步骤 3：更新系统并安装 Node.js

登录成功后，依次执行以下命令：

```bash
# 1. 更新系统软件包
sudo apt-get update && sudo apt-get upgrade -y

# 2. 安装必要工具
sudo apt-get install -y git curl wget vim

# 3. 安装 Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 4. 验证安装
node --version   # 应显示 v20.x.x
npm --version    # 应显示 10.x.x
```

### 步骤 4：上传项目代码

#### 方式 A：通过 Git 克隆（推荐）
```bash
# 1. 创建应用目录
sudo mkdir -p /opt/worktime-tracker
sudo chown $USER:$USER /opt/worktime-tracker
cd /opt/worktime-tracker

# 2. 克隆项目（假设你已推送到 GitHub）
git clone https://github.com/你的用户名/worktime-tracker.git .
```

#### 方式 B：通过 SCP 上传（如果代码在本地）
在**本地电脑**的 PowerShell 中执行：
```powershell
# 先压缩项目
Compress-Archive -Path "C:\Users\admin\Documents\kimi\workspace\worktime-tracker\*" -DestinationPath "worktime.zip"

# SCP 上传到服务器
scp -i "C:\Users\你的用户名\.ssh\oracle-key.key" worktime.zip ubuntu@192.0.2.123:/tmp/
```

然后在**服务器**上：
```bash
cd /opt/worktime-tracker
unzip /tmp/worktime.zip
```

### 步骤 5：安装依赖并构建

```bash
cd /opt/worktime-tracker

# 安装依赖
npm install --legacy-peer-deps

# 构建前端
npm run build
```

### 步骤 6：安装 PM2 进程管理器

```bash
# 全局安装 PM2
sudo npm install -g pm2

# 启动后端服务
pm2 start npm --name "worktime" -- run server

# 查看运行状态
pm2 status

# 查看日志
pm2 logs worktime

# 设置开机自启
pm2 startup
# 按照提示执行生成的命令（通常需要 sudo）
pm2 save
```

### 步骤 7：验证部署

```bash
# 检查服务是否在运行
curl http://localhost:3000/api/users/login \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","password":"3128"}'
```

如果返回 JSON 包含 `token`，说明部署成功！

---

## 第五部分：访问应用

### 浏览器访问
```
http://你的服务器公网IP:3000
```

例如：
```
http://192.0.2.123:3000
```

### 首次登录
- **用户名**：`Admin`
- **密码**：`3128`

---

## 第六部分：日常维护

### 查看服务状态
```bash
pm2 status
pm2 logs worktime
```

### 重启服务
```bash
pm2 restart worktime
```

### 更新代码（后续有新版本时）
```bash
cd /opt/worktime-tracker
git pull origin main
npm install --legacy-peer-deps
npm run build
pm2 restart worktime
```

### 备份数据库
```bash
# SQLite 数据库文件在 data/worktime.db
cp /opt/worktime-tracker/data/worktime.db \
   /opt/worktime-tracker/data/worktime.db.backup.$(date +%Y%m%d)
```

---

## 常见问题

### Q1：创建实例时提示 "Out of capacity"？
**解决**：该区域的免费额度已满。尝试：
- 换另一个可用性域（Availability Domain）
- 换另一个区域（Region），如从 Tokyo 换到 Seoul

### Q2：SSH 连接提示 "Permission denied"？
**解决**：
```bash
# 检查私钥权限（必须是 600）
chmod 600 ~/.ssh/oracle-key.key

# 确认用户名正确
# Ubuntu 镜像用 ubuntu
# Oracle Linux 镜像用 opc
```

### Q3：防火墙已放行但仍无法访问？
**解决**：
```bash
# 检查服务器本地防火墙
sudo ufw status
# 如果 active，放行 3000 端口
sudo ufw allow 3000/tcp
sudo ufw reload
```

### Q4：如何绑定域名？
**解决**：
1. 购买域名（如阿里云/腾讯云/GoDaddy）
2. 添加 A 记录指向服务器公网 IP
3. 安装 Nginx 做反向代理：
```bash
sudo apt-get install -y nginx

# 配置 /etc/nginx/sites-available/worktime
server {
    listen 80;
    server_name your-domain.com;
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

sudo ln -s /etc/nginx/sites-available/worktime /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Q5：如何配置 HTTPS？
**解决**：使用 Let's Encrypt 免费证书
```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 总结

| 步骤 | 耗时 |
|------|------|
| 注册 Oracle Cloud | 10-30 分钟 |
| 创建实例 | 5 分钟 |
| 配置防火墙 | 5 分钟 |
| 部署应用 | 15-20 分钟 |
| **总计** | **约 1 小时** |

**你的应用现在拥有：**
- ✅ 永久免费的云服务器
- ✅ 4核24G 内存（ARM）或 2个1核1G（AMD）
- ✅ 全球可访问的公网 IP
- ✅ 团队全员 24h 随时登录

---

**如果在任何步骤遇到问题，请告诉我具体的错误信息，我会帮你排查。**
