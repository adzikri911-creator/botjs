const { SlashCommandBuilder } = require('discord.js');
const { card } = require('../utils/cards');
const { processAudioAttachment, logError } = require('../utils/audio');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('process')
        .setDescription('Proses file audio yang dilampirkan')
        .addAttachmentOption(o => o
            .setName('file')
            .setDescription('File audio yang ingin diproses')
            .setRequired(true))
        .toJSON(),

    async execute(interaction) {
        const attachment = interaction.options.getAttachment('file', true);
        await interaction.deferReply();

        try {
            const result = await processAudioAttachment(attachment);
            return interaction.editReply({
                embeds: [card('Audio Berhasil Diproses', [
                    `**Judul:** ${result.title}`,
                    `**Peminta:** <@${interaction.user.id}>`,
                    `**Waktu proses:** ${(result.elapsedMs / 1000).toFixed(1)} detik`,
                    '',
                    `**Link MP3:** ${result.url}`,
                ].join('\n'))],
            });
        } catch (error) {
            logError('PROCESS_CMD', error, `user=${interaction.user.id}`);
            return interaction.editReply({
                embeds: [card('Proses Audio Gagal', error.message || 'Unknown error')],
            });
        }
    },
};
