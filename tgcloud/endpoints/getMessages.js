import { db, EndpointError } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpConversations, fpMessages, fpUsers } from '../schema.js';
import { syncTelegramUser, publicUser } from '../lib/auth.js';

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

  const [otherUser, rows] = await Promise.all([
    db.select().from(fpUsers).where(eq(fpUsers.tgId, otherId)).get(),
    db.select().from(fpMessages)
      .where(eq(fpMessages.conversationId, conversationId))
      .orderBy(desc(fpMessages.createdAt)).limit(100).all()
  ]);

  const messages = rows.reverse();
  const now = Math.floor(Date.now() / 1000);
  for (const message of messages) {
    if (message.senderId !== user.tgId && message.readAt === 0) {
      await db.update(fpMessages).set({ readAt: now })
        .where(eq(fpMessages.id, message.id)).run();
    }
  }

  return {
    conversationId,
    otherUser: otherUser ? publicUser(otherUser) : { name: 'Користувач', username: null },
    messages: messages.map(message => ({
      id: message.id,
      body: message.body,
      createdAt: message.createdAt,
      isMine: message.senderId === user.tgId,
      read: message.senderId !== user.tgId ? true : message.readAt !== 0
    }))
  };
}
