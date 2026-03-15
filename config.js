module.exports = {
  prefix: '-',
  rouletteCost: 1000,
  rouletteRoles: [
    { id: '1479163259297861845', chance: 1, name: 'Rôle 1' },
    { id: '1478138748616052756', chance: 4, name: 'Rôle 2' },
    { id: '1478480011303452735', chance: 10, name: 'Rôle 3' },
    { id: '1470854476859441242', chance: 20, name: 'Rôle 4' },
    { id: '1477763567167082506', chance: 30, name: 'Rôle 5' },
    { id: '1477766282299572254', chance: 35, name: 'Rôle 6' },
  ],
  sayucoinsByDifficulty: {
    easy: { min: 5, max: 15 },
    medium: { min: 20, max: 50 },
    hard: { min: 60, max: 120 },
  },
};
