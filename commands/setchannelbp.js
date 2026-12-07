const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setBpChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannelbp')
        .setDescription('[ADMIN] Set channel otomatis untuk Bypass (BP)')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel tujuan Bypass')
            .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const channel = interaction.options.getChannel('channel', true);
        const perms = channel.permissionsFor(interaction.guild.members.me);
        if (!perms?.has(['ViewChannel', 'SendMessages'])) {
            return interaction.reply({
                embeds: [card('⚠ Permission Kurang', `Bot butuh izin View Channel dan Send Messages di ${channel}.`)],
                flags: MessageFlags.Ephemeral,
            });
        }

        setBpChannel(interaction.guildId, channel.id);

        return interaction.reply({
            embeds: [cardSections('BP Channel Di-set', [
                [
                    field('Channel', `${channel}`),
                    field('Info', 'kirim link di channel ini untuk di-bypass otomatis'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
