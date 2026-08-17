const Database = require('better-sqlite3');
const db = new Database('./data/worktime.db');
console.log('Tables:');
console.log(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all());
console.log('Users:');
console.log(db.prepare('SELECT name, password_hash, is_admin FROM users').all());
