const userViewModel = require("../viewmodel/userViewModel");
const userView = require("../view/userView");

class UserController {
  async getChat(req, res) {
    try {
      const chat = await userViewModel.getChat(req);
      res.status(200).send(chat);
    } catch (error) {
      res.status(500).send(error.toString());
    }
  }

  async addMessage(req, res) {
    try {
      const chatId = req.query.id;
      const { username, message } = req.body;

      await userViewModel.addMessage(chatId, username, message);

      res.json({ status: "success", message: "Message added" });
    } catch (err) {
      console.error("Error addMessage:", err);
      res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
  }
  async register(req, res) {
    try {
      const { username, email, password } = req.body;
      const result = await userViewModel.register(username, email, password);

      if (result.status === "error") {
        return res.status(400).json(result); // 400 Bad Request if email exists
      }

      res.json(result);
    } catch (err) {
      console.error("Error register:", err);
      res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
  }

  async login(req, res) {
    try {
      const { username, password } = req.body;
      const user = await userViewModel.login(username, password);
      if (!user) {
        return res.status(401).json({ status: "error", message: "Invalid credentials" });
      }
      res.json({ status: "success", message: "Login successful", user });
    } catch (err) {
      console.error("Error login:", err);
      res.status(500).json({ status: "error", message: "Login failed" });
    }
  }

  async forgotPassword(req, res) {
    try {
      const { email } = req.body;
      const result = await userViewModel.forgotPassword(email);
      if (!result.success) {
        return res.status(400).json({ status: "error", message: result.message });
      }
      res.json({ status: "success", message: "Password reset email sent!" });
    } catch (err) {
      console.error("Error forgotPassword:", err);
      res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
  }

  async webhook(req, res) {
    try {
      const response = await userViewModel.handleWebhook(req);
      res.status(200).send(response);
    } catch (error) {
      res.status(500).send(error.toString());
    }
  }
}
module.exports = new UserController();
