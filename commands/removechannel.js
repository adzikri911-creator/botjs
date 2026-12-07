const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const {
    removeBbChannel, removeBpChannel, removeAiChannel, removeLuaChannel, getBbChannelsForGuild,
} = require('../utils/storage');
const { PLATFORMS } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('removechannel')
        .setDescription('[ADMIN] Hapus channel auto (bb / bp / ai / lua)')
        .addStringOption(o => o
            .setName('tipe')
            .setDescription('Tipe channel')
            .setRequired(true)
            .addChoices(
                { name: 'Boombox (BB)', value: 'bb' },
                { name: 'Bypass (BP)', value: 'bp' },
                { name: 'Chat AI (AI)', value: 'ai' },
                { name: 'Check Lua (LUA)', value: 'lua' },
            ))
        .addStringOption(o => o
            .setName('platform')
            .setDescription('Khusus BB: platform yang mau dihapus')
            .setRequired(false)
            .addChoices(
                { name: 'YouTube', value: 'youtube' },
                { name: 'TikTok', value: 'tiktok' },
                { name: 'Spotify', value: 'spotify' },
            ))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const tipe = interaction.options.getString('tipe', true);
        const platform = interaction.options.getString('platform');

        if (tipe === 'bb') {
            if (!platform) {
                return interaction.reply({
                    embeds: [card('⚠ Platform Wajib', 'Khusus BB, pilih platform yang mau dihapus.')],
                    flags: MessageFlags.Ephemeral,
                });
            }
            const ok = removeBbChannel(interaction.guildId, platform);
            const current = getBbChannelsForGuild(interaction.guildId);
            const listLines = Object.entries(PLATFORMS).map(([key, p]) => {
                const chId = current[key];
                return field(p.label, chId ? `<#${chId}>` : '_belum di-set_');
            });
            return interaction.reply({
                embeds: [cardSections('BB Channel Dihapus', [
                    [
                        field('Platform', PLATFORMS[platform].label),
                        field('Status', ok ? 'berhasil dihapus' : 'tidak ditemukan'),
                    ].join('\n'),
                    listLines.join('\n'),
                ])],
                flags: MessageFlags.Ephemeral,
            });
        }

        if (tipe === 'bp') {
            const ok = removeBpChannel(interaction.guildId);
            return interaction.reply({
                embeds: [cardSections('BP Channel Dihapus', [
                    field('Status', ok ? 'berhasil dihapus' : 'tidak ada channel BP'),
                ])],
                flags: MessageFlags.Ephemeral,
            });
        }

        if (tipe === 'ai') {
            const ok = removeAiChannel(interaction.guildId);
            return interaction.reply({
                embeds: [cardSections('AI Channel Dihapus', [
                    field('Status', ok ? 'berhasil dihapus' : 'tidak ada channel AI'),
                ])],
                flags: MessageFlags.Ephemeral,
            });
        }

        if (tipe === 'lua') {
            const ok = removeLuaChannel(interaction.guildId);
            return interaction.reply({
                embeds: [cardSections('Lua Channel Dihapus', [
                    field('Status', ok ? 'berhasil dihapus' : 'tidak ada channel Lua'),
                ])],
                flags: MessageFlags.Ephemeral,
            });
        }
    },
};
