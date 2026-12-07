const os = require('os');
const fs = require('fs');
const {
    Client, GatewayIntentBits, ActivityType, EmbedBuilder,
    MessageFlags, PermissionFlagsBits, REST, Routes,
    ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder,
    ButtonBuilder, ButtonStyle,
} = require('discord.js');
const {
    card, cardSections, cardProgress, field,
    buildBbResultPayload, buildBypassResultPayload,
} = require('./utils/cards');
const {
    getBbChannel, getBpChannel, getAiChannel, getLuaChannel, getSaranLogChannel,
    getVerificationLogChannel, getVerificationRole, isUserVerified, setUserVerified,
    getAllBbChannels, getAllMonitorChannels,
    setMonitorMessage, getMonitorMessage, clearMonitorMessage,
    setBotStatusMode, getBotStatusMode,
} = require('./utils/storage');
const { uploadAudio, bypassLink } = require('./utils/api');
const { isAudioAttachment, processAudioAttachment, logError } = require('./utils/audio');
const { generateAiReply } = require('./utils/ai');
const {
    EMOJI_LOADING, EMOJI_WARN, EMOJI_SAFE,
    isLuaAttachment, formatSizeMb, analyzeLuaAttachment,
} = require('./utils/luaChecker');
const { REQUEST_FITUR_BTN_ID } = require('./commands/panelrequestfitur');
const { VERIFY_BTN_ID } = require('./commands/panelverification');
const { PLATFORMS, DISCORD_TOKEN, CLIENT_ID } = require('./config');

if (!DISCORD_TOKEN || !CLIENT_ID) {
    console.error('[FATAL] config.js belum diisi. Butuh DISCORD_TOKEN & CLIENT_ID.');
    process.exit(1);
}

const REQUEST_FITUR_MODAL_ID = 'vertex_submit_request_fitur_modal';
const SARAN_ACCEPT_PREFIX = 'vertex_saran_accept:';
const SARAN_DENIED_PREFIX = 'vertex_saran_denied:';

const ADMIN_ONLY_COMMANDS = new Set([
    'setchannelbb',
    'setchannelbp',
    'setchannelai',
    'setchannellua',
    'setlogsaran',
    'setlogverification',
    'panelrequestfitur',
    'panelverification',
    'removechannel',
    'setupmonitor',
    'offline',
    'online',
    'pesanall',
]);

const commands = [
    require('./commands/bb'),
    require('./commands/bypass'),
    require('./commands/setchannelbb'),
    require('./commands/setchannelbp'),
    require('./commands/setchannelai'),
    require('./commands/setchannellua'),
    require('./commands/setlogsaran'),
    require('./commands/setlogverification'),
    require('./commands/panelrequestfitur'),
    require('./commands/panelverification'),
    require('./commands/removechannel'),
    require('./commands/help'),
    require('./commands/process'),
    require('./commands/offline'),
    require('./commands/online'),
    require('./commands/setupmonitor'),
    require('./commands/pesanall'),
];

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

const BOT_STARTED_AT = Date.now();
let presenceTickIndex = 0;
let monitorSyncRunning = false;

function formatUptime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
}

