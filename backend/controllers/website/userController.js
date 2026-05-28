const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const db = require('../../config/database');

const publicColumns = 'id, name, username, email, phone, photo, signature, role, is_verified, created_at, updated_at';

function uploadUrl(filename) {
  if (!filename) return null;
  return `${process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`}/uploads/${filename}`;
}

function mapUser(user) {
  return {
    ...user,
    photoUrl: uploadUrl(user.photo),
    signatureUrl: uploadUrl(user.signature),
  };
}

async function getAll(req, res) {
  try {
    const { role } = req.query;
    const params = [];
    let query = `SELECT ${publicColumns} FROM users`;

    if (role) {
      query += ' WHERE role = ?';
      params.push(role);
    }

    query += ' ORDER BY created_at DESC';
    const [rows] = await db.query(query, params);
    return res.json({ success: true, data: rows.map(mapUser) });
  } catch (error) {
    console.error('[web/user] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data user' });
  }
}

async function getById(req, res) {
  try {
    const [[user]] = await db.query(`SELECT ${publicColumns} FROM users WHERE id = ?`, [req.params.id]);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    const data = mapUser(user);
    return res.json({ success: true, data, ...data });
  } catch (error) {
    console.error('[web/user] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil user' });
  }
}

async function create(req, res) {
  try {
    const { name, username, email, phone, password, role, is_verified } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, username, email, dan password wajib diisi',
      });
    }

    const [[existing]] = await db.query(
      'SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1',
      [username, email]
    );

    if (existing) {
      return res.status(409).json({ success: false, message: 'Username atau email sudah digunakan' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (name, username, email, phone, password, role, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, username, email, phone || null, hashed, role || 'mahasiswa', is_verified === undefined ? 1 : is_verified]
    );

    const [[created]] = await db.query(`SELECT ${publicColumns} FROM users WHERE id = ?`, [result.insertId]);
    const data = mapUser(created);
    return res.status(201).json({
      success: true,
      message: 'User berhasil dibuat',
      data,
      ...data,
    });
  } catch (error) {
    console.error('[web/user] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat user',
      detail: error.message,
    });
  }
}

async function update(req, res) {
  try {
    const { name, username, email, phone, role, is_verified, password } = req.body;
    const [[existingUser]] = await db.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!existingUser) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }

    if (username || email) {
      const [[duplicate]] = await db.query(
        'SELECT id FROM users WHERE id != ? AND (username = ? OR email = ?) LIMIT 1',
        [req.params.id, username || '', email || '']
      );
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'Username atau email sudah digunakan' });
      }
    }

    const fields = [];
    const values = [];
    const set = (field, value) => {
      if (value !== undefined) {
        fields.push(`${field} = ?`);
        values.push(value);
      }
    };

    set('name', name);
    set('username', username);
    set('email', email);
    set('phone', phone);
    set('role', role);
    set('is_verified', is_verified);

    if (password) {
      fields.push('password = ?');
      values.push(await bcrypt.hash(password, 10));
    }

    if (fields.length) {
      values.push(req.params.id);
      await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    const [[updated]] = await db.query(`SELECT ${publicColumns} FROM users WHERE id = ?`, [req.params.id]);
    const data = mapUser(updated);
    return res.json({
      success: true,
      message: 'User berhasil diperbarui',
      data,
      ...data,
    });
  } catch (error) {
    console.error('[web/user] update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui user',
      detail: error.message,
    });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    return res.json({ success: true, message: 'User berhasil dihapus' });
  } catch (error) {
    console.error('[web/user] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus user' });
  }
}

async function resetPassword(req, res) {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Password user berhasil direset' });
  } catch (error) {
    console.error('[web/user] resetPassword error:', error);
    return res.status(500).json({ success: false, message: 'Gagal reset password' });
  }
}

async function getProfile(req, res) {
  req.params.id = req.user.id;
  return getById(req, res);
}

async function updateProfile(req, res) {
  req.params.id = req.user.id;
  return update(req, res);
}

async function updatePassword(req, res) {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'Semua field wajib diisi' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password baru dan konfirmasi tidak cocok' });
    }

    const [[user]] = await db.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }

    const valid = await bcrypt.compare(oldPassword, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Password lama tidak sesuai' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);

    return res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (error) {
    console.error('[web/user] updatePassword error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengubah password' });
  }
}

async function uploadPhoto(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Tidak ada file yang diupload' });
    }

    const [[user]] = await db.query('SELECT photo FROM users WHERE id = ?', [req.user.id]);
    if (user?.photo) {
      const oldPath = path.join(__dirname, '../../uploads', user.photo);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    await db.query('UPDATE users SET photo = ? WHERE id = ?', [req.file.filename, req.user.id]);
    const data = { photo: req.file.filename, photoUrl: uploadUrl(req.file.filename) };
    return res.json({
      success: true,
      message: 'Foto berhasil diupload',
      data,
      ...data,
    });
  } catch (error) {
    console.error('[web/user] uploadPhoto error:', error);
    return res.status(500).json({ success: false, message: 'Gagal upload foto' });
  }
}

async function deletePhoto(req, res) {
  try {
    const [[user]] = await db.query('SELECT photo FROM users WHERE id = ?', [req.user.id]);
    if (user?.photo) {
      const filePath = path.join(__dirname, '../../uploads', user.photo);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      await db.query('UPDATE users SET photo = NULL WHERE id = ?', [req.user.id]);
    }

    return res.json({ success: true, message: 'Foto berhasil dihapus' });
  } catch (error) {
    console.error('[web/user] deletePhoto error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus foto' });
  }
}

async function uploadSignature(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Tidak ada file tanda tangan yang diupload' });
    }

    const [[user]] = await db.query('SELECT signature FROM users WHERE id = ?', [req.user.id]);
    if (user?.signature) {
      const oldPath = path.join(__dirname, '../../uploads', user.signature);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    await db.query('UPDATE users SET signature = ? WHERE id = ?', [req.file.filename, req.user.id]);
    const data = {
      signature: req.file.filename,
      signatureUrl: uploadUrl(req.file.filename),
    };

    return res.json({
      success: true,
      message: 'Tanda tangan berhasil diupload',
      data,
      ...data,
    });
  } catch (error) {
    console.error('[web/user] uploadSignature error:', error);
    return res.status(500).json({ success: false, message: 'Gagal upload tanda tangan' });
  }
}

async function deleteSignature(req, res) {
  try {
    const [[user]] = await db.query('SELECT signature FROM users WHERE id = ?', [req.user.id]);
    if (user?.signature) {
      const filePath = path.join(__dirname, '../../uploads', user.signature);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      await db.query('UPDATE users SET signature = NULL WHERE id = ?', [req.user.id]);
    }

    return res.json({ success: true, message: 'Tanda tangan berhasil dihapus' });
  } catch (error) {
    console.error('[web/user] deleteSignature error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus tanda tangan' });
  }
}

module.exports = {
  create,
  deletePhoto,
  deleteSignature,
  getAll,
  getById,
  getProfile,
  remove,
  resetPassword,
  update,
  updatePassword,
  updateProfile,
  uploadPhoto,
  uploadSignature,
};
