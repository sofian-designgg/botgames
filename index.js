require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const express = require('express');
const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.User],
});

const app = express();
app.use(express.json());

const API_KEY = process.env.API_KEY || 'sayuri-secret-key-change-in-production';

app.get('/health', (req, res) => res.json({ ok: true }));

function authMiddleware(req, res, next) {
  const key = req.headers['x-api-key'] || req.query.apiKey;
  if (key !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.use('/api', authMiddleware);

async function getOrCreateUser(discordId, username = '') {
  let user = await User.findOne({ discordId });
  if (!user) {
    user = await User.create({ discordId, username });
  } else if (username && user.username !== username) {
    user.username = username;
    await user.save();
  }
  return user;
}

function pickRouletteRole() {
  const r = Math.random() * 100;
  let acc = 0;
  for (const role of config.rouletteRoles) {
    acc += role.chance;
    if (r < acc) return role;
  }
  return config.rouletteRoles[config.rouletteRoles.length - 1];
}

app.get('/api/ranking', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const ranking = await User.find()
      .sort({ sayucoins: -1 })
      .limit(limit)
      .lean();
    const withPosition = ranking.map((u, i) => ({
      position: i + 1,
      discordId: u.discordId,
      username: u.username,
      sayucoins: u.sayucoins,
    }));
    res.json({ ranking: withPosition });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/user/:discordId', async (req, res) => {
  try {
    const user = await User.findOne({ discordId: req.params.discordId }).lean();
    if (!user) return res.json({ discordId: req.params.discordId, sayucoins: 0, username: '' });
    res.json({
      discordId: user.discordId,
      username: user.username,
      sayucoins: user.sayucoins,
      gamesPlayed: user.gamesPlayed,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/earn', async (req, res) => {
  try {
    const { discordId, username, amount, difficulty } = req.body;
    if (!discordId || typeof amount !== 'number' || amount < 0) {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    const user = await getOrCreateUser(discordId, username || '');
    user.sayucoins += amount;
    user.totalEarned += amount;
    user.gamesPlayed += 1;
    await user.save();
    res.json({ sayucoins: user.sayucoins, earned: amount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/roulette', async (req, res) => {
  try {
    const { discordId, username } = req.body;
    if (!discordId) return res.status(400).json({ error: 'discordId required' });
    const user = await getOrCreateUser(discordId, username || '');
    if (user.sayucoins < config.rouletteCost) {
      return res.status(400).json({
        error: 'Not enough sayucoins',
        sayucoins: user.sayucoins,
        required: config.rouletteCost,
      });
    }
    user.sayucoins -= config.rouletteCost;
    await user.save();

    const won = pickRouletteRole();
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (guild) {
      const member = await guild.members.fetch(discordId).catch(() => null);
      if (member) {
        await member.roles.add(won.id).catch(() => {});
      }
    }

    res.json({
      success: true,
      sayucoins: user.sayucoins,
      wonRoleId: won.id,
      wonRoleName: won.name,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3001;
let rankingChannelId = process.env.RANKING_CHANNEL_ID;
let lastRankingPost = 0;
const RANKING_INTERVAL_MS = 60 * 60 * 1000;

async function postRanking() {
  if (!rankingChannelId) return;
  const channel = client.channels.cache.get(rankingChannelId);
  if (!channel) return;
  const now = Date.now();
  if (now - lastRankingPost < RANKING_INTERVAL_MS) return;
  lastRankingPost = now;
  try {
    const ranking = await User.find().sort({ sayucoins: -1 }).limit(20).lean();
    const lines = ranking.map((u, i) => `${i + 1}. **${u.username || u.discordId}** — ${u.sayucoins} Sayucoins`);
    const embed = {
      title: '🏆 Classement Sayuri Games (toutes les heures)',
      description: lines.join('\n') || 'Aucun joueur pour le moment.',
      color: 0xffb7c5,
      footer: { text: 'Prochaine mise à jour dans 1h' },
    };
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Ranking post error:', err);
  }
}

client.on('ready', async () => {
  console.log(`Bot connecté: ${client.user.tag}`);
  setInterval(postRanking, RANKING_INTERVAL_MS);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  const prefix = config.prefix;
  if (!message.content.startsWith(prefix)) return;
  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const cmd = args[0]?.toLowerCase();

  if (cmd === 'argent' || cmd === 'balance' || cmd === 'solde') {
    const user = await getOrCreateUser(message.author.id, message.author.username);
    return message.reply(`Tu as **${user.sayucoins}** Sayucoins.`);
  }

  if (cmd === 'ranking' || cmd === 'classement') {
    const ranking = await User.find().sort({ sayucoins: -1 }).limit(15).lean();
    const lines = ranking.map((u, i) => `${i + 1}. ${u.username || u.discordId} — ${u.sayucoins} Sayucoins`);
    const embed = {
      title: '🏆 Classement Sayuri Games',
      description: lines.join('\n') || 'Aucun joueur.',
      color: 0xffb7c5,
    };
    return message.reply({ embeds: [embed] });
  }

  if (cmd === 'setranking') {
    if (!message.member.permissions.has('Administrator')) return;
    rankingChannelId = message.channel.id;
    return message.reply('Le classement sera posté ici toutes les heures.');
  }
});

async function start() {
  await mongoose.connect(process.env.MONGO_URL);
  console.log('MongoDB connecté');
  app.listen(PORT, () => console.log(`API sur le port ${PORT}`));
  await client.login(process.env.DISCORD_TOKEN);
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