function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
    return `${(n / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
}

function formatAccountAge(createdTimestamp) {
    if (!createdTimestamp) return 'Unknown';
    const diffMs = Math.max(0, Date.now() - createdTimestamp);
    const days = Math.floor(diffMs / 86400000);
    const years = Math.floor(days / 365);
    const createdStr = new Date(createdTimestamp).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
    });
    if (years > 0) return `${createdStr}, ${years} year${years > 1 ? 's' : ''} ago`;
    return `${createdStr}, ${days} day${days !== 1 ? 's' : ''} ago`;
}

function getHostSpecStats() {
    const cpus = os.cpus() || [];
    const cpuModel = cpus[0]?.model?.trim() || 'Unknown CPU';
    const cpuCores = cpus.length || 1;
    const load1m = Array.isArray(os.loadavg()) ? os.loadavg()[0] : 0;
    const cpuLoadPct = Math.min(100, Math.max(0, (load1m / cpuCores) * 100));

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = Math.max(0, totalMem - freeMem);
    const memPct = totalMem > 0 ? (usedMem / totalMem) * 100 : 0;
    const rssMem = process.memoryUsage().rss;

    let diskText = 'Tidak tersedia di environment ini';
    try {
        if (typeof fs.statfsSync === 'function') {
            const st = fs.statfsSync(process.cwd());
            const totalDisk = st.blocks * st.bsize;
            const freeDisk = st.bfree * st.bsize;
            const usedDisk = Math.max(0, totalDisk - freeDisk);
            const diskPct = totalDisk > 0 ? (usedDisk / totalDisk) * 100 : 0;
            diskText = `${formatBytes(usedDisk)} / ${formatBytes(totalDisk)} (${diskPct.toFixed(1)}%)`;
        }
    } catch (_) {}

    return {
        cpuModel,
        cpuCores,
        cpuLoadPct: cpuLoadPct.toFixed(1),
        usedMemStr: formatBytes(usedMem),
        totalMemStr: formatBytes(totalMem),
        memPct: memPct.toFixed(1),
        rssMemStr: formatBytes(rssMem),
        diskText,
        hostUptime: formatUptime(os.uptime() * 1000),
        platformInfo: `${os.platform()} (${os.arch()}) • Node ${process.version}`,
    };
}

async function syncBotBioWithStatus(mode) {
    const serverCount = client.guilds?.cache?.size || 0;
    const uptimeStr = formatUptime(Date.now() - BOT_STARTED_AT);
    const bioText = mode === 'offline' ? 'Server Offline / Maintenance' : `${serverCount} Total Server • Uptime: ${uptimeStr}`;

    try {
        if (client.application && typeof client.application.edit === 'function') {
            await client.application.edit({ description: bioText });
        } else if (client.rest && CLIENT_ID) {
            await client.rest.patch(Routes.application(CLIENT_ID), { body: { description: bioText } });
        }
    } catch (err) {
        console.warn('[BIO] Gagal update bio bot:', err.message);
    }
}

function applyPresenceTick() {
    if (!client.user) return;
    const mode = getBotStatusMode();

    if (mode === 'offline') {
        client.user.setPresence({
            activities: [{ name: 'Server Offline / Maintenance', type: ActivityType.Watching }],
            status: 'dnd',
        });
        return;
    }

    const serverCount = client.guilds.cache.size;
    const uptimeStr = formatUptime(Date.now() - BOT_STARTED_AT);
    const label = presenceTickIndex % 2 === 0 ? `${serverCount} Total Server` : `Uptime Bot: ${uptimeStr}`;
    presenceTickIndex += 1;

    client.user.setPresence({
        activities: [{ name: label, type: ActivityType.Watching }],
        status: 'online',
    });
}

function buildMonitorEmbed() {
    const mode = getBotStatusMode();
    const isOffline = mode === 'offline';
    const spec = getHostSpecStats();

    return new EmbedBuilder()
        .setColor(isOffline ? 0xED4245 : 0x57F287)
        .setTitle(isOffline ? '🔴 Monitoring Hosting — Offline / Maintenance' : '🟢 Monitoring Hosting — Online')
        .setDescription('Auto-refresh setiap 5 detik')
        .addFields(
            { name: 'Status Server', value: isOffline ? 'Server Offline / Maintenance' : 'Online', inline: true },
            { name: 'CPU', value: `${spec.cpuCores} Core • Beban ~${spec.cpuLoadPct}%\n\`${spec.cpuModel.slice(0, 48)}\``, inline: false },
            { name: 'RAM Hosting', value: `${spec.usedMemStr} / ${spec.totalMemStr} (${spec.memPct}%)`, inline: true },
            { name: 'RAM Proses', value: spec.rssMemStr, inline: true },
            { name: 'Storage / Disk', value: spec.diskText, inline: false },
            { name: 'Uptime Hosting', value: spec.hostUptime, inline: true },
            { name: 'Sistem', value: spec.platformInfo, inline: true },
        )
        .setTimestamp();
}

