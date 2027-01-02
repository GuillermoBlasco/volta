/**
 * Where a race can begin. at: the start, the gates in order and the finish, as [lat, lon]; the way between them is found on the map when the race is chosen.
 * rivals: how many cars besides the player's, seven at most; with none it is a drive for its own sake, without places or prizes. corners: the name of each gate.
 * laps: the way closes, and the finish is where it began. elimination: as many laps as rivals, and the last one drops out after each.
 * kind 'traps': every gate is a speed camera, and the highest total wins. kind 'clock': alone, and each gate gives more time.
 * fast: metres a second the rivals aim for on a straight, where the road is better than a street. purse: how many times the usual prizes it pays. runOut: metres of road behind the finish, where the usual few are not enough to stop.
 */
export const RACES = [
  { id: 'granvia', name: 'Gran Via', text: 'Plaça d’Espanya to Tetuan. Straight, wide and very fast.', rivals: 7, at: [[41.3766, 2.1512], [41.3853, 2.1630], [41.3950, 2.1753]] },
  { id: 'platja', name: 'From Colom to the beach', text: 'Along the old harbour and out to the Port Olímpic.', rivals: 7, at: [[41.3757, 2.1777], [41.3812, 2.1830], [41.3880, 2.1960], [41.3925, 2.2020]] },
  { id: 'diagonal', name: 'Diagonal Mar', text: 'Glòries to the Fòrum. The streets go round, the squares go straight.', rivals: 6, at: [[41.40274, 2.19085], [41.4062, 2.2000], [41.4095, 2.2105], [41.4100, 2.2170]] },
  { id: 'arago', name: 'Carrer d’Aragó', text: 'Down one side of the Eixample and back up the other.', rivals: 6, at: [[41.3825, 2.1500], [41.3905, 2.1610], [41.3985, 2.1715], [41.4045, 2.1798]] },
  { id: 'sagrada', name: 'Round the Sagrada Família', text: 'Five laps. Last place drops out each lap until two race for the win.', rivals: 5, elimination: true, at: [[41.4055, 2.1700], [41.40229, 2.17609], [41.40608, 2.17669], [41.40863, 2.17092]] },
  { id: 'tibidabo', name: 'Up to Tibidabo', text: 'From the Diagonal to the foot of the mountain, uphill all the way.', rivals: 5, at: [[41.3975, 2.1480], [41.4050, 2.1400], [41.4110, 2.1335], [41.4165, 2.1300]] },
  { id: 'montjuic', name: 'The bends of Montjuïc', text: 'Climb past the Poble Espanyol, sweep round the stadium and make for Miramar.', rivals: 4, at: [[41.37142, 2.15081], [41.36555, 2.14731], [41.36615, 2.15569], [41.36834, 2.16057], [41.37016, 2.16879]] },
  { id: 'circuit', name: 'Montjuïc Circuit', text: 'One lap of the old Grand Prix track, the way Formula 1 drove it between 1969 and 1975.', rivals: 0, laps: 1,
    corners: ['Angle de Miramar', 'La Rosaleda', 'Teatre Grec', 'Les Vies', 'Guàrdia Urbana', 'Recta de les Fonts', 'Poble Espanyol', 'Sant Jordi', 'Recta de l’Estadi'],
    at: [[41.36609, 2.15400], [41.36757, 2.15705], [41.36844, 2.15796], [41.37023, 2.15740], [41.37045, 2.15569], [41.37130, 2.15431], [41.37203, 2.15239], [41.36949, 2.14761], [41.36558, 2.14745]] },
  { id: 'lescorts', name: 'Camp Nou to Sants', text: 'A hard left round the ground. Save some brakes for the right into Numància.', rivals: 5, at: [[41.37986, 2.11901], [41.38030, 2.12497], [41.38313, 2.12922], [41.38562, 2.13654], [41.38073, 2.14217]] },
  { id: 'meridiana', name: 'Avinguda Meridiana', text: 'Sant Andreu to the Clot. Pick a lane before the road swings south at La Sagrera.', rivals: 7, at: [[41.43493, 2.18371], [41.42692, 2.18523], [41.41897, 2.18682], [41.41057, 2.18677]] },
  { id: 'poblenou', name: 'Three turns in Poblenou', text: 'Inland from the Fòrum. Left, left, right, then flat out down Pujades.', rivals: 5, at: [[41.40630, 2.21918], [41.41137, 2.21248], [41.41221, 2.20794], [41.40990, 2.20764], [41.40301, 2.20245]] },
  { id: 'guinardo', name: 'Across the Guinardó', text: 'Follow the curve of Maragall out of Horta. The tight bends come after the climb.', rivals: 5, at: [[41.42934, 2.16230], [41.42669, 2.17167], [41.42002, 2.17302], [41.41387, 2.16179]] },
  { id: 'rondadalt', name: 'Ronda de Dalt', text: 'Six kilometres along the foot of the hills, in and out of the tunnels.', rivals: 6, fast: 66, purse: 2, at: [[41.39057, 2.10834], [41.40215, 2.11516], [41.41263, 2.12937], [41.42554, 2.14277], [41.43677, 2.14969]], under: [1, 2] },
  { id: 'mig', name: 'Ronda del Mig', text: 'From Plaça Cerdà under half the city to the Guinardó. Five tunnels.', rivals: 6, fast: 60, purse: 2, at: [[41.36437, 2.13538], [41.36541, 2.13528], [41.38992, 2.12804], [41.40030, 2.13523], [41.40794, 2.15097], [41.41175, 2.16462]] },
  { id: 'carmel', name: 'Under the Carmel', text: 'Vall d’Hebron to Lesseps, below the hill and not over it.', rivals: 5, fast: 52, purse: 1.5, at: [[41.43890, 2.15239], [41.43032, 2.15557], [41.42410, 2.15814], [41.41233, 2.16664], [41.40942, 2.15461], [41.40513, 2.14260]] },
  { id: 'vallvidrera', name: 'Through the mountain', text: 'Out by the tunnel of Vallvidrera. Hardly a bend, traffic coming towards you, and nowhere to hide.', rivals: 4, fast: 70, purse: 1.5, runOut: 620, at: [[41.40263, 2.12627], [41.42208, 2.09442]] },
  { id: 'gaudi', name: 'Two Gaudís a lap', text: 'Past La Pedrera and Casa Batlló, three times each.', rivals: 6, laps: 3, at: [[41.39384, 2.15806], [41.39383, 2.16285], [41.39014, 2.16217], [41.38948, 2.15789]] },
  { id: 'montjuicgp', name: 'Montjuïc Grand Prix', text: 'The old track again, twice round, and this time not alone.', rivals: 5, laps: 2, purse: 2,
    at: [[41.36609, 2.15400], [41.36757, 2.15705], [41.36844, 2.15796], [41.37023, 2.15740], [41.37045, 2.15569], [41.37130, 2.15431], [41.37203, 2.15239], [41.36949, 2.14761], [41.36558, 2.14745]] },
  { id: 'universitat', name: 'Round the university', text: 'Four short laps. Last place drops out each lap.', rivals: 4, elimination: true, at: [[41.38862, 2.15790], [41.38933, 2.16259], [41.38641, 2.16175], [41.38603, 2.15794]] },
  { id: 'litoral', name: 'Cameras by the sea', text: 'Ronda Litoral from the Besòs to the old coal quay. Five cameras.', rivals: 6, kind: 'traps', fast: 66, purse: 2, at: [[41.40488, 2.21648], [41.39457, 2.20512], [41.38310, 2.18807], [41.37209, 2.17584], [41.36473, 2.17091], [41.35666, 2.16156]] },
  { id: 'glories', name: 'Cameras on Aragó', text: 'Under Glòries and down Carrer d’Aragó. Four cameras.', rivals: 6, kind: 'traps', fast: 56, purse: 1.5, at: [[41.40822, 2.19321], [41.40112, 2.18377], [41.39309, 2.16609], [41.38637, 2.15716], [41.37965, 2.14824]] },
  { id: 'mar', name: 'University to the sea', text: 'Nine kilometres and a half down the Diagonal to the Fòrum.', rivals: 0, kind: 'clock', purse: 1.5, at: [[41.38505, 2.11442], [41.38800, 2.12750], [41.39250, 2.14400], [41.39680, 2.16150], [41.40350, 2.18700], [41.40980, 2.21300]] },
  { id: 'muntanya', name: 'Beach to the hills', text: 'From the Barceloneta up to the foot of Tibidabo. Nobody to beat but the clock.', rivals: 0, kind: 'clock', purse: 1.5, at: [[41.38004, 2.18729], [41.39150, 2.18000], [41.40200, 2.17200], [41.41000, 2.15600], [41.41350, 2.13100]] },
  { id: 'torna', name: 'Ronda de Dalt, homeward', text: 'Trinitat to Sarrià against the clock, in and out of the tunnels.', rivals: 0, kind: 'clock', fast: 66, purse: 2, at: [[41.44695, 2.18670], [41.44015, 2.16224], [41.43493, 2.14724], [41.42566, 2.14267], [41.41182, 2.12808], [41.40178, 2.11457]], under: [4, 5] },
  { id: 'gracia', name: 'Up to La Pedrera', text: 'Up Via Laietana, round Urquinaona and a last dash along Passeig de Gràcia.', rivals: 6, at: [[41.38150, 2.18198], [41.38773, 2.17374], [41.39229, 2.16995], [41.39543, 2.16468], [41.39602, 2.16012]] },
];
/** Euros for the first three. */
export const PRIZES = [300, 150, 75];
export const prizesOf = race => race.rivals || race.kind === 'clock' ? PRIZES.map(p => 5 * Math.round(p * (race.purse ?? 1) / 5)) : [];
/** How many times a race goes round; 0 if it does not close. */
export const lapsOf = race => race?.laps ?? (race?.elimination ? race.rivals : 0);
/** One line about what kind of race it is. */
export const sortOf = race => {
  const many = `${race.rivals} rivals`, laps = lapsOf(race);
  if (race.kind === 'clock') return 'Against the clock';
  if (race.kind === 'traps') return `Speed cameras, ${many}`;
  if (race.elimination) return `Knockout, ${many}`;
  return !race.rivals ? 'One lap, no rivals and no time limit' : laps > 1 ? `${laps} laps, ${many}` : many;
};

