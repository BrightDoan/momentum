// Lưu ảnh minh chứng (vuông 1:1 nén JPEG) bằng IndexedDB, tách biệt hoàn toàn theo từng userId (v2.2).
import { pad, addDays, today } from './store.js';

const DB_NAME = 'momentum_photos_v1';
const STORE = 'photos';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const s = db.createObjectStore(STORE, { keyPath: 'id' });
        s.createIndex('weekId', 'weekId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const belongsTo = (p, userId) => (p.userId || 'u_default') === (userId || 'u_default');

// Trả về ngày Thứ 2 đầu tuần (YYYY-MM-DD) làm mã tuần.
export function weekId(d = today()) {
  const offset = (d.getDay() + 6) % 7;
  const mon = addDays(d, -offset);
  return `${mon.getFullYear()}-${pad(mon.getMonth() + 1)}-${pad(mon.getDate())}`;
}

export async function savePhoto(photo) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(photo);
    tx.oncomplete = () => resolve(photo);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePhoto(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPhotos(userId = 'u_default') {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result || []).filter(p => belongsTo(p, userId)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhotosByWeek(wk, userId = 'u_default') {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const idx = store.index('weekId');
    const req = idx.openCursor(IDBKeyRange.only(wk));
    req.onsuccess = () => {
      const cur = req.result;
      if (cur) {
        if (belongsTo(cur.value, userId)) cur.delete();
        cur.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllPhotos(userId = 'u_default') {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (cur) {
        if (belongsTo(cur.value, userId)) cur.delete();
        cur.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Cắt giữa hình vuông 1:1 và nén JPEG 640x640 (~50KB/ảnh).
export function cropSquareDataUrl(file, size = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const s = Math.min(img.width, img.height);
        const sx = (img.width - s) / 2;
        const sy = (img.height - s) / 2;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = e => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

// Xuất ảnh ghép (Collage) các ảnh vuông bo tròn của tuần thành 1 file PNG.
export async function buildWeeklyCollage(photos, titleText) {
  const list = photos.slice(0, 9);
  const cols = list.length <= 1 ? 1 : list.length <= 4 ? 2 : 3;
  const rows = Math.ceil(list.length / cols);
  const tile = 320, gap = 22, padX = 36, headH = 104, footH = 48;
  const W = padX * 2 + cols * tile + (cols - 1) * gap;
  const H = headH + rows * tile + (rows - 1) * gap + footH;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#111113';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#F4F1E8';
  ctx.font = '900 32px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('MOMENTUM RECAP', padX, 52);
  ctx.fillStyle = '#9E9B93';
  ctx.font = '700 18px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(titleText, padX, 82);

  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const col = i % cols, row = Math.floor(i / cols);
    const x = padX + col * (tile + gap), y = headH + row * (tile + gap);
    const img = await loadImg(p.dataUrl);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, tile, tile, 42);
    ctx.clip();
    if (img) ctx.drawImage(img, x, y, tile, tile);
    else { ctx.fillStyle = p.habitColor || '#6C4CF1'; ctx.fillRect(x, y, tile, tile); }
    const grad = ctx.createLinearGradient(0, y + tile - 80, 0, y + tile);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + tile - 80, tile, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(String(p.habitName || '').slice(0, 24), x + 16, y + tile - 22);
    ctx.restore();
  }
  return c.toDataURL('image/png');
}
