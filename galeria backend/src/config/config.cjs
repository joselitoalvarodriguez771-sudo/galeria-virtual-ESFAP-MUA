const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const username = process.env.DB_USER;
const password = process.env.DB_PASSWORD || '';
const database = process.env.DB_NAME;
const host = process.env.DB_HOST || '127.0.0.1';
const rawPort = process.env.DB_PORT || '3306';
const port = Number(rawPort);
const hostsLocales = new Set(['localhost', '127.0.0.1', '::1']);

const missingSettings = Object.entries({ username, database })
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missingSettings.length > 0) {
  throw new Error(
    `Faltan datos de conexión MySQL local en el entorno: ${missingSettings.join(', ')}. ` +
    'Configura DB_USER y DB_NAME en galeria backend/.env.'
  );
}

if (!hostsLocales.has(host.toLowerCase())) {
  throw new Error('DB_HOST debe apuntar a MySQL local: localhost, 127.0.0.1 o ::1.');
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT debe ser un puerto válido.');
}

const config = {
  username,
  password,
  database,
  host,
  port,
  dialect: 'mysql',
  pool: {
    max: 2,
    min: 0,
    acquire: 30000,
    idle: 10000,
    evict: 1000
  }
};

module.exports = {
  development: config,
  test: config,
  production: config
};
