#!/usr/bin/env node
/**
 * NITHYA Yoga - Laptop Registered Accounts Directory Monitor
 * Run `npm run accounts` or `node scripts/view_accounts.js` on your laptop
 * to inspect who created accounts, unique mobile numbers, and trusted devices.
 */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dbPath = process.env.NITHYA_DB_PATH || path.join(__dirname, '..', 'nithya-yoga.sqlite');

if (!fs.existsSync(dbPath)) {
  console.log('Database file nithya-yoga.sqlite not found yet at:', dbPath);
  process.exit(0);
}

const db = new Database(dbPath, { readonly: true });

try {
  const rows = db.prepare(`
    SELECT id, name, username, email, phone, role, trusted_devices, created_at
    FROM trainers
    ORDER BY created_at DESC
  `).all();

  const historyCounts = db.prepare(`
    SELECT user_id, COUNT(*) AS calls
    FROM call_history
    GROUP BY user_id
  `).all();
  const callMap = Object.fromEntries(historyCounts.map(r => [r.user_id, r.calls]));

  console.log('\n==============================================================');
  console.log(` NITHYA Yoga — Registered Accounts Monitor (Total: ${rows.length})`);
  console.log('==============================================================');

  if (rows.length === 0) {
    console.log(' No user accounts have been registered in SQLite yet.');
  } else {
    const formatted = rows.map(r => {
      let devices = 0;
      try {
        const parsed = JSON.parse(r.trusted_devices || '[]');
        devices = Array.isArray(parsed) ? parsed.length : 0;
      } catch (_) {}
      return {
        Name: r.name,
        Username: r.username ? `@${r.username}` : '-',
        Mobile: r.phone || '-',
        Email: r.email,
        Role: r.role || 'trainer',
        TrustedDevices: devices,
        CallLogs: callMap[r.id] || 0,
        Created: r.created_at ? new Date(r.created_at).toLocaleString() : '-'
      };
    });
    console.table(formatted);
  }
} catch (err) {
  console.error('Error reading accounts table:', err.message);
  process.exit(1);
} finally {
  db.close();
}
