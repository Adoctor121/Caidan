const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { queryOne, run, queryAll, transaction } = require("../models/db");
const { authMiddleware, requireFamily } = require("../middleware/auth");

const router = express.Router();

// GET /api/orders - 获取家庭订单列表
router.get("/", authMiddleware, requireFamily, (req, res) => {
  const { memberId } = req.query;

  let sql = "SELECT * FROM orders WHERE family_id = ?";
  const params = [req.user.familyId];

  if (memberId && memberId !== "all") {
    sql += " AND user_id = ?";
    params.push(memberId);
  }

  sql += " ORDER BY created_at DESC";

  const orders = queryAll(sql, params);

  // Attach items to each order
  const result = orders.map((order) => {
    const items = queryAll("SELECT * FROM order_items WHERE order_id = ?", [order.id]);
    return { ...order, items };
  });

  res.json(result);
});

// POST /api/orders - 提交订单
router.post("/", authMiddleware, requireFamily, (req, res) => {
  const { items, note } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ error: "请至少选择一个菜品" });
  }

  // Validate items belong to the family
  for (const item of items) {
    if (!item.dishId || !item.quantity || item.quantity <= 0) {
      return res.status(400).json({ error: "订单数据无效" });
    }
    const dish = queryOne("SELECT * FROM dishes WHERE id = ? AND family_id = ?", [
      item.dishId, req.user.familyId,
    ]);
    if (!dish) {
      return res.status(400).json({ error: `菜品 ${item.dishId} 不存在` });
    }
  }

  const user = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
  const orderId = uuidv4();

  let result = null;

  transaction(() => {
    // Calculate total
    let total = 0;
    const orderItems = items.map((item) => {
      const dish = queryOne("SELECT * FROM dishes WHERE id = ?", [item.dishId]);
      const subtotal = dish.price * item.quantity;
      total += subtotal;
      return {
        id: uuidv4(),
        orderId,
        dishId: item.dishId,
        dishName: dish.name,
        price: dish.price,
        quantity: item.quantity,
      };
    });

    // Insert order
    run(
      "INSERT INTO orders (id, family_id, user_id, user_name, user_color, note, total) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [orderId, req.user.familyId, req.user.id, user.display_name, user.avatar_color, note || "", total]
    );

    // Insert items
    for (const item of orderItems) {
      run(
        "INSERT INTO order_items (id, order_id, dish_id, dish_name, price, quantity) VALUES (?, ?, ?, ?, ?, ?)",
        [item.id, item.orderId, item.dishId, item.dishName, item.price, item.quantity]
      );
    }

    result = {
      id: orderId,
      familyId: req.user.familyId,
      userId: req.user.id,
      userName: user.display_name,
      userColor: user.avatar_color,
      note: note || "",
      total,
      items: orderItems,
    };
  });

  res.status(201).json(result);
});

// GET /api/orders/:id - 获取订单详情
router.get("/:id", authMiddleware, requireFamily, (req, res) => {
  const order = queryOne("SELECT * FROM orders WHERE id = ? AND family_id = ?", [
    req.params.id, req.user.familyId,
  ]);
  if (!order) return res.status(404).json({ error: "订单不存在" });

  const items = queryAll("SELECT * FROM order_items WHERE order_id = ?", [order.id]);
  res.json({ ...order, items });
});

// DELETE /api/orders/:id - 删除订单
router.delete("/:id", authMiddleware, requireFamily, (req, res) => {
  const order = queryOne("SELECT * FROM orders WHERE id = ? AND family_id = ?", [
    req.params.id, req.user.familyId,
  ]);
  if (!order) return res.status(404).json({ error: "订单不存在" });

  transaction(() => {
    run("DELETE FROM order_items WHERE order_id = ?", [req.params.id]);
    run("DELETE FROM orders WHERE id = ?", [req.params.id]);
  });

  res.json({ message: "已删除" });
});

module.exports = router;
