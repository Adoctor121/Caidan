const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { queryOne, run, queryAll } = require("../models/db");
const { authMiddleware, requireFamily } = require("../middleware/auth");

const router = express.Router();

// GET /api/family - 获取家庭信息
router.get("/", authMiddleware, requireFamily, (req, res) => {
  const family = queryOne("SELECT * FROM families WHERE id = ?", [req.user.familyId]);
  if (!family) return res.status(404).json({ error: "家庭不存在" });

  const members = queryAll(
    "SELECT id, username, display_name, avatar_color, role FROM users WHERE family_id = ? ORDER BY role DESC, created_at ASC",
    [req.user.familyId]
  );

  res.json({ ...family, members });
});

// POST /api/family/create - 创建家庭
router.post("/create", authMiddleware, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "请输入家庭名称" });

  // Check if already in a family
  if (req.user.familyId) {
    return res.status(400).json({ error: "您已经在一个家庭中了" });
  }

  const familyId = uuidv4();
  const inviteCode = generateInviteCode();

  run("INSERT INTO families (id, name, invite_code, owner_id) VALUES (?, ?, ?, ?)", [
    familyId, name, inviteCode, req.user.id,
  ]);

  // Create invite code record
  run("INSERT INTO invite_codes (id, code, family_id, created_by) VALUES (?, ?, ?, ?)", [
    uuidv4(), inviteCode, familyId, req.user.id,
  ]);

  // Update user
  run("UPDATE users SET family_id = ?, role = 'owner' WHERE id = ?", [familyId, req.user.id]);

  res.status(201).json({
    id: familyId,
    name,
    inviteCode,
    ownerId: req.user.id,
  });
});

// POST /api/family/join - 通过邀请码加入家庭
router.post("/join", authMiddleware, (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: "请输入邀请码" });

  if (req.user.familyId) {
    return res.status(400).json({ error: "您已经在一个家庭中了" });
  }

  const invite = queryOne(
    "SELECT * FROM invite_codes WHERE code = ? AND used_by IS NULL",
    [inviteCode.toUpperCase()]
  );
  if (!invite) {
    return res.status(400).json({ error: "邀请码无效或已被使用" });
  }

  const family = queryOne("SELECT * FROM families WHERE id = ?", [invite.family_id]);
  if (!family) return res.status(404).json({ error: "家庭不存在" });

  // Mark invite as used
  run("UPDATE invite_codes SET used_by = ?, used_at = datetime('now','localtime') WHERE id = ?", [
    req.user.id, invite.id,
  ]);

  // Update user
  run("UPDATE users SET family_id = ? WHERE id = ?", [invite.family_id, req.user.id]);

  res.json({ message: "加入成功", familyId: invite.family_id, familyName: family.name });
});

// POST /api/family/invite - 生成新邀请码（仅家庭创建者）
router.post("/invite", authMiddleware, requireFamily, (req, res) => {
  // Check if owner
  const user = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
  if (!user || user.role !== "owner") {
    return res.status(403).json({ error: "仅家庭创建者可生成邀请码" });
  }

  const code = generateInviteCode();
  run("INSERT INTO invite_codes (id, code, family_id, created_by) VALUES (?, ?, ?, ?)", [
    uuidv4(), code, req.user.familyId, req.user.id,
  ]);

  res.json({ inviteCode: code });
});

// GET /api/family/invites - 查看邀请码列表
router.get("/invites", authMiddleware, requireFamily, (req, res) => {
  const codes = queryAll(
    "SELECT ic.*, u.display_name as used_by_name FROM invite_codes ic LEFT JOIN users u ON ic.used_by = u.id WHERE ic.family_id = ? ORDER BY ic.created_at DESC",
    [req.user.familyId]
  );
  res.json(codes);
});

// DELETE /api/family/member/:id - 移除家庭成员（仅创建者）
router.delete("/member/:id", authMiddleware, requireFamily, async (req, res) => {
  const user = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
  if (!user || user.role !== "owner") {
    return res.status(403).json({ error: "仅家庭创建者可移除成员" });
  }

  const target = queryOne("SELECT * FROM users WHERE id = ? AND family_id = ?", [req.params.id, req.user.familyId]);
  if (!target) return res.status(404).json({ error: "成员不存在" });
  if (target.role === "owner") return res.status(400).json({ error: "不能移除家庭创建者" });

  run("UPDATE users SET family_id = NULL, role = 'member' WHERE id = ?", [req.params.id]);
  res.json({ message: "已移除成员" });
});

function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

module.exports = router;
