import express from "express";
import multer from "multer";
import JWT from '../middlewares/authMiddleware.js';
import {
  getChatUsers,
  getChat,
  sendMessage,
  markAsRead,
  getOnlineStatus,
  getCurrentUser,
  sendVoiceMessage,
} from "../controllers/chatController.js";

const router = express.Router();

// Voice messages: up to 2 minutes, kept in memory and then stored in the database.
const voice = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const voiceUpload = (req: any, res: any, next: any) =>
  voice.single('voice')(req, res, (err: any) => (err ? res.status(400).json({ error: 'Recording is too large (max 2 MB)' }) : next()));

// ✅ ROUTES
router.get("/users", JWT.verifyAndDecodeToken, getChatUsers);
router.get("/:receiverId", JWT.verifyAndDecodeToken, getChat);
router.post("/:receiverId/voice", JWT.verifyAndDecodeToken, voiceUpload, sendVoiceMessage);
router.post("/:receiverId", JWT.verifyAndDecodeToken, sendMessage);
router.post("/:senderId/read", JWT.verifyAndDecodeToken, markAsRead);
router.get("/online-status/:userId", JWT.verifyAndDecodeToken, getOnlineStatus);
router.get("/me/current-user", JWT.verifyAndDecodeToken, getCurrentUser);

export default router;
