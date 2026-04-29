const db = require('../config/database');
const { makeId } = require('../utils/dbHelpers');

async function sendExpoPush(pushToken, { title, body, data = {} }) {
  if (!pushToken || !pushToken.startsWith('ExponentPushToken[')) return false;

  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to: pushToken, title, body, data, sound: 'default' }),
    });
    const json = await res.json();
    return json?.data?.status === 'ok';
  } catch (err) {
    console.error('[push] sendExpoPush error:', err.message);
    return false;
  }
}

async function notifyUser(userId, { judul, pesan, tipe = 'info', sks_id = null, pushTitle, pushBody, pushData = {} }) {
  if (!userId) return;

  try {
    // 1. Insert in-app notifikasi
    await db.query(
      `INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, sks_id) VALUES (?, ?, ?, ?, ?, ?)`,
      [makeId(), userId, judul, pesan, tipe, sks_id]
    );

    // 2. Kirim push notification jika user punya token
    const [[user]] = await db.query('SELECT push_token FROM users WHERE id = ?', [userId]);
    if (user?.push_token) {
      await sendExpoPush(user.push_token, {
        title: pushTitle || judul,
        body: pushBody || pesan,
        data: pushData,
      });
    }
  } catch (err) {
    // jangan gagalkan request utama hanya karena notif error
    console.error('[push] notifyUser error:', err.message);
  }
}

module.exports = { notifyUser, sendExpoPush };
