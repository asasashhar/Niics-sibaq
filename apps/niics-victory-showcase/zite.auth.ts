import { ziteAuth } from 'zitejs/auth/server';
import { zite } from 'zitejs/db';

async function isAdminEmail(email: string) {
  const { records } = await zite.adminEmails.findAll({ filters: { email: { contains: email } }, limit: 50 });
  return records.some(r => (r.email ?? '').toLowerCase() === email.toLowerCase());
}

export default ziteAuth({
  hooks: {
    // Sign-up is closed; only emails in the Admin Emails table can get an account.
    async beforeSignUp(input) {
      return (await isAdminEmail(input.email))
        ? { allow: true }
        : { deny: true, reason: 'Only NIICS admins can sign in here.' };
    },
  },
});
