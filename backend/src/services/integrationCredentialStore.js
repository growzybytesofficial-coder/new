import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { query } from '../config/db.js';

const encryptionKey = () => {
  const configuredKey = process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!configuredKey || configuredKey.length < 32) {
    const error = new Error('Set INTEGRATION_ENCRYPTION_KEY to a random value of at least 32 characters');
    error.statusCode = 503;
    throw error;
  }
  return createHash('sha256').update(configuredKey).digest();
};

const encrypt = (value) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return { ciphertext: ciphertext.toString('base64'), iv: iv.toString('hex'), authTag: cipher.getAuthTag().toString('hex') };
};

const decrypt = (record) => {
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(record.credentialIv, 'hex'));
  decipher.setAuthTag(Buffer.from(record.credentialAuthTag, 'hex'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(record.credentialCiphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');
  return JSON.parse(plaintext);
};

export const getIntegrationRecord = async (provider) => {
  const [rows] = await query('SELECT * FROM integration_credentials WHERE provider = ? LIMIT 1', [provider]);
  if (!rows[0]) return null;
  return {
    credentials: decrypt(rows[0]),
    settings: typeof rows[0].settings === 'string' ? JSON.parse(rows[0].settings) : rows[0].settings || {},
  };
};

export const saveIntegrationRecord = async (provider, credentials, settings = {}) => {
  const encrypted = encrypt(credentials);
  await query(
    `INSERT INTO integration_credentials
      (provider, credentialCiphertext, credentialIv, credentialAuthTag, settings)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE credentialCiphertext = VALUES(credentialCiphertext),
       credentialIv = VALUES(credentialIv), credentialAuthTag = VALUES(credentialAuthTag),
       settings = VALUES(settings)`,
    [provider, encrypted.ciphertext, encrypted.iv, encrypted.authTag, JSON.stringify(settings)]
  );
};

export const updateIntegrationSettings = async (provider, settings) => {
  await query('UPDATE integration_credentials SET settings = ? WHERE provider = ?', [JSON.stringify(settings), provider]);
};

export const deleteIntegrationRecord = async (provider) => {
  await query('DELETE FROM integration_credentials WHERE provider = ?', [provider]);
};
