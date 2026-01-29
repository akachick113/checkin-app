#!/usr/bin/env node

/**
 * Generate SHA-256 hash for admin password
 * Usage: node scripts/generate-password-hash.js your_password
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const crypto = require('crypto')

const password = process.argv[2]

if (!password) {
  console.error('❌ Error: Please provide a password')
  console.log('\nUsage:')
  console.log('  node scripts/generate-password-hash.js your_password')
  console.log('\nExample:')
  console.log('  node scripts/generate-password-hash.js MySecurePassword123')
  process.exit(1)
}

const hash = crypto.createHash('sha256').update(password).digest('hex')

console.log('\n✅ Password hash generated successfully!\n')
console.log('Password:', password)
console.log('Hash:', hash)
console.log('\nAdd this to your .env.local file:')
console.log(`ADMIN_PASSWORD_HASH=${hash}`)
console.log('\n⚠️  Keep this hash secure and never commit it to git!')
