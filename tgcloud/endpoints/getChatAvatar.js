import { api, db, EndpointError } from 'sdk';
import { eq } from 'sdk/db';
import { fpConversations, fpUsers } from '../schema.js';
import { syncTelegramUser } from '../lib/auth.js';

function toBase64(bytes) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    result += alphabet[a >> 2];
    result += alphabet[((a & 3) << 4) | (b >> 4)];
    result += i + 1 < bytes.length ? alphabet[((b & 15) << 2) | (c >> 6)] : '=';
    result += i + 2 < bytes.length ? alphabet[c & 63] : '=';
  }
  return result;
}

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);
  const conversationId = Number(input?.conversationId);
  if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
    throw new EndpointError('Неправильний номер чату.');
  }

  const conversation = await db.select().from(fpConversations)
    .where(eq(fpConversations.id, conversationId)).get();

  if (!conversation ||
      (conversation.buyerId !== user.tgId && conversation.sellerId !== user.tgId)) {
    throw new EndpointError('Немає доступу до цього чату.');
  }

  const otherId = conversation.buyerId === user.tgId
    ? conversation.sellerId : conversation.buyerId;
  const otherUser = await db.select().from(fpUsers)
    .where(eq(fpUsers.tgId, otherId)).get();

  if (!otherUser) return { avatar: null };

  try {
    const result = await api.getUserProfilePhotos({ user_id: otherId, limit: 1 });
    const sizes = result?.photos?.[0] || [];
    if (!sizes.length) return { avatar: null };

    const photo = sizes.reduce((best, current) =>
      current.width * current.height > best.width * best.height ? current : best
    );
    const bytes = await api.getFileContent(photo.file_id);
    if (!bytes?.length) return { avatar: null };

    return { avatar: 'data:image/jpeg;base64,' + toBase64(bytes) };
  } catch (error) {
    console.error('FunPrice getChatAvatar error:', error);
    return { avatar: null };
  }
}
