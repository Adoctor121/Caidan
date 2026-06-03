const express = require("express");
const cors = require("cors");
const path = require("path");
const { initDatabase } = require("./models/db");

const app = express();
const PORT = process.env.PORT || 3000;

async function main() {
  await initDatabase();

  // CORS - 生产环境同域无需跨域，仅开发用
  app.use(cors());

  // 请求体解析
  app.use(express.json());

  // API 路由
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/family", require("./routes/family"));
  app.use("/api/dishes", require("./routes/dishes"));
  app.use("/api/orders", require("./routes/orders"));

  // 静态文件：前端页面（从项目根目录提供）
  const frontendPath = path.join(__dirname, "..");
  app.use(express.static(frontendPath));

  // SPA fallback: 非 API 路径统一返回 index.html
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) {
      return res.status(404).json({ error: "API 未找到" });
    }
    res.sendFile(path.join(frontendPath, "index.html"));
  });

  // 全局错误处理
  app.use((err, req, res, _next) => {
    console.error("Server error:", err);
    res.status(500).json({ error: "服务器内部错误" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log("🍽️  家庭点菜本服务已启动");
    console.log("   🌐 地址: http://localhost:" + PORT);
    console.log("   📡 API: http://localhost:" + PORT + "/api");
    if (process.env.NODE_ENV === "production") {
      console.log("   🚀 模式: 生产环境");
    }
  });
}

main().catch((err) => {
  console.error("启动失败:", err);
  process.exit(1);
});
