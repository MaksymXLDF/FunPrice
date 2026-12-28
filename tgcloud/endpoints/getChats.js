import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpConversations, fpMessages, fpLots, fpUsers } from '../schema.js';
import { syncTelegramUser, publicUser } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);
  const side = input?.side === 'sales' ? 'sales' : 'purchases';
  const condition = side === 'sales'
    ? eq(fpConversations.sellerId, user.tgId)
    : eq(fpConversations.buyerId, user.tgId);

  const conversations = await db.select().from(fpConversations)
    .where(condition)
    .orderBy(desc(fpConversations.updatedAt))
    .limit(20).all();

  const chats = [];
  for (const conversation of conversations) {
    const otherId = side === 'sales' ? conversation.buyerId : conversation.sellerId;
    const [otherUser, lot, lastMessage] = await Promise.all([
      db.select().from(fpUsers).where(eq(fpUsers.tgId, otherId)).get(),
      db.select().from(fpLots).where(eq(fpLots.id, conversation.lotId)).get(),
      db.select().from(fpMessages)
        .where(eq(fpMessages.conversationId, conversation.id))
        .orderBy(desc(fpMessages.createdAt)).limit(1).get()
    ]);

    chats.push({
      id: conversation.id,
      lotId: conversation.lotId,
      lotTitle: lot?.title || 'Лот видалено',
      otherUser: otherUser ? publicUser(otherUser) : { name: 'Користувач', username: null },
      lastMessage: lastMessage?.body || '',
      lastMessageAt: lastMessage?.createdAt || conversation.updatedAt,
      isLastMessageMine: lastMessage ? lastMessage.senderId === user.tgId : false
    });
  }
  return { chats };
}
