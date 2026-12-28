
import {
  table,
  integer,
  text,
  index,
  uniqueIndex
} from 'sdk/db';

/*
 * КОРИСТУВАЧІ
 */

export const fpUsers = table('fp_users', {
  tgId: integer('tg_id').primaryKey(),

  username: text('username'),

  firstName: text('first_name').notNull(),

  lastName: text('last_name'),

  lastMessageAt: integer('last_message_at')
    .notNull()
    .default(0),

  createdAt: integer('created_at')
    .notNull()
});

/*
 * ЛОТИ
 */

export const fpLots = table('fp_lots', {
  id: integer('id')
    .primaryKey({ autoIncrement: true }),

  sellerId: integer('seller_id')
    .notNull(),

  gameName: text('game_name')
    .notNull(),

  title: text('title')
    .notNull(),

  description: text('description')
    .notNull(),

  priceMinor: integer('price_minor')
    .notNull(),

  currency: text('currency')
    .notNull(),

  status: text('status')
    .notNull()
    .default('pending'),

  moderationNote: text('moderation_note'),

  moderatedBy: integer('moderated_by'),

  moderatedAt: integer('moderated_at'),

  createdAt: integer('created_at')
    .notNull(),

  updatedAt: integer('updated_at')
    .notNull()
}, (t) => ({
  statusIdx: index('fp_lots_status_idx')
    .on(t.status, t.createdAt),

  sellerIdx: index('fp_lots_seller_idx')
    .on(t.sellerId, t.createdAt)
}));

/*
 * ЧАТИ
 */

export const fpConversations = table('fp_conversations', {
  id: integer('id')
    .primaryKey({ autoIncrement: true }),

  lotId: integer('lot_id')
    .notNull(),

  buyerId: integer('buyer_id')
    .notNull(),

  sellerId: integer('seller_id')
    .notNull(),

  createdAt: integer('created_at')
    .notNull(),

  updatedAt: integer('updated_at')
    .notNull()
}, (t) => ({
  uniqueChat: uniqueIndex('fp_chat_lot_buyer_uq')
    .on(t.lotId, t.buyerId),

  buyerIdx: index('fp_chat_buyer_idx')
    .on(t.buyerId, t.updatedAt),

  sellerIdx: index('fp_chat_seller_idx')
    .on(t.sellerId, t.updatedAt)
}));

/*
 * ПОВІДОМЛЕННЯ
 */

export const fpMessages = table('fp_messages', {
  id: integer('id')
    .primaryKey({ autoIncrement: true }),

  conversationId: integer('conversation_id')
    .notNull(),

  senderId: integer('sender_id')
    .notNull(),

  body: text('body')
    .notNull(),

  createdAt: integer('created_at')
    .notNull(),

  readAt: integer('read_at')
    .notNull()
    .default(0)
}, (t) => ({
  conversationIdx: index('fp_messages_conversation_idx')
    .on(t.conversationId, t.createdAt),

  senderIdx: index('fp_messages_sender_idx')
    .on(t.senderId)
}));