async function syncMonitorMessages(targetGuildId = null, forceRecreate = false) {
    if (monitorSyncRunning) return;
    monitorSyncRunning = true;

    try {
        const monitorChannels = getAllMonitorChannels();
        for (const [guildId, channelId] of Object.entries(monitorChannels)) {
            if (targetGuildId && guildId !== targetGuildId) continue;
            try {
                const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
                if (!guild) continue;
                const channel = guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId).catch(() => null);
                if (!channel || !channel.isTextBased()) continue;

                const perms = channel.permissionsFor(guild.members.me);
                if (!perms?.has(['ViewChannel', 'SendMessages', 'EmbedLinks'])) continue;

                const embed = buildMonitorEmbed();
                const savedMsg = !forceRecreate ? getMonitorMessage(guildId) : null;
                let edited = false;

                if (savedMsg && savedMsg.channelId === channel.id && savedMsg.messageId) {
                    try {
                        const existingMsg = await channel.messages.fetch(savedMsg.messageId).catch(() => null);
                        if (existingMsg && existingMsg.editable) {
                            await existingMsg.edit({ embeds: [embed] });
                            edited = true;
                        } else {
                            clearMonitorMessage(guildId);
                        }
                    } catch (_) {
                        clearMonitorMessage(guildId);
                    }
                }

                if (!edited) {
                    const sentMsg = await channel.send({ embeds: [embed] });
                    setMonitorMessage(guildId, channel.id, sentMsg.id);
                }
            } catch (err) {
                console.warn(`[MONITOR] Gagal sync di guild=${guildId}:`, err.message);
            }
        }
    } finally {
        monitorSyncRunning = false;
    }
}

async function setOperationalMode(mode, actorUser = null) {
    const normalized = mode === 'offline' ? 'offline' : 'online';
    setBotStatusMode(normalized);
    applyPresenceTick();
    await syncBotBioWithStatus(normalized);
    await syncMonitorMessages(null, false);
    if (actorUser) {
        console.log(`[STATUS] Mode diubah ke ${normalized.toUpperCase()} oleh ${actorUser.tag}`);
    }
}

async function broadcastToBbChannels(pesan) {
    const allBb = getAllBbChannels();
    let sent = 0;
    let skipped = 0;

    for (const [guildId, platformsMap] of Object.entries(allBb)) {
        const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
        if (!guild) { skipped++; continue; }

        const uniqueChannelIds = [...new Set(Object.values(platformsMap).filter(Boolean))];
        for (const channelId of uniqueChannelIds) {
            try {
                const channel = guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId).catch(() => null);
                if (!channel || !channel.isTextBased()) { skipped++; continue; }

                const embed = new EmbedBuilder()
                    .setColor(0x5865F2)
                    .setTitle('Update Bot')
                    .setDescription(pesan)
                    .setFooter({ text: 'Stay With Vertex' })
                    .setTimestamp();

                await channel.send({ embeds: [embed] });
                sent++;
            } catch (_) {
                skipped++;
            }
        }
    }
    return { sent, skipped };
}

client.setOperationalMode = setOperationalMode;
client.sendMonitorEmbed = (targetGuildId = null) => syncMonitorMessages(targetGuildId, true);
client.broadcastToBbChannels = broadcastToBbChannels;

function isAdminMember(interaction) {
    if (!interaction.memberPermissions) return false;
    return interaction.memberPermissions.has(PermissionFlagsBits.Administrator) || interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild);
}

