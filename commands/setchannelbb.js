const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setBbChannel, getBbChannelsForGuild } = require('../utils/storage');
const { PLATFORMS } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannelbb')
        .setDescription('[ADMIN] Set channel otomatis untuk Boombox (BB)')
        .addStringOption(o => o
            .setName('platform')
            .setDescription('Pilih platform')
            .setRequired(true)
            .addChoices(
                { name: 'YouTube', value: 'youtube' },
                { name: 'TikTok', value: 'tiktok' },
                { name: 'Spotify', value: 'spotify' },
            ))
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel tujuan')
            .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const platform = interaction.options.getString('platform', true);
        const channel = interaction.options.getChannel('channel', true);

        const perms = channel.permissionsFor(interaction.guild.members.me);
        if (!perms?.has(['ViewChannel', 'SendMessages'])) {
            return interaction.reply({
                embeds: [card('⚠ Permission Kurang', `Bot butuh izin View Channel dan Send Messages di ${channel}.`)],
                flags: MessageFlags.Ephemeral,
            });
        }

        setBbChannel(interaction.guildId, platform, channel.id);
        const current = getBbChannelsForGuild(interaction.guildId);

        const listLines = Object.entries(PLATFORMS).map(([key, p]) => {
            const chId = current[key];
            return field(p.label, chId ? `<#${chId}>` : '_belum di-set_');
        });

        return interaction.reply({
            embeds: [cardSections('BB Channel Di-set', [
                [
                    field('Platform', PLATFORMS[platform].label),
                    field('Channel', `${channel}`),
                ].join('\n'),
                listLines.join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
