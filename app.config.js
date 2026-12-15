// Läser app.json och lägger till sökvägen som webbplatsen ligger under.
// Netlify: webbplatsen ligger på roten (ingen sökväg behövs).
// GitHub Pages: workflowet sätter EXPO_BASE_URL=/Fajr.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL ?? '' },
});
