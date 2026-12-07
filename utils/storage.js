const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

function ensureDb() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
        const initial = {
            bbChannels: {},
            bpChannels: {},
            aiChannels: {},
            luaChannels: {},
            saranLogChannels: {},
            verificationLogChannels: {},
            verificationRoles: {},
            verifiedUsers: {},
            monitorChannels: {},
            monitorMessages: {},
            botStatusMode: 'online',
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    }
}

function readDb() {
    ensureDb();
    try {
        return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (_) {
        return {};
    }
}

function writeDb(data) {
    ensureDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function setBbChannel(guildId, platform, channelId) {
    const db = readDb();
    if (!db.bbChannels) db.bbChannels = {};
    if (!db.bbChannels[guildId]) db.bbChannels[guildId] = {};
    db.bbChannels[guildId][platform] = channelId;
    writeDb(db);
}

function getBbChannel(guildId, platform) {
    const db = readDb();
    return db.bbChannels?.[guildId]?.[platform] || null;
}

function getBbChannelsForGuild(guildId) {
    const db = readDb();
    return db.bbChannels?.[guildId] || {};
}

function getAllBbChannels() {
    const db = readDb();
    return db.bbChannels || {};
}

function removeBbChannel(guildId, platform) {
    const db = readDb();
    if (db.bbChannels?.[guildId]?.[platform]) {
        delete db.bbChannels[guildId][platform];
        writeDb(db);
        return true;
    }
    return false;
}

function setBpChannel(guildId, channelId) {
    const db = readDb();
    if (!db.bpChannels) db.bpChannels = {};
    db.bpChannels[guildId] = channelId;
    writeDb(db);
}

function getBpChannel(guildId) {
    const db = readDb();
    return db.bpChannels?.[guildId] || null;
}

function removeBpChannel(guildId) {
    const db = readDb();
    if (db.bpChannels?.[guildId]) {
        delete db.bpChannels[guildId];
        writeDb(db);
        return true;
    }
    return false;
}

function setAiChannel(guildId, channelId) {
    const db = readDb();
    if (!db.aiChannels) db.aiChannels = {};
    db.aiChannels[guildId] = channelId;
    writeDb(db);
}

function getAiChannel(guildId) {
    const db = readDb();
    return db.aiChannels?.[guildId] || null;
}

function removeAiChannel(guildId) {
    const db = readDb();
    if (db.aiChannels?.[guildId]) {
        delete db.aiChannels[guildId];
        writeDb(db);
        return true;
    }
    return false;
}

function setLuaChannel(guildId, channelId) {
    const db = readDb();
    if (!db.luaChannels) db.luaChannels = {};
    db.luaChannels[guildId] = channelId;
    writeDb(db);
}

function getLuaChannel(guildId) {
    const db = readDb();
    return db.luaChannels?.[guildId] || null;
}

function removeLuaChannel(guildId) {
    const db = readDb();
    if (db.luaChannels?.[guildId]) {
        delete db.luaChannels[guildId];
        writeDb(db);
        return true;
    }
    return false;
}

function setSaranLogChannel(guildId, channelId) {
    const db = readDb();
    if (!db.saranLogChannels) db.saranLogChannels = {};
    db.saranLogChannels[guildId] = channelId;
    writeDb(db);
}

function getSaranLogChannel(guildId) {
    const db = readDb();
    return db.saranLogChannels?.[guildId] || null;
}

function setVerificationLogChannel(guildId, channelId) {
    const db = readDb();
    if (!db.verificationLogChannels) db.verificationLogChannels = {};
    db.verificationLogChannels[guildId] = channelId;
    writeDb(db);
}

function getVerificationLogChannel(guildId) {
    const db = readDb();
    return db.verificationLogChannels?.[guildId] || null;
}

function setVerificationRole(guildId, roleId) {
    const db = readDb();
    if (!db.verificationRoles) db.verificationRoles = {};
    db.verificationRoles[guildId] = roleId;
    writeDb(db);
}

function getVerificationRole(guildId) {
    const db = readDb();
    return db.verificationRoles?.[guildId] || null;
}

function setUserVerified(guildId, userId, status = true) {
    const db = readDb();
    if (!db.verifiedUsers) db.verifiedUsers = {};
    if (!db.verifiedUsers[guildId]) db.verifiedUsers[guildId] = {};
    db.verifiedUsers[guildId][userId] = Boolean(status);
    writeDb(db);
}

function isUserVerified(guildId, userId) {
    const db = readDb();
    return Boolean(db.verifiedUsers?.[guildId]?.[userId]);
}

function setMonitorChannel(guildId, channelId) {
    const db = readDb();
    if (!db.monitorChannels) db.monitorChannels = {};
    db.monitorChannels[guildId] = channelId;
    writeDb(db);
}

function getAllMonitorChannels() {
    const db = readDb();
    return db.monitorChannels || {};
}

function setMonitorMessage(guildId, channelId, messageId) {
    const db = readDb();
    if (!db.monitorMessages) db.monitorMessages = {};
    db.monitorMessages[guildId] = { channelId, messageId };
    writeDb(db);
}

function getMonitorMessage(guildId) {
    const db = readDb();
    return db.monitorMessages?.[guildId] || null;
}

function clearMonitorMessage(guildId) {
    const db = readDb();
    if (db.monitorMessages?.[guildId]) {
        delete db.monitorMessages[guildId];
        writeDb(db);
    }
}

function setBotStatusMode(mode) {
    const db = readDb();
    db.botStatusMode = mode === 'offline' ? 'offline' : 'online';
    writeDb(db);
}

function getBotStatusMode() {
    const db = readDb();
    return db.botStatusMode || 'online';
}

module.exports = {
    setBbChannel, getBbChannel, getBbChannelsForGuild, getAllBbChannels, removeBbChannel,
    setBpChannel, getBpChannel, removeBpChannel,
    setAiChannel, getAiChannel, removeAiChannel,
    setLuaChannel, getLuaChannel, removeLuaChannel,
    setSaranLogChannel, getSaranLogChannel,
    setVerificationLogChannel, getVerificationLogChannel,
    setVerificationRole, getVerificationRole,
    setUserVerified, isUserVerified,
    setMonitorChannel, getAllMonitorChannels,
    setMonitorMessage, getMonitorMessage, clearMonitorMessage,
    setBotStatusMode, getBotStatusMode,
};
