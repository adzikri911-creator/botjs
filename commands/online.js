const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { cardSections, field } = require('../utils/cards');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('online')
        .setDescription('[ADMIN] Kembalikan status & bio bot menjadi Online normal')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        if (typeof interaction.client.setOperationalMode === 'function') {
            await interaction.client.setOperationalMode('online', interaction.user);
        }

        return interaction.editReply({
            embeds: [cardSections('Mode Online Aktif', [
                [
                    field('Status Bot', 'Online'),
                    field('Bio & Presence', 'Otomatis diperbarui'),
                ].join('\n'),
            ])],
        });
    },
};
