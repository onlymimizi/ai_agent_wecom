const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const QWEN_API_BASE = process.env.QWEN_API_BASE || 'https://dashscope.aliyuncs.com/compatible-mode';
const QWEN_API_KEY = process.env.QWEN_API_KEY || '';

const CACHE_DIR = path.join(__dirname, 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'file-cache.json');

function ensureCache() {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
  if (!fs.existsSync(CACHE_FILE)) fs.writeFileSync(CACHE_FILE, JSON.stringify({}), 'utf-8');
}
function readCache() { ensureCache(); return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8')); }
function writeCache(obj) { fs.writeFileSync(CACHE_FILE, JSON.stringify(obj, null, 2), 'utf-8'); }

function sha256File(filePath) {
  const h = crypto.createHash('sha256');
  const buf = fs.readFileSync(filePath);
  h.update(buf);
  return h.digest('hex');
}

async function uploadFileToQwen(filePath, filename) {
  if (!QWEN_API_KEY) throw new Error('缺少 QWEN_API_KEY');
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), filename);
  form.append('purpose', 'file-extract');
  
  console.log(`Uploading to QWEN API: ${QWEN_API_BASE}/v1/files`);
  console.log(`Filename: ${filename}, Size: ${fs.statSync(filePath).size} bytes`);
  
  try {
    const { data } = await axios.post(`${QWEN_API_BASE}/v1/files`, form, {
      headers: { Authorization: `Bearer ${QWEN_API_KEY}`, ...form.getHeaders() },
      timeout: 60000,
    });
    console.log('QWEN API Response:', data);
    return data.id; // file-id
  } catch (error) {
    if (error.response) {
      console.error('QWEN API Error Response:', error.response.status, error.response.data);
      throw new Error(`QWEN API Error: ${JSON.stringify(error.response.data)}`);
    }
    throw error;
  }
}

async function getOrUpload(filePath, filename) {
  ensureCache();
  const hash = sha256File(filePath);
  const cache = readCache();
  if (cache[hash]?.file_id) {
    return { file_id: cache[hash].file_id, hash, cached: true };
  }
  const file_id = await uploadFileToQwen(filePath, filename);
  cache[hash] = { file_id, filename, size: fs.statSync(filePath).size, uploaded_at: Date.now() };
  writeCache(cache);
  return { file_id, hash, cached: false };
}

module.exports = { getOrUpload, uploadFileToQwen, sha256File };