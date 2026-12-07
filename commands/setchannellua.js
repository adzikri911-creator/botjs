const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { card, cardSections, field } = require('../utils/cards');
const { setLuaChannel } = require('../utils/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannellua')
        .setDescription('[ADMIN] Set channel otomatis untuk check file .lua / .luac (MonetLoader)')
        .addChannelOption(o => o
            .setName('channel')
            .setDescription('Channel tujuan check file Lua')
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

        setLuaChannel(interaction.guildId, channel.id);

        return interaction.reply({
            embeds: [cardSections('Lua Channel Di-set', [
                [
                    field('Channel', `${channel}`),
                    field('Format Didukung', '`.lua` & `.luac`'),
                    field('Cara Pakai', 'kirim file `.lua` atau `.luac` ke channel tersebut'),
                ].join('\n'),
            ])],
            flags: MessageFlags.Ephemeral,
        });
    },
};
