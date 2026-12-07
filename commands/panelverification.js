const {
    SlashCommandBuilder, MessageFlags, PermissionFlagsBits,
    EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
} = require('discord.js');
const { card } = require('../utils/cards');
const { setVerificationRole } = require('../utils/storage');

const VERIFY_BTN_ID = 'vertex_open_verification_flow';

module.exports = {
    VERIFY_BTN_ID,
    data: new SlashCommandBuilder()
        .setName('panelverification')
        .setDescription('[ADMIN] Kirim panel Verification System ke channel ini')
        .addRoleOption(o => o
            .setName('role')
            .setDescription('Role opsional yang diberikan setelah verify')
            .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .toJSON(),

    async execute(interaction) {
        const role = interaction.options.getRole('role');
        if (role) {
            setVerificationRole(interaction.guildId, role.id);
        }

        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('🔄 Verification System')
            .setDescription('Click the button below to prove you\'re human and access all bot features.');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(VERIFY_BTN_ID)
                .setLabel('Verify')
                .setEmoji('🔄')
                .setStyle(ButtonStyle.Primary)
        );

        await interaction.channel.send({
            embeds: [embed],
            components: [row],
        });

        return interaction.reply({
            embeds: [card('Panel Verification Terkirim', role
                ? `Panel verifikasi berhasil dikirim dengan role verifikasi ${role}.`
                : 'Panel verifikasi berhasil dikirim.'
            )],
            flags: MessageFlags.Ephemeral,
        });
    },
};
