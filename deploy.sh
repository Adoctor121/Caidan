#!/bin/bash

# 家庭点菜本 - Linux/WSL 部署脚本
echo "🍽️  家庭点菜本 - 部署工具"
echo "========================="
echo ""

# 检查 Git
if ! command -v git &> /dev/null; then
    echo "❌ 未安装 Git，请先安装:"
    echo "   sudo apt install git"
    exit 1
fi

echo "✅ Git 已安装: $(git --version)"

# 进入项目目录
cd "$(dirname "$0")"

# 检查是否已有 .git
if [ -d ".git" ]; then
    echo "ℹ️  已存在 Git 仓库，跳过初始化"
else
    echo ""
    echo "🚀 初始化 Git 仓库..."
    git init
    echo "✅ 仓库已初始化"
fi

# 添加所有文件
echo ""
echo "📦 添加文件到暂存区..."
git add -A
echo "✅ 文件已添加"

# 创建初始提交
echo ""
echo "💾 创建初始提交..."
git commit -m "🎉 家庭点菜本 - 初始版本

- 用户注册/登录 (JWT 认证)
- 家庭创建/邀请码加入
- 菜品管理 (CRUD)
- 线上点菜/订单管理
- 支持 Railway / 阿里云部署"
echo "✅ 提交完成"

# 部署指引
echo ""
echo "╔════════════════════════════════════════════════════╗"
echo "║             下一步操作指南                          ║"
echo "╚════════════════════════════════════════════════════╝"
echo ""
echo "📌 Step 1: 在 GitHub 创建仓库"
echo "   打开 https://github.com/new"
echo "   仓库名: family-menu (或任何你喜欢的名字)"
echo "   不要勾选任何初始化选项"
echo ""
echo "📌 Step 2: 推送代码到 GitHub"
echo "   运行以下命令（替换 YOUR_USERNAME）："
echo ""
echo "   git remote add origin https://github.com/YOUR_USERNAME/family-menu.git"
echo "   git push -u origin main"
echo ""
echo "📌 Step 3: 部署到 Railway"
echo "   打开 https://railway.app"
echo "   用 GitHub 登录 → New Project → Deploy from GitHub repo"
echo "   选择 family-menu 仓库"
echo "   在 Variables 设置环境变量:"
echo "     JWT_SECRET = (输入一个随机字符串)"
echo ""
echo "📌 Step 4: 享受成果"
echo "   部署完成后打开 https://xxx.up.railway.app"
echo "   注册账号 → 创建家庭 → 分享邀请码 → 家人一起点菜！"
echo ""
