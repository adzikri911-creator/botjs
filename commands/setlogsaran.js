const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setSaranLogChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setlogsaran')
        .setDescription('[ADMIN] Set channel logs untuk menampung request / saran fitur')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel logs saran fitur')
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

        setSaranLogChannel(interaction.guildId, channel.id);

        return interaction.reply({
            embeds: [cardSections('Logs Saran Fitur Di-set', [
                [
                    field('Channel Logs', `${channel}`),
                    field('Info', 'setiap request fitur otomatis masuk ke channel ini'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
