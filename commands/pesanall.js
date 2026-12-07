const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { cardSections, field } = require('../utils/cards');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('pesanall')
        .setDescription('[ADMIN] Kirim pesan broadcast ke semua channel BB yang terpasang')
        .addStringOption(o => o
            .setName('pesan')
            .setDescription('Isi pesan pengumuman / update')
            .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const pesan = interaction.options.getString('pesan', true);
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const result = typeof interaction.client.broadcastToBbChannels === 'function'
            ? await interaction.client.broadcastToBbChannels(pesan)
            : { sent: 0, skipped: 0 };

        return interaction.editReply({
            embeds: [cardSections('Broadcast Selesai', [
                [
                    field('Terkirim', `${result.sent} channel`),
                    field('Dilewati', `${result.skipped} channel/server`),
                ].join('\n'),
            ])],
        });
    },
};
