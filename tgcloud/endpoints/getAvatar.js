import { api } from 'sdk';
import { syncTelegramUser, publicUser } from '../lib/auth.js';

function toBase64(bytes) {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  let result = '';

  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;

    result += alphabet[a >> 2];

    result += alphabet[
      ((a & 3) << 4) | (b >> 4)
    ];

    result += i + 1 < bytes.length
      ? alphabet[((b & 15) << 2) | (c >> 6)]
      : '=';

    result += i + 2 < bytes.length
      ? alphabet[c & 63]
      : '=';
  }

  return result;
}

export default async function (input, ctx) {
  // Створюємо або оновлюємо користувача в базі.
  const user = await syncTelegramUser(ctx);

  // У відповіді немає Telegram ID.
  const profile = publicUser(user);

  try {
    const result = await api.getUserProfilePhotos({
      user_id: user.tgId,
      limit: 1
    });

    const sizes = result?.photos?.[0] || [];

    if (!sizes.length) {
      return {
        avatar: null,
        profile
      };
    }

    const photo = sizes.reduce((best, current) => {
      const currentArea = current.width * current.height;
      const bestArea = best.width * best.height;

      return currentArea > bestArea
        ? current
        : best;
    });

    const bytes = await api.getFileContent(photo.file_id);

    if (!bytes?.length) {
      return {
        avatar: null,
        profile
      };
    }

    return {
      avatar: 'data:image/jpeg;base64,' + toBase64(bytes),
      profile
    };

  } catch (error) {
    console.error('FunPrice getAvatar error:', error);

    return {
      avatar: null,
      profile
    };
  }
}
