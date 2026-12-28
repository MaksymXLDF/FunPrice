import { syncTelegramUser, publicUser, ADMIN_TELEGRAM_ID } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);

  return {
    profile: publicUser(user),
    isAdmin: user.tgId === ADMIN_TELEGRAM_ID
  };
}
