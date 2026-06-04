// src/utils/db.js — IndexedDB wrapper (ES module)

const DB_NAME = 'eia-track-db';
const DB_VERSION = 1;
const STORES = { USERS: 'users', SESSIONS: 'sessions', SETTINGS: 'settings' };
let db = null;

async function openDB() {
  if (db) return db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains(STORES.USERS)) {
        const u = d.createObjectStore(STORES.USERS, { keyPath: 'id', autoIncrement: true });
        u.createIndex('username', 'username', { unique: true });
      }
      if (!d.objectStoreNames.contains(STORES.SESSIONS)) {
        d.createObjectStore(STORES.SESSIONS, { keyPath: 'token' });
      }
      if (!d.objectStoreNames.contains(STORES.SETTINGS)) {
        d.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => { db = req.result; resolve(db); };
    req.onerror = () => reject(req.error);
  });
}

function p(req) { return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); }); }

async function getStore(name, mode = 'readonly') {
  const database = await openDB();
  return database.transaction(name, mode).objectStore(name);
}

async function getAll(store) { return p((await getStore(store)).getAll()); }
async function get(store, key) { return p((await getStore(store)).get(key)); }
async function put(store, val) { return p((await getStore(store, 'readwrite')).put(val)); }
async function add(store, val) { return p((await getStore(store, 'readwrite')).add(val)); }
async function del(store, key) { return p((await getStore(store, 'readwrite')).delete(key)); }

async function seedDefaultUser() {
  await openDB();
  const users = await getAll(STORES.USERS);
  if (users.length === 0) {
    await add(STORES.USERS, { username: 'admin', email: 'admin@ema.gov.zw', passwordHash: btoa('Admin@EMA2025'), fullName: 'EMA Administrator', department: 'Strategic Planning, M&E and Compliance', role: 'admin', createdAt: new Date().toISOString() });
    await add(STORES.USERS, { username: 'analyst', email: 'analyst@ema.gov.zw', passwordHash: btoa('Analyst@EMA2025'), fullName: 'M&E Analyst', department: 'Strategic Planning, M&E and Compliance', role: 'analyst', createdAt: new Date().toISOString() });
  }
}

export { openDB, getAll, get, put, add, del, STORES, seedDefaultUser };