function hasVerifiedAccess(guildId, userId, memberPermissions = null) {
    if (memberPermissions && (memberPermissions.has(PermissionFlagsBits.Administrator) || memberPermissions.has(PermissionFlagsBits.ManageGuild))) {
        return true;
    }
    return isUserVerified(guildId, userId);
}

async function sendVerificationLog(guild, user, alreadyVerified = false) {
    const logChannelId = getVerificationLogChannel(guild.id);
    if (!logChannelId) return;

    const logChannel = guild.channels.cache.get(logChannelId) || await guild.channels.fetch(logChannelId).catch(() => null);
    if (!logChannel || !logChannel.isTextBased()) return;

    if (alreadyVerified) {
        await logChannel.send({
            content: `⚠️ <@${user.id}>, already verified, got the verdict \`pass\`. Nothing is applied.`,
            allowedMentions: { users: [user.id] },
        }).catch(() => {});
        return;
    }

    const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('👤 New member')
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .setDescription([
            `<@${user.id}> •`,
            `\`${user.username}\``,
            `\`${user.id}\``,
            '',
            `📅 Account created on ${formatAccountAge(user.createdTimestamp)}`,
            '',
            '🔄 Verification has begun',
        ].join('\n'))
        .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
    await logChannel.send({
        content: `✅ <@${user.id}> has passed the verification!`,
        allowedMentions: { users: [user.id] },
    }).catch(() => {});
}

