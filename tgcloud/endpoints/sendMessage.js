import { db, api, EndpointError } from 'sdk';
import { eq } from 'sdk/db';
import { fpConversations, fpMessages, fpUsers } from '../schema.js';
import { syncTelegramUser } from '../lib/auth.js';

const APP_URL = 'https://app9067845723.tgcloud.ai/';
const COOLDOWN_SECONDS = 5;

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);
  const conversationId = Number(input?.conversationId);
  const body = String(input?.body || '').trim();

  if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
    throw new EndpointError('Неправильний номер чату.');
  }
  if (!body || body.length > 2000) {
    throw new EndpointError('Повідомлення має містити від 1 до 2000 символів.');
  }

  const conversation = await db.select().from(fpConversations)
    .where(eq(fpConversations.id, conversationId)).get();

  if (!conversation ||
      (conversation.buyerId !== user.tgId && conversation.sellerId !== user.tgId)) {
    throw new EndpointError('Немає доступу до цього чату.');
  }

  const now = Math.floor(Date.now() / 1000);
  const storedUser = await db.select().from(fpUsers)
    .where(eq(fpUsers.tgId, user.tgId)).get();
  const remaining = COOLDOWN_SECONDS - (now - Number(storedUser?.lastMessageAt || 0));
  if (remaining > 0) {
    throw new EndpointError(`Зачекай ${remaining} сек. перед наступним повідомленням.`);
  }

  const [message] = await db.insert(fpMessages).values({
    conversationId,
    senderId: user.tgId,
    body,
    createdAt: now,
    readAt: 0
  }).returning().run();

  await db.update(fpUsers).set({ lastMessageAt: now })
    .where(eq(fpUsers.tgId, user.tgId)).run();
  await db.update(fpConversations).set({ updatedAt: now })
    .where(eq(fpConversations.id, conversationId)).run();

  const recipientId = conversation.buyerId === user.tgId
    ? conversation.sellerId : conversation.buyerId;
  let notificationSent = false;

  try {
    await api.sendMessage({
      chat_id: recipientId,
      text: `💬 Нове повідомлення у FunPrice\n\n${user.firstName}: ${body.slice(0, 500)}`,
      reply_markup: {
        inline_keyboard: [[{
          text: 'Відкрити FunPrice',
          web_app: { url: APP_URL }
        }]]
      }
    });
    notificationSent = true;
  } catch (error) {
    console.warn('FunPrice notification not delivered:', error);
  }

  return {
    success: true,
    notificationSent,
    message: {
      id: message.id,
      body: message.body,
      createdAt: message.createdAt,
      isMine: true,
      read: false
    }
  };
}
