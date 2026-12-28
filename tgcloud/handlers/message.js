
import { api } from 'sdk';

const APP_URL = 'https://appYOUR_APP_ID.tgcloud.ai/';

export default async function (message) {
  if (
    !message?.text ||
    !message?.chat?.id ||
    !/^\/start(?:@\w+)?(?:\s|$)/.test(message.text)
  ) {
    return;
  }

  await api.sendMessage({
    chat_id: message.chat.id,

    text:
      '👋 Вітаємо у FunPrice!\n\n' +
      'Твій маркетплейс цифрових товарів.\n\n' +
      'Натискай кнопку нижче, щоб розпочати!',

    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '🚀 Відкрити FunPrice',
            web_app: {
              url: APP_URL
            }
          }
        ]
      ]
    }
  });
}
