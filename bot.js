require('dotenv').config();
const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes } = require('discord.js');
const { joinVoiceChannel, VoiceConnectionStatus, entersState } = require('@discordjs/voice');
const http = require('http');

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error('Missing DISCORD_TOKEN or CLIENT_ID in environment variables.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
  ]
});

const connections = new Map(); // guildId -> { connection, channel }

function joinAndStay(channel) {
  console.log(`Joining channel: ${channel.name} in ${channel.guild.name}`);

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: channel.guild.id,
    adapterCreator: channel.guild.voiceAdapterCreator,
    selfDeaf: true,
    selfMute: true,
  });

  connection.on(VoiceConnectionStatus.Disconnected, async () => {
    console.log(`Disconnected from ${channel.name}, attempting reconnect...`);
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
      ]);
      console.log('Reconnected successfully.');
    } catch {
      console.log('Reconnect failed, rejoining from scratch...');
      connection.destroy();
      connections.delete(channel.guild.id);
      setTimeout(() => joinAndStay(channel), 3000);
    }
  });

  connection.on(VoiceConnectionStatus.Ready, () => {
    console.log(`Ready in ${channel.name}`);
  });

  connections.set(channel.guild.id, { connection, channel });
  return connection;
}

// Slash commands definition
const commands = [
  new SlashCommandBuilder()
    .setName('join')
    .setDescription('Join your current voice channel and stay forever'),
  new SlashCommandBuilder()
    .setName('leave')
    .setDescription('Leave the voice channel'),
  new SlashCommandBuilder()
    .setName('status')
    .setDescription('Check which VC the bot is currently in'),
].map(cmd => cmd.toJSON());

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  // Register slash commands globally
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log('Slash commands registered.');
  } catch (err) {
    console.error('Failed to register commands:', err);
  }
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, guildId } = interaction;

  if (commandName === 'join') {
    const voiceChannel = interaction.member?.voice?.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: '❌ You need to be in a voice channel first.', ephemeral: true });
    }

    // Destroy existing connection if any
    const existing = connections.get(guildId);
    if (existing) {
      existing.connection.destroy();
      connections.delete(guildId);
    }

    joinAndStay(voiceChannel);
    await interaction.reply(`✅ Joined **${voiceChannel.name}** and will stay indefinitely.`);
  }

  if (commandName === 'leave') {
    const existing = connections.get(guildId);
    if (existing) {
      existing.connection.destroy();
      connections.delete(guildId);
      await interaction.reply('👋 Left the voice channel.');
    } else {
      await interaction.reply({ content: '❌ Not currently in a voice channel.', ephemeral: true });
    }
  }

  if (commandName === 'status') {
    const existing = connections.get(guildId);
    if (existing) {
      await interaction.reply(`🟢 Currently sitting in **${existing.channel.name}**.`);
    } else {
      await interaction.reply('🔴 Not in any voice channel. Use `/join` to add me.');
    }
  }
});

client.login(TOKEN);

// Keep-alive HTTP server (required for Render free tier)
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end('Bot is alive');
}).listen(PORT, () => {
  console.log(`Keep-alive server running on port ${PORT}`);
});
