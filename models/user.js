const db = require("../hellpers/service");
const firestore = require("../firebase");
const axios = require("axios");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
require('dotenv').config();

class User {
  static async getChat(req) {
    let id = req.query.id;
    const [rows] = await db.execute("SELECT chat_history FROM chat WHERE chat_id = ?", [id]);
    return rows;
  }

  static async addMessage(chatId, historyArray) {
    const historyString = JSON.stringify(historyArray);
    const mysqlTimestamp = new Date(); // for MySQL DATETIME/TIMESTAMP column
    const epochSeconds = Math.floor(mysqlTimestamp.getTime() / 1000); // for Firestore notifier

    // 1. Update MySQL
    await db.execute(
      "UPDATE chat SET chat_history = ?, chat_timestamp = ? WHERE chat_id = ?",
      [historyString, mysqlTimestamp, chatId]
    );

    // 2. Update Firestore
    await firestore
      .collection("chat")
      .doc(String(chatId))
      .set({ last_timestamp: epochSeconds }, { merge: true });
  }

  static async register(username, email, password) {
    try {
      // 1. Check if email already exists
      const [existing] = await db.execute(
        "SELECT id FROM users WHERE email = ?",
        [email]
      );

      if (existing.length > 0) {
        throw new Error("Email already registered");
      }

      // 2. Hash password
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // 3. Insert new user
      const createdAt = new Date();
      await db.execute(
        "INSERT INTO users (username, email, password, created_at) VALUES (?, ?, ?, ?)",
        [username, email, hashedPassword, createdAt]
      );

      return { status: "success", message: "User registered successfully" };
    } catch (err) {
      console.error("Error register:", err);
      return { status: "error", message: err.message };
    }
  }

  static async login(username, password) {
    const [rows] = await db.execute("SELECT * FROM users WHERE username = ?", [username]);
    if (rows.length === 0) return null;

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return null;

    return { id: user.id, username: user.username, email: user.email };
  }

  static async forgotPassword(email) {
    // 1. Check if email exists
    try {
      const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
      if (rows.length === 0) {
        throw new Error("No account found with that email.");
      }

      // 2. Generate temporary password (or token)
      const tempPassword = Math.random().toString(36).slice(-8);

      // 3. Hash new password
      const hashed = await bcrypt.hash(tempPassword, 10);
      await db.execute("UPDATE users SET password = ? WHERE email = ?", [hashed, email]);

      // 4. Setup transporter (Gmail SMTP as example)
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.GMAIL_USER, // your gmail
          pass: process.env.GMAIL_PASS  // your app password
        }
      });

      // 5. Send mail
      await transporter.sendMail({
        from: `"Chat App" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Password Reset",
        text: `Your temporary password is: ${tempPassword}`
      });

      return true;
    } catch (error) {
      console.error("ForgotPassword Error:", error);
      return false;
    }
  }

  static async webhook(req) {
    const message = req.body.messages[0];
    console.log(message.text.body, "kontol");
    if (message.text.body == "Hello") {
      console.log(process.env.WHAPI_URL);
      const to = message.from;
      try {
        const response = await axios.post(
          process.env.WHAPI_URL + "/messages/text",
          {
            to: to,
            body: "Hello! How can I assist you today?"
          },
          {
            headers: {
              "Authorization": "Bearer " + process.env.WHAPI_TOKEN,
              "Content-Type": "application/json"
            },

          });
        console.log(response.data.error);
      } catch (error) {
        console.error("Error sending message:", error.response.data.error);

      }
    }
    return true;
  }



  // static async fetchAll() {
  //   const [rows] = await db.execute("SELECT * FROM tbl_user");
  //   return rows;
  // }

  // static async findById(id) {
  //   const [rows] = await db.execute("SELECT * FROM tbl_user WHERE id = ?", [
  //     id,
  //   ]);
  //   return rows[0];
  // }

  // static async delById(id) {
  //   const [result] = await db.execute('DELETE FROM tbl_user WHERE id = ?', [id]);
  //   return result.affectedRows;
  // }

  // static async create(user) {
  //   const { name, address, username, password } = user;
  //   const [result] = await db.execute(
  //     "INSERT INTO tbl_user (name, address, username, password) VALUES (?, ?, ?, ?)",
  //     [name, address, username, password]
  //   );
  //   return result.insertId;
  // }
}

module.exports = User;
