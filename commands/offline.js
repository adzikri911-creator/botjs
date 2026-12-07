const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { cardSections, field } = require('../utils/cards');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('offline')
        .setDescription('[ADMIN] Ubah status & bio bot menjadi Server Offline / Maintenance')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        if (typeof interaction.client.setOperationalMode === 'function') {
            await interaction.client.setOperationalMode('offline', interaction.user);
        }

        return interaction.editReply({
            embeds: [cardSections('Mode Offline Aktif', [
                [
                    field('Status Bot', 'Server Offline / Maintenance'),
                    field('Bio & Presence', 'Otomatis diperbarui'),
                ].join('\n'),
            ])],
        });
    },
};