/** Who one meets at the start. kit: how the season calls them; skill: how much of the road's grip they dare to use. car: a vehicle of src/traffic.js, with the bodywork of tuners.js. model: a sports car of src/drive/models.js instead, in one of the paints of colours.js or the colour hex; car and color stand in until it is loaded. */
export const RIVALS = [
  { name: 'Quim, taxi 2214', home: 'granvia', trick: 'On Gran Via I pick my lane two lights ahead.', car: 'car_saloon', kit: 'nit', color: 0x242333, skill: .97, says: ['Night rate applies. Even at noon.', 'I know a way round. I always know a way round.'] },
  { name: 'Marta de Gràcia', home: 'gracia', trick: 'I can turn this little car on a tile in Gràcia.', car: 'car_small', kit: 'corall', color: 0xed1934, skill: .95, says: ['I gave up a parking space for this.', 'If you scratch it, you find me a new space.'] },
  { name: 'Nil, 19', home: 'meridiana', trick: 'On Meridiana I win the first fifty metres.', car: 'car_hatch', kit: 'brasa', color: 0xff6414, skill: .99, says: ['Does your mum know you have the car?', 'I passed the test on Tuesday.'] },
  { name: 'Doctora Puig', home: 'guinardo', trick: 'I know when to put my foot down on the climb to Guinardó.', car: 'car_saloon', kit: 'pols', color: 0xf6f5eb, skill: .96, says: ['I have a patient at the finish. He is early.', 'This will not hurt. Me.'] },
  { name: 'Àvia Rosario', home: 'montjuic', trick: 'Lift on those long Montjuïc bends and you’ll lose me, sweetheart.', car: 'car_hatch', kit: 'seda', color: 0x8531b9, skill: .98, says: ['I drove here before there were one-way streets.', 'Seat belt, sweetheart. I am not going to wait.'] },
  { name: 'Senyor Vilar', home: 'diagonal', trick: 'I save the battery for the long straights on Diagonal.', car: 'car_electric', kit: 'ona', color: 0x1354de, skill: .94, says: ['Eleven per cent battery. That is plenty for you.', 'I charge at home. And I win at home.'] },
  { name: 'Bruna, all-night courier', home: 'gaudi', trick: 'Four corners a lap, and I know the postcode of each.', model: 'toyota_gr_yaris', paint: 0, hex: '#d7141f', car: 'car_hatch', kit: 'bruna', color: 0xd7141f, skill: .98, says: ['I have a parcel for somebody at the finish.', 'Small car, short temper.'] },
  { name: 'Inspectora Camps', home: 'glories', trick: 'I put up the cameras on Aragó. Smile.', model: 'audi_tt_rs', paint: 1, hex: '#123a9c', car: 'car_hatch', kit: 'camps', color: 0x123a9c, skill: .97, says: ['Off duty until the finish line.', 'Licence, please. I am joking. Mostly.'] },
  { name: 'El Noi del Port', home: 'litoral', trick: 'The tunnel under the port is the best place to hear this engine.', model: 'ford_mustang', paint: 6, hex: '#0c7f83', car: 'car_saloon', kit: 'port', color: 0x0c7f83, skill: .96, says: ['It fell off a ship. Ask nobody.', 'Mind the cranes, and mind me.'] },
  { name: 'Xavi the mechanic', home: 'montjuicgp', trick: 'Formula 1 left Montjuïc in 1975. I stayed.', model: 'nissan_skyline_r34', paint: 1, hex: '#4b2a8c', car: 'car_saloon', kit: 'xavi', color: 0x4b2a8c, skill: .98, says: ['I have built this engine twice. This month.', 'It makes that noise because it is happy.'] },
  { name: 'Greta, Erasmus', home: 'vallvidrera', trick: 'In the tunnel you will not hear me come past.', model: 'porsche_taycan', paint: 5, hex: '#8f9daa', car: 'car_electric', kit: 'greta', color: 0x8f9daa, skill: .95, says: ['I came for one term. That was six years ago.', 'At home this would be the slow lane.'] },
  { name: 'Don Ernest', home: 'mig', trick: 'I have the Ronda del Mig to myself after dinner.', model: 'hispano_suiza_carmen', paint: 2, hex: '#5e0f26', car: 'car_saloon', kit: 'ernest', color: 0x5e0f26, skill: .96, says: ['They built these in La Sagrera when your street was a field.', 'My driver has the evening off.'] },
  { name: 'La Comtessa', home: 'carmel', trick: 'I climb faster than I go to parties.', model: 'ferrari_f40', paint: 4, car: 'car_saloon', kit: 'comtessa', color: 0xcb1827, skill: 1, says: ['No radio, no carpets, no patience.', 'I bought it new. I have been in a hurry since.'] },
  { name: 'Navalla', home: 'rondadalt', trick: 'Five tunnels. I lift in none of them.', model: 'bmw_m3_gtr', paint: 5, hex: '#dfe4e8', car: 'car_saloon', kit: 'navalla', color: 0xdfe4e8, skill: 1.04, says: ['You have come a long way up the list.', 'I do not remember losing. Remind me.'] },
  { name: 'Toni, parcels', home: 'lescorts', trick: 'I squeeze past delivery vans in Sants every morning.', car: 'car_saloon', kit: 'fletxa', color: 0xb6ed24, skill: .93, says: ['Your parcel gets there before you do.', 'Two hundred stops today. You are one of them.'] },
];
