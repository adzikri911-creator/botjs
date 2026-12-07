const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setVerificationLogChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setlogverification')
        .setDescription('[ADMIN] Set channel logs untuk verification member')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel logs verification')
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

        setVerificationLogChannel(interaction.guildId, channel.id);

        return interaction.reply({
            embeds: [cardSections('Logs Verification Di-set', [
                [
                    field('Channel Logs', `${channel}`),
                    field('Info', 'aktivitas verifikasi member dicatat di channel ini'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
