const {
    SlashCommandBuilder, MessageFlags, PermissionFlagsBits,
    ActionRowBuilder, ButtonBuilder, ButtonStyle,
} = require('discord.js');
const { cardSections, field } = require('../utils/cards');

const REQUEST_FITUR_BTN_ID = 'vertex_open_request_fitur_modal';

module.exports = {
    REQUEST_FITUR_BTN_ID,
    data: new SlashCommandBuilder()
        .setName('panelrequestfitur')
        .setDescription('[ADMIN] Kirim panel tombol Request Fitur ke channel ini')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(REQUEST_FITUR_BTN_ID)
                .setLabel('Request Fitur')
                .setStyle(ButtonStyle.Primary)
        );

        const embed = cardSections('Panel Request Fitur', [
            'Klik tombol **Request Fitur** di bawah untuk mengajukan ide atau fitur baru.',
            [
                field('Field Form', 'Nama, Nama Fitur, Kerja Fitur, Hasil Fitur'),
                field('Tujuan', 'otomatis dikirim ke channel logs saran fitur'),
            ].join('\n'),
        ]);

        await interaction.channel.send({
            embeds: [embed],
            components: [row],
        });

        return interaction.reply({
            content: 'Panel Request Fitur berhasil dikirim!',
            flags: MessageFlags.Ephemeral,
        });
    },
};
