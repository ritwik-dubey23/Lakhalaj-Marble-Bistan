import bcrypt from 'bcryptjs';

const password = process.argv[2];

if (!password || password.trim().length < 8) {
  console.error('Usage: node scripts/hash-admin-password.mjs "<password-min-8-chars>"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password.trim(), 12);
const base64Safe = `base64:${Buffer.from(hash, 'utf8').toString('base64')}`;

console.log('\nGenerated bcrypt password hash (cost 12):');
console.log(`ADMIN_PASSWORD_HASH='${hash}'`);
console.log('\nOr base64-wrapped (avoids $ expansion in env managers):');
console.log(`ADMIN_PASSWORD_HASH=${base64Safe}\n`);
