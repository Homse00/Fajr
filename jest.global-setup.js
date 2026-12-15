// Alla tester körs i svensk tidszon så att sommartidstesterna blir deterministiska
// oavsett om de körs på Windows, macOS eller Linux.
module.exports = async () => {
  process.env.TZ = 'Europe/Stockholm';
};
