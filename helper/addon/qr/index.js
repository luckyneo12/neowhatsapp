const fs = require("fs");
const path = require("path");
const pino = require("pino");
const { toDataURL } = require("qrcode");
const { query } = require("../../../database/dbpromise");

// Dynamic imports for Baileys ES modules
let makeWASocket, getUrlInfo, downloadMediaMessage;

const loadBaileys = async () => {
  if (!makeWASocket) {
    const baileys = await import("baileys");
    makeWASocket = baileys.default.default || baileys.default;
    getUrlInfo = baileys.getUrlInfo;
    downloadMediaMessage = baileys.downloadMediaMessage;
  }
  return { makeWASocket, getUrlInfo, downloadMediaMessage };
};

// Session storage
const sessions = new Map();

const isSessionExists = (sessionId) => {
  return sessions.has(sessionId);
};

const createSession = async (sessionId, title) => {
  try {
    const { makeWASocket } = await loadBaileys();
    
    const session = makeWASocket({
      logger: pino({ level: 'silent' }),
      printQRInTerminal: true,
      browser: ['WhatsApp CRM', 'Chrome', '1.0.0'],
      auth: {
        creds: {
          someCredential: 'someValue'
        }
      }
    });

    sessions.set(sessionId, session);
    
    // Update database
    await query(`UPDATE instance SET status = ? WHERE uniqueId = ?`, ['ACTIVE', sessionId]);
    
    console.log(`Session created for ${sessionId}`);
  } catch (error) {
    console.error('Error creating session:', error);
    await query(`UPDATE instance SET status = ? WHERE uniqueId = ?`, ['FAILED', sessionId]);
  }
};

const getSession = (sessionId) => {
  return sessions.get(sessionId) || null;
};

const deleteSession = async (sessionId) => {
  const session = sessions.get(sessionId);
  if (session) {
    try {
      await session.logout();
    } catch (error) {
      console.error('Error logging out session:', error);
    }
    sessions.delete(sessionId);
  }
};

const getChatList = () => {
  return [];
};

const isExists = async (session, jid, isGroup = false) => {
  try {
    if (!session) return false;
    
    // Try to get presence or chat info to check if number exists
    const result = await session.onWhatsApp(jid);
    return result && result.exists;
  } catch (error) {
    console.error('Error checking if number exists:', error);
    return false;
  }
};

const sendMessage = async (session, jid, message) => {
  try {
    if (!session) {
      throw new Error('Session not found');
    }
    return await session.sendMessage(jid, message);
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

const formatPhone = (phone) => {
  // Remove any non-digit characters except @
  let cleaned = phone.replace(/[^\d@]/g, '');
  
  // If it doesn't end with @s.whatsapp.net or @g.us, add @s.whatsapp.net
  if (!cleaned.includes('@')) {
    cleaned += '@s.whatsapp.net';
  }
  
  return cleaned;
};

const formatGroup = (group) => {
  if (!group.includes('@')) {
    return group + '@g.us';
  }
  return group;
};

const cleanup = () => {
  sessions.clear();
};

const init = () => {
  console.log('QR helper initialized');
};

const getGroupData = async () => {
  return {};
};

const replaceWithRandom = (inputText) => {
  return inputText;
};

const checkQr = () => {
  return false;
};

module.exports = {
  isSessionExists,
  createSession,
  getSession,
  deleteSession,
  getChatList,
  isExists,
  sendMessage,
  formatPhone,
  formatGroup,
  cleanup,
  init,
  getGroupData,
  loadBaileys,
  replaceWithRandom,
  checkQr,
};
