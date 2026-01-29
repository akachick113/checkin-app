# 🚀 Setup Guide - Team Check-in App

## 📋 Prerequisites

- Node.js 18+ installed
- Supabase account (free tier is fine)
- Git (optional, for version control)

---

## 🔧 Initial Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Supabase

#### 2.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for database to provision (~2 minutes)

#### 2.2 Run Database Migrations

In your Supabase SQL Editor, run these files in order:

**Step 1**: Run `supabase_schema.sql`
- Creates `checkins` table
- Sets up storage bucket
- Configures initial RLS policies

**Step 2**: Run `supabase_update_phase2.sql`
- Adds `type` column (check-in/check-out)
- Creates cleanup function

**Step 3**: Run `supabase_security_fix.sql` ⚠️ **IMPORTANT**
- Adds DELETE/UPDATE security policies
- Creates audit logging
- Prevents unauthorized data deletion

#### 2.3 Get API Keys

1. Go to Project Settings → API
2. Copy these values:
   - `Project URL` → You'll need this
   - `anon public` key → You'll need this

### 3. Configure Environment Variables

#### 3.1 Create `.env.local` file

```bash
cp .env.example .env.local
```

#### 3.2 Fill in your values

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# Admin Authentication
# Generate hash with: echo -n "your_password" | openssl dgst -sha256
ADMIN_PASSWORD_HASH=your_sha256_hash_here
```

#### 3.3 Generate Admin Password Hash

**Option 1: Using Command Line (Mac/Linux)**
```bash
echo -n "my_secure_password" | openssl dgst -sha256
```

**Option 2: Using Online Tool**
- Go to: https://emn178.github.io/online-tools/sha256.html
- Enter your desired password
- Copy the hash

**Example**:
- Password: `1234`
- Hash: `03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4`

⚠️ **Security Note**: Use a strong password for production!

---

## 🏃 Running the App

### Development Mode

```bash
npm run dev
```

App will be available at: http://localhost:3000

### Production Build

```bash
npm run build
npm start
```

---

## 🧪 Testing the Setup

### 1. Test User Flow
1. Go to http://localhost:3000
2. Enter your name
3. Click "Vào Ca" or "Tan Ca"
4. Upload a test image
5. Check if it appears in the feed

### 2. Test Admin Panel
1. Go to http://localhost:3000/admin
2. Enter your admin password
3. Verify you can:
   - See all check-ins
   - Filter by date/type
   - Export to Excel
   - Delete records (with audit logging)

### 3. Test Security (Optional but Recommended)

Open browser console and try these attacks:

**Test 1: Try to delete without auth**
```javascript
// Should FAIL with RLS policy error
const supabase = createClient(SUPABASE_URL, ANON_KEY)
await supabase.from('checkins').delete().eq('id', 'some-id')
// Expected: Error - RLS policy violation
```

**Test 2: Check admin password is not exposed**
```javascript
// Search for hardcoded password in source
// Should NOT find "1234" or any password in client code
```

---

## 🔒 Security Checklist

Before deploying to production, verify:

- [ ] Admin password hash is in `.env.local` (NOT in code)
- [ ] `.env.local` is in `.gitignore` (never commit secrets!)
- [ ] Database RLS policies are active (run `supabase_security_fix.sql`)
- [ ] Storage delete policy is active
- [ ] Audit logging is working (check `audit_log` table)
- [ ] Test unauthorized delete fails
- [ ] Admin session expires after 8 hours
- [ ] File upload validation works (try uploading PDF, EXE, large files)

---

## 📝 What Got Fixed

This setup includes fixes for all critical bugs found in the test report:

### 🔴 CRITICAL FIXES
✅ **BUG #1**: Admin password moved to server-side API with hashing
✅ **BUG #2**: User authentication improved (basic localStorage for now)
✅ **BUG #3**: Database DELETE/UPDATE policies added

### 🟠 HIGH PRIORITY FIXES
✅ **BUG #4**: Error handling added to all fetch operations
✅ **BUG #5**: Transaction rollback on upload failure
✅ **BUG #6**: Pagination limit added (50 records)
✅ **BUG #7**: Fixed realtime subscription memory leak
✅ **BUG #8**: File type and size validation
✅ **BUG #9**: Server-side session detection
✅ **BUG #10**: Shared type definitions
✅ **BUG #11**: Storage delete policy

### 🟡 MEDIUM FIXES
✅ **BUG #12**: Accessibility - zoom enabled

---

## 🚀 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project to Vercel
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `ADMIN_PASSWORD_HASH`
4. Deploy!

### Environment Variables in Vercel
```
Settings → Environment Variables → Add:
- NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
- NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
- ADMIN_PASSWORD_HASH=your_hash
```

---

## 🐛 Troubleshooting

### Issue: "Failed to fetch checkins"
- Check Supabase URL and API key are correct
- Verify RLS policies are active
- Check browser console for specific errors

### Issue: "Admin login fails with correct password"
- Verify password hash is generated correctly
- Check `ADMIN_PASSWORD_HASH` in `.env.local`
- Restart dev server after changing `.env.local`

### Issue: "Cannot delete records"
- Run `supabase_security_fix.sql` migration
- Check you're logged in as admin
- Verify RLS policies exist: `SELECT * FROM pg_policies WHERE tablename = 'checkins'`

### Issue: "Image upload fails"
- Check storage bucket `checkin-images` exists
- Verify storage policies are active
- Check file size is under 10MB
- Try different image format (JPG, PNG, WebP)

---

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [TEST_REPORT.md](./TEST_REPORT.md) - Comprehensive bug report

---

## 🎯 Next Steps (Optional Improvements)

After basic setup works, consider:

1. **Real User Authentication**: Implement Supabase Auth with email/password
2. **Toast Notifications**: Replace `alert()` with `sonner` library
3. **Infinite Scroll**: Add pagination UI for large datasets
4. **PWA Features**: Add offline support and service worker
5. **Internationalization**: Add multi-language support with `next-intl`
6. **Error Boundary**: Add React error boundaries for better error handling
7. **Analytics**: Add simple analytics to track usage

---

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. Review `TEST_REPORT.md` for known issues
3. Check Supabase logs in dashboard
4. Check browser console for errors

---

**Last Updated**: 2026-01-28
**Version**: 1.0.0 (Security Fixed)
