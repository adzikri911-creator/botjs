const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setAiChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannelai')
        .setDescription('[ADMIN] Set channel otomatis untuk Chat AI Gemini')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel tujuan chat AI')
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

        setAiChannel(interaction.guildId, channel.id);

        return interaction.reply({
            embeds: [cardSections('AI Channel Di-set', [
                [
                    field('Channel', `${channel}`),
                    field('Info', 'kirim pesan teks di channel ini untuk dibalas otomatis oleh AI'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
