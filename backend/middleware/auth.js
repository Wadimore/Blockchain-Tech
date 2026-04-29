const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
  }

  try {
    const token = authHeader.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (_err) {
    return res.status(401).json({
      success: false,
      message: 'Token tidak valid atau sudah kadaluarsa',
    });
  }
}

function roleOnly(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak',
      });
    }
    return next();
  };
}

authMiddleware.authMiddleware = authMiddleware;
authMiddleware.adminOnly = roleOnly('admin');
authMiddleware.akademikOnly = roleOnly('akademik', 'admin');
authMiddleware.dokterOnly = roleOnly('dokter', 'admin');
authMiddleware.roleOnly = roleOnly;

module.exports = authMiddleware;
