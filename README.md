# Sayuri Games

Site web **Sayuri Games** + bot Discord. Les joueurs se connectent avec Discord, jouent à des minijeux pour gagner des **Sayucoins**, et peuvent dépenser 1000 Sayucoins pour tourner la **roulette** et gagner un rôle Discord.

## Structure

- **`bot/`** — Bot Discord (préfixe `-`), stocke les données dans MongoDB, expose une API pour le site. À déployer sur **Railway** avec `MONGO_URL`.
- **`gamesite/`** — Site Next.js (auth Discord, jeux, classement, roulette). À déployer sur **Vercel**.

## Bot Discord (`bot/`)

### Variables d'environnement (Railway)

- `DISCORD_TOKEN` — Token du bot
- `MONGO_URL` — URL MongoDB (Railway ou Atlas)
- `GUILD_ID` — ID du serveur Discord
- `API_KEY` — Clé secrète partagée avec le site (à mettre aussi dans Vercel)
- `PORT` — Optionnel (défaut 3001)
- `RANKING_CHANNEL_ID` — Optionnel : ID du salon où poster le classement toutes les heures

### Commandes

- `-argent` / `-balance` / `-solde` — Affiche tes Sayucoins
- `-ranking` / `-classement` — Affiche le top 15
- `-setranking` — (Admin) Définit le salon actuel pour le classement horaire

### Roulette (rôles)

Les 6 rôles et leurs chances (1 %, 4 %, 10 %, 20 %, 30 %, 35 %) sont dans `bot/config.js`. Quand un membre gagne à la roulette sur le site, le bot lui attribue le rôle sur le serveur.

## Site (`gamesite/`)

### Variables d'environnement (Vercel)

- `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` — OAuth Discord (même app que le bot ou app séparée)
- `NEXTAUTH_URL` — URL du site (ex. `https://sayuri-games.vercel.app`)
- `NEXTAUTH_SECRET` — Secret NextAuth (générer avec `openssl rand -base64 32`)
- `BOT_API_URL` — URL de l’API du bot (ex. `https://ton-bot.railway.app`)
- `API_KEY` — Même valeur que `API_KEY` du bot
- `NEXT_PUBLIC_APP_URL` — Optionnel, URL du site pour les requêtes serveur

### Lien Discord

Le site contient un lien vers **discord.gg/sayuri**.

### Image de fond

L’image manga en arrière-plan est dans `gamesite/public/background.png`. Si tu as une autre image, remplace ce fichier.

## Déploiement

1. **MongoDB** — Crée une base sur Railway ou MongoDB Atlas, récupère `MONGO_URL`.
2. **Bot** — Crée une app Discord, ajoute le bot sur ton serveur, récupère `DISCORD_TOKEN` et `GUILD_ID`. Déploie le dossier `bot/` sur Railway avec `MONGO_URL`, `DISCORD_TOKEN`, `GUILD_ID`, `API_KEY`. Optionnel : dans un salon, tape `-setranking` pour le classement horaire.
3. **Site** — Crée une app Discord (ou utilise la même) pour OAuth : Redirect URI `https://ton-site.vercel.app/api/auth/callback/discord`. Déploie `gamesite/` sur Vercel avec les variables ci-dessus. `BOT_API_URL` doit pointer vers l’URL publique du bot sur Railway.

## Lancer en local

- **Bot** : `cd bot && npm install && npm start` (avec un `.env` contenant les variables).
- **Site** : `cd gamesite && npm install && npm run dev` (avec un `.env.local`).

Le classement est rafraîchi toutes les heures sur le site (revalidate 3600) et posté dans le salon défini par `-setranking` toutes les heures.
