async function index(folder) {
  const response = await fetch(`./data/radio/${folder}/index.json`);
  if (!response.ok) throw new Error(`Radio: ${folder} index returned ${response.status}`);
  return response.json();
}

export async function catalog() {
  const [music, talk] = await Promise.all([index('music'), index('talk')]);
  return { stations: [...music, ...talk.stations].sort((a, b) => a.fm - b.fm), ads: talk.ads };
}