function buildSaranLogPayload({ nama, namaFitur, kerjaFitur, hasilFitur, requesterId, requesterTag, status = 'pending' }) {
    let statusText = '⏳ Menunggu Konfirmasi';
    if (status === 'accepted') statusText = '✅ Fitur akan segera rilis';
    else if (status === 'denied') statusText = '❌ Fitur tidak akan dirilis';

    const headerLines = [
        `**Nama** → **${nama}**`,
        `**Nama Fitur** → \`${namaFitur}\``,
        `**Pengirim Discord** → <@${requesterId}> (\`${requesterTag}\`)`,
        `**Status** → **${statusText}**`,
    ];

    const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('◆ Logs Saran / Request Fitur')
        .setDescription([
            headerLines.join('\n'),
            '',
            `**Kerja Fitur**\n${kerjaFitur}`,
            '',
            `**Hasil Fitur**\n${hasilFitur}`,
        ].join('\n'))
        .setTimestamp();

    const nonce = `${Date.now()}_${requesterId}`;
    const isResolved = status === 'accepted' || status === 'denied';

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${SARAN_ACCEPT_PREFIX}${nonce}`).setLabel('Accept').setStyle(ButtonStyle.Success).setDisabled(isResolved),
        new ButtonBuilder().setCustomId(`${SARAN_DENIED_PREFIX}${nonce}`).setLabel('Denied').setStyle(ButtonStyle.Danger).setDisabled(isResolved),
    );

    return { embeds: [embed], components: [row] };
}

function detectPlatform(url) {
    if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
    if (/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com/i.test(url)) return 'tiktok';
    if (/(?:open\.)?spotify\.com/i.test(url)) return 'spotify';
    return null;
}

function splitMessageChunks(text, maxLen = 1950) {
    const clean = String(text || '').trim();
    if (!clean) return [''];
    const chunks = [];
    let remaining = clean;
    while (remaining.length > maxLen) {
        let cut = remaining.lastIndexOf('\n', maxLen);
        if (cut <= 0) cut = remaining.lastIndexOf(' ', maxLen);
        if (cut <= 0) cut = maxLen;
        chunks.push(remaining.slice(0, cut).trim());
        remaining = remaining.slice(cut).trim();
    }
    if (remaining) chunks.push(remaining);
    return chunks;
}

async function handleAutoAiChat(message) {
    const prompt = String(message.content || '').trim();
    if (!prompt) return;

    try {
        await message.channel.sendTyping().catch(() => {});
        const typingTimer = setInterval(() => { message.channel.sendTyping().catch(() => {}); }, 7000);

        let replyText;
        try {
            replyText = await generateAiReply({
                channelId: message.channelId,
                prompt,
                authorName: message.member?.displayName || message.author.username,
            });
        } finally {
            clearInterval(typingTimer);
        }

        const chunks = splitMessageChunks(replyText, 1950);
        for (let i = 0; i < chunks.length; i++) {
            if (i === 0) await message.reply({ content: chunks[i], allowedMentions: { repliedUser: false } });
            else await message.channel.send({ content: chunks[i], allowedMentions: { parse: [] } });
        }
    } catch (err) {
        logError('AUTO_AI_CHAT', err, `user=${message.author.id}`);
        await message.reply({ content: `Maaf, AI sedang kendala: ${err.message}`, allowedMentions: { repliedUser: false } }).catch(() => {});
    }
}

async function handleAutoLuaCheck(message, luaAttachment) {
    const fileSizeMb = formatSizeMb(luaAttachment.size);
    const loadingMsg = await message.reply({
        embeds: [card('Lua / MonetLoader Scanner', `${EMOJI_LOADING} **Sedang mengecek file...**\n**Nama File** → \`${luaAttachment.name}\`\n**Ukuran File** → \`${fileSizeMb}\``)],
        allowedMentions: { repliedUser: false },
    }).catch(() => null);

    try {
        const report = await analyzeLuaAttachment(luaAttachment);
        const statusEmoji = report.risky ? EMOJI_WARN : EMOJI_SAFE;
        const statusLabel = report.risky ? 'Beresiko' : 'Tidak Beresiko';

        const embed = new EmbedBuilder()
            .setColor(report.risky ? 0xED4245 : 0x57F287)
            .setTitle('◆ Hasil Check Lua / MonetLoader')
            .setDescription([
                `**Status Keamanan** → ${statusEmoji} **${statusLabel}**`,
                `**Nama File** → \`${report.fileName}\``,
                `**Ukuran File** → \`${report.sizeMb}\``,
                `**Jenis Skrip** → \`${report.scriptType}\``,
                `**API / Modul** → ${report.monetLoaderApis.map(x => `\`${x}\``).join(', ')}`,
                '',
                `**Temuan Analisis**\n${report.findings.map(item => `• ${item}`).join('\n')}`,
                '',
                `**Ringkasan**\n${report.summary}`,
            ].join('\n'))
            .setTimestamp();

        if (loadingMsg) await loadingMsg.edit({ embeds: [embed] });
        else await message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
    } catch (err) {
        logError('LUA_CHECK', err, `user=${message.author.id}`);
        const errEmbed = card('Gagal Mengecek File Lua', err.message);
        if (loadingMsg) await loadingMsg.edit({ embeds: [errEmbed] }).catch(() => {});
        else await message.reply({ embeds: [errEmbed], allowedMentions: { repliedUser: false } }).catch(() => {});
    }
}

client.once('clientReady', async () => {
    console.log(`[BOT] Login sebagai ${client.user.tag}`);

    const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
    try {
        await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands.map(c => c.data) });
        console.log(`[BOT] Registered ${commands.length} GLOBAL commands`);
    } catch (err) {
        console.error('[BOT] Gagal register command:', err);
    }

    if (getBotStatusMode() === 'offline') setBotStatusMode('online');

    applyPresenceTick();
    await syncBotBioWithStatus('online');
    await syncMonitorMessages(null, false);

    setInterval(() => {
        applyPresenceTick();
        syncMonitorMessages(null, false).catch(() => {});
    }, 5000);

    setInterval(() => {
        syncBotBioWithStatus(getBotStatusMode()).catch(() => {});
    }, 60000);
});

client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
        if (interaction.customId === VERIFY_BTN_ID) {
            const already = isUserVerified(interaction.guildId, interaction.user.id);
            const roleId = getVerificationRole(interaction.guildId);

            if (roleId && interaction.guild) {
                const member = interaction.member || await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
                if (member) await member.roles.add(roleId).catch(() => {});
            }

            if (!already) setUserVerified(interaction.guildId, interaction.user.id, true);
            if (interaction.guild) await sendVerificationLog(interaction.guild, interaction.user, already);

            return interaction.reply({
                embeds: [card('Verification Berhasil', already ? 'Akun kamu sudah terverifikasi sebelumnya.' : 'Kamu telah berhasil verifikasi!')],
                flags: MessageFlags.Ephemeral,
            });
        }

        if (interaction.customId === REQUEST_FITUR_BTN_ID) {
            if (!hasVerifiedAccess(interaction.guildId, interaction.user.id, interaction.memberPermissions)) {
                return interaction.reply({
                    embeds: [card('Verification Diperlukan', 'Silakan verifikasi terlebih dahulu di panel verifikasi.')],
                    flags: MessageFlags.Ephemeral,
                });
            }

            const modal = new ModalBuilder().setCustomId(REQUEST_FITUR_MODAL_ID).setTitle('Request Fitur Baru');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('req_nama').setLabel('Nama').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('req_nama_fitur').setLabel('Nama Fitur').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('req_kerja_fitur').setLabel('Kerja Fitur').setStyle(TextInputStyle.Paragraph).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('req_hasil_fitur').setLabel('Hasil Fitur').setStyle(TextInputStyle.Paragraph).setRequired(true)),
            );
            return interaction.showModal(modal);
        }

        const isAccept = interaction.customId.startsWith(SARAN_ACCEPT_PREFIX);
        const isDenied = interaction.customId.startsWith(SARAN_DENIED_PREFIX);
        if (isAccept || isDenied) {
            if (!isAdminMember(interaction)) {
                return interaction.reply({
                    embeds: [card('Akses Ditolak', 'Hanya Admin yang bisa memproses.')],
                    flags: MessageFlags.Ephemeral,
                });
            }

            const statusLabel = isAccept ? 'Fitur akan segera rilis' : 'Fitur tidak akan dirilis';
            const messageEmbed = interaction.message.embeds?.[0];
            const desc = messageEmbed?.description || '';

            const updatedDesc = desc
                .split('\n')
                .filter(line => !line.startsWith('**Status**'))
                .join('\n');

            const finalDesc = [
                updatedDesc,
                `**Status** → **${isAccept ? '✅' : '❌'} ${statusLabel}**`,
                `**Diproses Oleh** → <@${interaction.user.id}>`,
            ].join('\n');

            const updatedEmbed = new EmbedBuilder()
                .setColor(isAccept ? 0x57F287 : 0xED4245)
                .setTitle('◆ Logs Saran / Request Fitur (Selesai)')
                .setDescription(finalDesc)
                .setTimestamp();

            const disabledRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(interaction.customId).setLabel(isAccept ? 'Accepted' : 'Accept').setStyle(ButtonStyle.Success).setDisabled(true),
                new ButtonBuilder().setCustomId(`${SARAN_DENIED_PREFIX}done`).setLabel('Denied').setStyle(ButtonStyle.Danger).setDisabled(true),
            );

            await interaction.update({ embeds: [updatedEmbed], components: [disabledRow] });
            return;
        }
    }

    if (interaction.isModalSubmit() && interaction.customId === REQUEST_FITUR_MODAL_ID) {
        if (!hasVerifiedAccess(interaction.guildId, interaction.user.id, interaction.memberPermissions)) {
            return interaction.reply({
                embeds: [card('Verification Diperlukan', 'Silakan verifikasi terlebih dahulu.')],
                flags: MessageFlags.Ephemeral,
            });
        }

        const nama = interaction.fields.getTextInputValue('req_nama').trim();
        const namaFitur = interaction.fields.getTextInputValue('req_nama_fitur').trim();
        const kerjaFitur = interaction.fields.getTextInputValue('req_kerja_fitur').trim();
        const hasilFitur = interaction.fields.getTextInputValue('req_hasil_fitur').trim();

        const logChannelId = getSaranLogChannel(interaction.guildId);
        if (!logChannelId) {
            return interaction.reply({
                embeds: [card('Channel Logs Belum Di-set', 'Gunakan `/setlogsaran`.')],
                flags: MessageFlags.Ephemeral,
            });
        }

        const logChannel = interaction.guild?.channels.cache.get(logChannelId) || await interaction.guild?.channels.fetch(logChannelId).catch(() => null);
        if (!logChannel || !logChannel.isTextBased()) {
            return interaction.reply({ embeds: [card('Channel Logs Tidak Ditemukan', 'Channel tidak valid.')], flags: MessageFlags.Ephemeral });
        }

        const payload = buildSaranLogPayload({ nama, namaFitur, kerjaFitur, hasilFitur, requesterId: interaction.user.id, requesterTag: interaction.user.tag, status: 'pending' });
        await logChannel.send(payload);

        return interaction.reply({ embeds: [card('Request Fitur Terkirim', `Saran **${namaFitur}** berhasil dikirim.`)], flags: MessageFlags.Ephemeral });
    }

    if (!interaction.isChatInputCommand()) return;

    if (!ADMIN_ONLY_COMMANDS.has(interaction.commandName)) {
        if (!hasVerifiedAccess(interaction.guildId, interaction.user.id, interaction.memberPermissions)) {
            return interaction.reply({
                embeds: [card('Verification Diperlukan', 'Kamu harus melakukan **Verification** terlebih dahulu.')],
                flags: MessageFlags.Ephemeral,
            });
        }
    }

    const cmd = commands.find(c => c.data.name === interaction.commandName);
    if (!cmd) return;

    try {
        await cmd.execute(interaction);
    } catch (err) {
        console.error(`[CMD:${interaction.commandName}]`, err);
        const reply = interaction.deferred || interaction.replied ? interaction.editReply.bind(interaction) : interaction.reply.bind(interaction);
        reply({ embeds: [card('Error', err.message)], flags: MessageFlags.Ephemeral }).catch(() => {});
    }
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (!message.inGuild()) return;

    const isAutoFeatureChannel =
        Boolean(getLuaChannel(message.guildId) && message.channelId === getLuaChannel(message.guildId))
        || ['youtube', 'tiktok', 'spotify'].some(p => getBbChannel(message.guildId, p) === message.channelId)
        || Boolean(getBpChannel(message.guildId) && message.channelId === getBpChannel(message.guildId))
        || Boolean(getAiChannel(message.guildId) && message.channelId === getAiChannel(message.guildId));

    if (isAutoFeatureChannel) {
        const isAdmin = message.member?.permissions?.has(PermissionFlagsBits.Administrator) || message.member?.permissions?.has(PermissionFlagsBits.ManageGuild);
        if (!isAdmin && !isUserVerified(message.guildId, message.author.id)) {
            await message.reply({ content: '🔒 Kamu belum **Verification**. Klik tombol **Verify** di panel verifikasi.', allowedMentions: { repliedUser: false } }).catch(() => {});
            return;
        }
    }

    const luaAttachment = message.attachments.find(isLuaAttachment) || null;
    if (luaAttachment) {
        const luaCh = getLuaChannel(message.guildId);
        if (luaCh && message.channelId === luaCh) {
            await handleAutoLuaCheck(message, luaAttachment);
            return;
        }
    }

    const attachment = message.attachments.find(isAudioAttachment) || null;
    if (attachment) {
        const configuredBbChannel = ['youtube', 'tiktok', 'spotify'].some(platform => getBbChannel(message.guildId, platform) === message.channelId);
        if (configuredBbChannel) {
            const loading = await message.reply({ content: 'Memproses lampiran audio...', allowedMentions: { repliedUser: false } }).catch(() => null);
            try {
                const result = await processAudioAttachment(attachment);
                const embed = new EmbedBuilder()
                    .setColor(0x57F287)
                    .setTitle('Audio Berhasil Diproses')
                    .setDescription(`**Judul:** ${result.title}\n**Link MP3:** ${result.url}`)
                    .setTimestamp();

                if (loading) await loading.edit({ content: null, embeds: [embed] });
                else await message.reply({ embeds: [embed] });
            } catch (error) {
                logError('AUTO_PROCESS', error, `user=${message.author.id}`);
                const errEmbed = card('Proses Audio Gagal', error.message);
                if (loading) await loading.edit({ content: null, embeds: [errEmbed] }).catch(() => {});
                else await message.reply({ embeds: [errEmbed] }).catch(() => {});
            }
            return;
        }
    }

    if (!message.content) return;
    const urlMatch = message.content.match(/https?:\/\/\S+/i);
    const url = urlMatch ? urlMatch[0] : null;

    const bbPlatforms = ['youtube', 'tiktok', 'spotify'];
    let matchedType = null;
    for (const p of bbPlatforms) {
        const ch = getBbChannel(message.guildId, p);
        if (ch && message.channelId === ch) { matchedType = p; break; }
    }

    if (matchedType) {
        if (!url) return;
        if (detectPlatform(url) !== matchedType) return;
        await handleAutoBb(message, url, matchedType);
        return;
    }

    const bpCh = getBpChannel(message.guildId);
    if (bpCh && message.channelId === bpCh) {
        if (!url) return;
        await handleAutoBypass(message, url);
        return;
    }

    const aiCh = getAiChannel(message.guildId);
    if (aiCh && message.channelId === aiCh) {
        await handleAutoAiChat(message);
    }
});

async function handleAutoBb(message, url, type) {
    let loading = await message.reply({ content: 'Processing...', allowedMentions: { repliedUser: false } }).catch(() => null);
    if (!loading) return;

    const start = Date.now();
    try {
        const data = await uploadAudio({ url, type });
        const executionMs = Date.now() - start;
        const payload = data.data || data;

        const embed = buildBbResultPayload({
            title: payload.title || 'Unknown Title',
            platform: PLATFORMS[type]?.label || type,
            requester: `<@${message.author.id}>`,
            sourceUrl: url,
            top4topUrl: payload.top4topUrl || null,
            executionMs,
        });

        await loading.edit({ content: null, embeds: [embed] });
    } catch (err) {
        const errEmbed = card('Upload Gagal', err.message);
        await loading.edit({ content: null, embeds: [errEmbed] }).catch(() => {});
    }
}

async function handleAutoBypass(message, url) {
    let loading = await message.reply({ content: 'Processing...', allowedMentions: { repliedUser: false } }).catch(() => null);
    if (!loading) return;

    const start = Date.now();
    try {
        const data = await bypassLink({ url });
        const executionMs = Date.now() - start;
        const payload = data.data || data;

        const embed = buildBypassResultPayload({
            requester: `<@${message.author.id}>`,
            originalUrl: url,
            bypassedUrl: payload.bypassedUrl || null,
            executionMs,
        });

        await loading.edit({ content: null, embeds: [embed] });
    } catch (err) {
        const errEmbed = card('Bypass Gagal', err.message);
        await loading.edit({ content: null, embeds: [errEmbed] }).catch(() => {});
    }
}

let isShuttingDown = false;
async function handleGracefulShutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    try {
        setBotStatusMode('offline');
        if (client.user) client.user.setPresence({ activities: [{ name: 'Server Offline', type: ActivityType.Watching }], status: 'dnd' });
        await syncBotBioWithStatus('offline');
        await syncMonitorMessages(null, false);
    } catch (_) {}
    process.exit(0);
}

process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('unhandledRejection', (err) => console.error('[UNHANDLED]', err?.stack || err));
process.on('uncaughtException', (err) => console.error('[UNCAUGHT]', err?.stack || err));

client.login(DISCORD_TOKEN);
