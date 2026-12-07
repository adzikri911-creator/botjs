const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setMonitorChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setupmonitor')
        .setDescription('[ADMIN] Set channel live monitoring spesifikasi & status hosting')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel tujuan monitoring')
            .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const channel = interaction.options.getChannel('channel', true);
        const perms = channel.permissionsFor(interaction.guild.members.me);
        if (!perms?.has(['ViewChannel', 'SendMessages', 'EmbedLinks'])) {
            return interaction.reply({
                embeds: [card('⚠ Permission Kurang', `Bot butuh izin View Channel, Send Messages, dan Embed Links di ${channel}.`)],
                flags: MessageFlags.Ephemeral,
            });
        }

        setMonitorChannel(interaction.guildId, channel.id);

        if (typeof interaction.client.sendMonitorEmbed === 'function') {
            await interaction.client.sendMonitorEmbed(interaction.guildId);
        }

        return interaction.reply({
            embeds: [cardSections('Monitoring Hosting Di-set', [
                [
                    field('Channel', `${channel}`),
                    field('Refresh', 'Otomatis diperbarui setiap 5 detik'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
