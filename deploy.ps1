<#
.SYNOPSIS
  家庭点菜本 - 一键部署脚本
  运行此脚本会自动初始化 Git 并生成推送指令
#>

Write-Host "🍽️  家庭点菜本 - 部署工具" -ForegroundColor Cyan
Write-Host "=========================`n"

# 检查 Git
$gitPath = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitPath) {
    Write-Host "❌ 未安装 Git，请先下载安装:" -ForegroundColor Red
    Write-Host "   https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host "`n安装完成后重新运行此脚本。"
    exit 1
}

Write-Host "✅ Git 已安装: $($gitPath.Source)" -ForegroundColor Green

# 获取项目根目录
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $projectRoot) { $projectRoot = Get-Location }
Set-Location $projectRoot

# 已存在 .git 则跳过
if (Test-Path ".git") {
    Write-Host "ℹ️  已存在 Git 仓库，跳过初始化"
} else {
    Write-Host "`n🚀 初始化 Git 仓库..." -ForegroundColor Cyan
    git init
    Write-Host "✅ 仓库已初始化" -ForegroundColor Green
}

# 添加所有文件
Write-Host "`n📦 添加文件到暂存区..." -ForegroundColor Cyan
git add -A
Write-Host "✅ 文件已添加" -ForegroundColor Green

# 创建初始提交
Write-Host "`n💾 创建初始提交..." -ForegroundColor Cyan
git commit -m "🎉 家庭点菜本 - 初始版本

- 用户注册/登录 (JWT 认证)
- 家庭创建/邀请码加入
- 菜品管理 (CRUD)
- 线上点菜/订单管理
- 支持 Railway / 阿里云部署"
Write-Host "✅ 提交完成" -ForegroundColor Green

# 生成部署指引
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║             下一步操作指南                          ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "📌 Step 1: 在 GitHub 创建仓库" -ForegroundColor Yellow
Write-Host "   打开 https://github.com/new"
Write-Host "   仓库名: family-menu (或任何你喜欢的名字)"
Write-Host "   不要勾选任何初始化选项"
Write-Host ""
Write-Host "📌 Step 2: 推送代码到 GitHub" -ForegroundColor Yellow
Write-Host "   运行以下命令（替换 YOUR_USERNAME）："
Write-Host ""
Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/family-menu.git" -ForegroundColor White
Write-Host "   git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "📌 Step 3: 部署到 Railway" -ForegroundColor Yellow
Write-Host "   打开 https://railway.app"
Write-Host "   选择 GitHub 登录 → New Project → Deploy from GitHub repo"
Write-Host "   选择 family-menu 仓库"
Write-Host "   在 Variables 设置环境变量:"
Write-Host "     JWT_SECRET = (输入一个随机字符串)" -ForegroundColor White
Write-Host "   部署完成后打开 https://xxx.up.railway.app"
Write-Host ""
Write-Host "🎉 完成！" -ForegroundColor Green
Write-Host ""
