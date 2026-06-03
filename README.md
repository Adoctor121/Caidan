⚠️ 重要: 路径包含中文，git 初始化时注意

# Railway 部署步骤
1. 在 GitHub 创建仓库
2. 将代码推送到 GitHub
3. 登录 railway.app，选择 "New Project" → "Deploy from GitHub repo"
4. 选择刚创建的仓库
5. Railway 会自动检测配置并部署

# 阿里云服务器部署
1. 在服务器上安装 Node.js (>=18)
2. 上传项目文件到服务器
3. cd backend && npm install
4. node server.js &
5. 配置 Nginx 反向代理（生产环境）
6. 可配合 pm2 做进程管理

# 技术架构
前端: HTML + CSS + Vanilla JS
后端: Node.js + Express + SQLite
认证: JWT + bcrypt
