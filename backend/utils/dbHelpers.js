const crypto = require('crypto');

const columnCache = new Map();

function normalizeDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function normalizeDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function endOfLocalDay(value) {
  if (!value) return null;

  let date;
  const raw = value instanceof Date ? null : String(value).slice(0, 10);
  const match = raw && /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);

  if (match) {
    date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  } else {
    date = new Date(value);
  }

  if (!Number.isFinite(date.getTime())) return null;
  date.setHours(23, 59, 59, 999);
  return date;
}

function isPastEndOfDate(value, now = new Date()) {
  const endDate = endOfLocalDay(value);
  return Boolean(endDate && now > endDate);
}

function makeId() {
  return crypto.randomUUID();
}

async function getTableColumns(db, tableName) {
  if (columnCache.has(tableName)) return columnCache.get(tableName);

  const [rows] = await db.query(`SHOW COLUMNS FROM \`${tableName}\``);
  const columns = rows.reduce((acc, row) => {
    acc[row.Field] = row;
    return acc;
  }, {});

  columnCache.set(tableName, columns);
  return columns;
}

async function tableHasColumn(db, tableName, columnName) {
  const columns = await getTableColumns(db, tableName);
  return Boolean(columns[columnName]);
}

async function enumAllows(db, tableName, columnName, value) {
  const columns = await getTableColumns(db, tableName);
  const column = columns[columnName];
  if (!column || !column.Type || !column.Type.startsWith('enum(')) return true;
  return column.Type.includes(`'${value}'`);
}

function publicUser(user, profile = null) {
  const result = {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    photo: user.photo,
    role: user.role,
    is_verified: user.is_verified,
    created_at: user.created_at,
  };

  if (profile) {
    result.nim = profile.nim;
    result.fakultas = profile.fakultas;
    result.jurusan = profile.jurusan;
    result.angkatan = profile.angkatan;
    result.semester = profile.semester;
    result.tanggal_lahir = normalizeDate(profile.tanggal_lahir);
    result.jenis_kelamin = profile.jenis_kelamin;
    result.alamat = profile.alamat;
    result.riwayat = profile.riwayat;
    result.status_aktif = profile.status_aktif;
  }

  return result;
}

function toDateOnly(value) {
  return normalizeDate(value);
}

function toDateTime(value) {
  return normalizeDateTime(value);
}

module.exports = {
  enumAllows,
  getTableColumns,
  isPastEndOfDate,
  makeId,
  publicUser,
  tableHasColumn,
  toDateOnly,
  toDateTime,
};
