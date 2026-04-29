const db = require('../../config/database');

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT *,
              CASE
                WHEN created_at >= NOW() - INTERVAL 1 MINUTE THEN 'Baru saja'
                WHEN created_at >= NOW() - INTERVAL 1 HOUR THEN CONCAT(TIMESTAMPDIFF(MINUTE, created_at, NOW()), ' menit lalu')
                WHEN created_at >= NOW() - INTERVAL 1 DAY THEN CONCAT(TIMESTAMPDIFF(HOUR, created_at, NOW()), ' jam lalu')
                WHEN created_at >= NOW() - INTERVAL 7 DAY THEN CONCAT(TIMESTAMPDIFF(DAY, created_at, NOW()), ' hari lalu')
                ELSE DATE_FORMAT(created_at, '%d %M %Y')
              END AS tanggal_relative
       FROM notifikasi
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[mobile/notifikasi] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function markRead(req, res) {
  try {
    const [result] = await db.query(
      'UPDATE notifikasi SET dibaca = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notifikasi tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Notifikasi ditandai dibaca' });
  } catch (error) {
    console.error('[mobile/notifikasi] markRead error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function markAllRead(req, res) {
  try {
    await db.query('UPDATE notifikasi SET dibaca = 1 WHERE user_id = ?', [req.user.id]);
    return res.json({ success: true, message: 'Semua notifikasi ditandai dibaca' });
  } catch (error) {
    console.error('[mobile/notifikasi] markAllRead error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = {
  getAll,
  markAllRead,
  markRead,
  tandaiBaca: markRead,
};
