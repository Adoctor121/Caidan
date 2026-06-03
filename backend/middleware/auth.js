const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "family-menu-secret-key-change-in-production";

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      familyId: user.family_id,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "未登录，请先登录" });
  }

  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "登录已过期，请重新登录" });
  }
}

// Middleware: require user to belong to a family
function requireFamily(req, res, next) {
  if (!req.user.familyId) {
    return res.status(403).json({ error: "请先创建或加入一个家庭" });
  }
  next();
}

// Middleware: require user to be family owner
function requireOwner(req, res, next) {
  if (req.user.role !== "owner") {
    return res.status(403).json({ error: "仅限家庭创建者执行此操作" });
  }
  next();
}

module.exports = { generateToken, authMiddleware, requireFamily, requireOwner, JWT_SECRET };
