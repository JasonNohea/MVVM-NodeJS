const User = require("../models/user");

class UserViewModel {
  async getChat(req) {
    const chat = await User.getChat(req);
    return chat;
  }

  async addMessage(chatId, username, message) {
    // 1. Get old history
    const chatRows = await User.getChat({ query: { id: chatId } });
    if (!chatRows || chatRows.length === 0) throw new Error("Chat not found");

    let historyArray = [];
    try {
      historyArray = JSON.parse(chatRows[0].chat_history);
    } catch (e) {
      console.error("JSON parse error on chat_history:", e);
    }

    // 2. Append new message
    historyArray.push({ username, message });

    // 3. Update DB
    await User.addMessage(chatId, historyArray);

    return historyArray;
  }

  async register(username, email, password) {
    return await User.register(username, email, password);
  }

  async login(username, password) {
    return await User.login(username, password);
  }

  async forgotPassword(email) {
    try {
      const success = await User.forgotPassword(email); // model call
      if (success) {
        return { success: true, message: "Email sent" };
      } else {
        return { success: false, message: "No account found with that email." };
      }
    } catch (error) {
      console.error("ForgotPassword VM Error:", error);
      return { success: false, message: "Internal error" };
    }
  }

  async handleWebhook(req) {
    const webhook = await User.webhook(req);
    return webhook;
  }

}

module.exports = new UserViewModel();
