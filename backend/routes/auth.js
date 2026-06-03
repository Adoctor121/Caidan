const express = require("express");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const { queryOne, run, queryAll } = require("../models/db");
const { generateToken, authMiddleware } = require("../middleware/auth");

const router = express.Router();

// POST /api/auth/register - 注册
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, displayName, inviteCode } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "用户名、邮箱和密码为必填项" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "密码至少需要6位" });
    }

    // Check if user exists
    const existing = queryOne("SELECT id FROM users WHERE username = ? OR email = ?", [username, email]);
    if (existing) {
      return res.status(409).json({ error: "用户名或邮箱已被注册" });
    }

    const id = uuidv4();
    const hash = bcrypt.hashSync(password, 10);
    const display = displayName || username;

    let familyId = null;
    let role = "member";

    // If invite code provided, join family
    if (inviteCode) {
      const invite = queryOne(
        "SELECT * FROM invite_codes WHERE code = ? AND used_by IS NULL",
        [inviteCode.toUpperCase()]
      );
      if (!invite) {
        return res.status(400).json({ error: "邀请码无效或已被使用" });
      }
      familyId = invite.family_id;
      // Mark invite code as used
      run("UPDATE invite_codes SET used_by = ?, used_at = datetime('now','localtime') WHERE id = ?", [id, invite.id]);
    }

    run(
      "INSERT INTO users (id, username, email, password_hash, display_name, family_id, role) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, username, email, hash, display, familyId, role]
    );

    const token = generateToken({
      id,
      username,
      family_id: familyId,
      role,
    });

    res.status(201).json({
      token,
      user: { id, username, email, displayName: display, familyId, role },
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "注册失败，请重试" });
  }
});

// POST /api/auth/login - 登录
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "用户名和密码为必填项" });
    }

    const user = queryOne("SELECT * FROM users WHERE username = ? OR email = ?", [username, username]);
    if (!user) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        familyId: user.family_id,
        role: user.role,
        avatarColor: user.avatar_color,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "登录失败，请重试" });
  }
});

// GET /api/auth/me - 获取当前用户信息
router.get("/me", authMiddleware, (req, res) => {
  const user = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
  if (!user) {
    return res.status(404).json({ error: "用户不存在" });
  }
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.display_name,
    familyId: user.family_id,
    role: user.role,
    avatarColor: user.avatar_color,
    createdAt: user.created_at,
  });
});

module.exports = router;
