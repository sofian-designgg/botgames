const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  discordId: { type: String, required: true, unique: true },
  username: { type: String, default: '' },
  sayucoins: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  gamesPlayed: { type: Number, default: 0 },
  lastRankUpdate: { type: Date, default: null },
}, { timestamps: true });

userSchema.index({ sayucoins: -1 });
userSchema.index({ totalEarned: -1 });

module.exports = mongoose.model('User', userSchema);
