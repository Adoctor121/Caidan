const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { queryOne, run, queryAll } = require("../models/db");
const { authMiddleware, requireFamily } = require("../middleware/auth");

const router = express.Router();

// GET /api/dishes - 获取家庭菜品列表
router.get("/", authMiddleware, requireFamily, (req, res) => {
  const dishes = queryAll(
    "SELECT * FROM dishes WHERE family_id = ? ORDER BY category, name",
    [req.user.familyId]
  );
  res.json(dishes);
});

// GET /api/dishes/:id - 获取单个菜品
router.get("/:id", authMiddleware, requireFamily, (req, res) => {
  const dish = queryOne("SELECT * FROM dishes WHERE id = ? AND family_id = ?", [
    req.params.id, req.user.familyId,
  ]);
  if (!dish) return res.status(404).json({ error: "菜品不存在" });
  res.json(dish);
});

// POST /api/dishes - 添加菜品
router.post("/", authMiddleware, requireFamily, (req, res) => {
  const { name, price, category, image, description } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ error: "名称、价格和分类为必填项" });
  }
  if (price <= 0) {
    return res.status(400).json({ error: "请输入有效价格" });
  }

  const id = uuidv4();
  run(
    "INSERT INTO dishes (id, family_id, name, price, category, image, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, req.user.familyId, name, price, category, image || "", description || "", req.user.id]
  );

  const dish = queryOne("SELECT * FROM dishes WHERE id = ?", [id]);
  res.status(201).json(dish);
});

// PUT /api/dishes/:id - 更新菜品
router.put("/:id", authMiddleware, requireFamily, (req, res) => {
  const { name, price, category, image, description } = req.body;

  const existing = queryOne("SELECT * FROM dishes WHERE id = ? AND family_id = ?", [
    req.params.id, req.user.familyId,
  ]);
  if (!existing) return res.status(404).json({ error: "菜品不存在" });

  run(
    "UPDATE dishes SET name = ?, price = ?, category = ?, image = ?, description = ? WHERE id = ?",
    [
      name || existing.name,
      price || existing.price,
      category || existing.category,
      image !== undefined ? image : existing.image,
      description !== undefined ? description : existing.description,
      req.params.id,
    ]
  );

  const dish = queryOne("SELECT * FROM dishes WHERE id = ?", [req.params.id]);
  res.json(dish);
});

// DELETE /api/dishes/:id - 删除菜品
router.delete("/:id", authMiddleware, requireFamily, (req, res) => {
  const existing = queryOne("SELECT * FROM dishes WHERE id = ? AND family_id = ?", [
    req.params.id, req.user.familyId,
  ]);
  if (!existing) return res.status(404).json({ error: "菜品不存在" });

  run("DELETE FROM dishes WHERE id = ?", [req.params.id]);
  res.json({ message: "已删除" });
});

module.exports = router;
