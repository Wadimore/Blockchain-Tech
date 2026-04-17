const jwt = require('jsonwebtoken');
require('dotenv').config();

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, username, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid atau expired' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya admin yang bisa mengakses' });
  }
  next();
}

function akademikOnly(req, res, next) {
  if (req.user.role !== 'akademik' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya akademik/admin yang bisa mengakses' });
  }
  next();
}

module.exports = { authMiddleware, adminOnly, akademikOnly };
