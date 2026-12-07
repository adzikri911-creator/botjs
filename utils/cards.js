const { EmbedBuilder } = require('discord.js');

function card(title, content) {
    const cleanTitle = title.replace(/^###\s*◆?\s*/, '').trim();
    return new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle(cleanTitle || 'Vertex Notification')
        .setDescription(content)
        .setTimestamp();
}

function cardSections(title, sections) {
    const cleanTitle = title.replace(/^###\s*◆?\s*/, '').trim();
    const list = Array.isArray(sections) ? sections : [sections];
    
    return new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle(cleanTitle || 'Vertex Information')
        .setDescription(list.join('\n\n'))
        .setTimestamp();
}

function cardProgress({ title, label, pct, frameIdx }) {
    const cleanTitle = title.replace(/^###\s*◆?\s*/, '').trim();
    const frames = ['🚀', '⏳', '🌀', '💫', '⚡', '✨', '🔄', '🔮'];
    const icon = frames[frameIdx % frames.length];
    
    const totalBlocks = 12;
    const filled = Math.round((pct / 100) * totalBlocks);
    const empty = totalBlocks - filled;
    const bar = '█'.repeat(filled) + '▒'.repeat(empty);
    const percentFormatted = Math.min(100, Math.max(0, Math.round(pct)));

    return new EmbedBuilder()
        .setColor(0xFEE75C)
        .setTitle(cleanTitle || 'Processing...')
        .setDescription([
            `> ${icon} **${label}**`,
            ``,
            `\`[${bar}]\` **${percentFormatted}%**`,
            `_Mohon tunggu sebentar, sistem sedang memproses..._`
        ].join('\n'))
        .setTimestamp();
}

function field(name, value) {
    return `**${name}** → ${value}`;
}

function buildBbResultPayload({ title, platform, requester, sourceUrl, top4topUrl, executionMs }) {
    const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('🎵 Audio Berhasil Diproses')
        .addFields(
            { name: 'Judul', value: title, inline: false },
            { name: 'Platform', value: platform, inline: true },
            { name: 'Peminta', value: requester, inline: true },
            { name: 'Waktu Proses', value: `${(executionMs / 1000).toFixed(1)} detik`, inline: true },
            { name: 'Link Sumber', value: sourceUrl, inline: false }
        )
        .setTimestamp();

    if (top4topUrl) {
        embed.addFields({ name: 'Link MP3 / Audio', value: top4topUrl, inline: false });
    }

    return embed;
}

function buildBypassResultPayload({ requester, originalUrl, bypassedUrl, executionMs }) {
    return new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('🔗 Bypass Berhasil')
        .addFields(
            { name: 'Peminta', value: requester, inline: true },
            { name: 'Waktu Proses', value: `${(executionMs / 1000).toFixed(1)} detik`, inline: true },
            { name: 'Link Asli', value: originalUrl, inline: false },
            { name: 'Hasil Bypass', value: bypassedUrl || 'Tidak ditemukan link tujuan', inline: false }
        )
        .setTimestamp();
}

module.exports = {
    card,
    cardSections,
    cardProgress,
    field,
    buildBbResultPayload,
    buildBypassResultPayload,
};
