const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const db = new Database('./data/worktime.db');

const user = db.prepare('SELECT * FROM users WHERE name = ?').get('Admin');
console.log('User found:', !!user);
console.log('Password hash:', user.password_hash ? 'exists' : 'null');
console.log('Verify 3128:', bcrypt.compareSync('3128', user.password_hash));
