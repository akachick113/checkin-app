
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing API Keys in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function seedUsers() {
    console.log('Start seeding 10 users...');

    for (let i = 1; i <= 10; i++) {
        const email = `user${i}@app.com`; // Dummy email
        const password = '1';              // The requested password

        // Check if user exists (optional, or just try create and catch error)
        // createUser automatically handles duplicates (returns error)

        const { data, error } = await supabase.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true, // Auto confirm
            user_metadata: { display_name: `User ${i}` }
        });

        if (error) {
            console.log(`User ${email} already exists or error:`, error.message);
        } else {
            console.log(`Created user: ${email} (ID: ${data.user.id})`);
        }
    }

    console.log('Seeding completed.');
}

seedUsers();
