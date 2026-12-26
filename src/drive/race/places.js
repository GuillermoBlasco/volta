/** Where a race can begin. at: the start, the gates in order and the finish, as [lat, lon]; the way between them is found on the map when the race is chosen. rivals: how many cars besides the player's, seven at most. */
export const RACES = [
  { id: 'granvia', name: 'Gran Via', text: 'Plaça d’Espanya to Tetuan. Straight, wide and very fast.', rivals: 7, at: [[41.3766, 2.1512], [41.3853, 2.1630], [41.3950, 2.1753]] },
  { id: 'platja', name: 'From Colom to the beach', text: 'Along the old harbour and out to the Port Olímpic.', rivals: 7, at: [[41.3757, 2.1777], [41.3812, 2.1830], [41.3880, 2.1960], [41.3925, 2.2020]] },
  { id: 'diagonal', name: 'Diagonal Mar', text: 'Glòries to the Fòrum. The streets go round, the squares go straight.', rivals: 6, at: [[41.4030, 2.1905], [41.4062, 2.2000], [41.4095, 2.2105], [41.4100, 2.2170]] },
  { id: 'arago', name: 'Carrer d’Aragó', text: 'Down one side of the Eixample and back up the other.', rivals: 6, at: [[41.3825, 2.1500], [41.3905, 2.1610], [41.3985, 2.1715], [41.4045, 2.1798]] },
  { id: 'sagrada', name: 'Round the Sagrada Família', text: 'Corner after corner. Whoever knows the pavements wins.', rivals: 5, at: [[41.4055, 2.1700], [41.4030, 2.1790], [41.4100, 2.1770], [41.4115, 2.1735]] },
  { id: 'tibidabo', name: 'Up to Tibidabo', text: 'From the Diagonal to the foot of the mountain, uphill all the way.', rivals: 5, at: [[41.3975, 2.1480], [41.4050, 2.1400], [41.4110, 2.1335], [41.4165, 2.1300]] },
];
/** Euros for the first three. */
export const PRIZES = [300, 150, 75];

/** Who one meets at the start. car: a vehicle of src/traffic.js; skill: how much of the road's grip they dare to use. */
export const RIVALS = [
  { name: 'Quim, taxi 2214', car: 'taxi_bcn', color: 0xffffff, skill: .97, says: ['Night rate applies. Even at noon.', 'I know a way round. I always know a way round.'] },
  { name: 'Marta de Gràcia', car: 'car_small', color: 0xb01822, skill: .95, says: ['I gave up a parking space for this.', 'If you scratch it, you find me a new space.'] },
  { name: 'Nil, 19', car: 'car_hatch', color: 0xd9661a, skill: .99, says: ['Does your mum know you have the car?', 'I passed the test on Tuesday.'] },
  { name: 'Doctora Puig', car: 'car_saloon', color: 0x14233f, skill: .96, says: ['I have a patient at the finish. He is early.', 'This will not hurt. Me.'] },
  { name: 'Àvia Rosario', car: 'car_suv', color: 0xc9b48a, skill: .98, says: ['I drove here before there were one-way streets.', 'Seat belt, sweetheart. I am not going to wait.'] },
  { name: 'Senyor Vilar', car: 'car_electric', color: 0x1f5fae, skill: .94, says: ['Eleven per cent battery. That is plenty for you.', 'I charge at home. And I win at home.'] },
  { name: 'Toni, parcels', car: 'van_white_bcn', color: 0xf1f1ee, skill: .93, says: ['Your parcel gets there before you do.', 'Two hundred stops today. You are one of them.'] },
];
