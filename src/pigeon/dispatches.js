export const contacts = [
  { name: 'Mercè', id: 'old_woman', trade: 'Retired postmistress', x: -24, z: -10, place: 'Plaça de Catalunya',
    why: 'Mercè hides messages in birdseed. In this flock, one more pigeon goes unnoticed.' },
  { name: 'Lev', id: 'builder', trade: 'Crane operator', x: 683, z: 1260, place: 'Portal de la Pau',
    why: 'Lev saw the cargo leave the port. Meet him by the water to check the weight slips.' },
  { name: 'Inés', id: 'office_woman', trade: 'Marine insurance', x: 1160.6, z: 437, place: 'Pla de Palau',
    why: 'Inés keeps the shipping records by the old customs house. Find the original claim.' },
  { name: 'El Correu', id: 'waiter', trade: 'Night printer', x: 1265, z: 287, place: 'Estació de França',
    why: 'The night printer is outside the station. Get him the warning before the freight train leaves.' },
];

export const dispatches = [
  {
    title: 'The weight of light',
    send: [
      'Come down, little one. See the man photographing us? Smile. He thinks I’m your lunch.',
      'I told my sister in Kyiv about a shipment. Just her. The next morning a stranger read me our call, right down to the kettle boiling.',
      'So now we keep lofts. Barcelona, Marseille, Odesa. A little millet for you, a little paper for Lev. Mind the men in suits.',
    ],
    note: 'LEV — Twelve generators for Kyiv left the port at dawn. The crane drew no current. What did you lift?',
    receive: [
      'Air. Twelve boxes of beautiful Spanish air. I kept the weight slips.',
      'Funny thing. Somebody insured those empty boxes against a Russian strike. Three days before we loaded them.',
    ],
    ambush: ['stone'],
  },
  {
    title: 'A very punctual fire',
    send: [
      'The union sent the slips to city hall. By lunch, the copies in our own outbox were blank.',
      'Inés still has the carbon paper. Tell her I’m sorry about the wedding. She’ll know which one.',
    ],
    note: 'INÉS — Claim 814. Look under the bride’s name. Who signed for the fire?',
    receive: [
      'My wedding. My signature. On the day I was in a white dress in Girona, I inspected a burning warehouse in Odesa.',
      'Here’s the funny bit. Look at the date on the fire report. It’s tomorrow.',
    ],
    ambush: ['dart', 'stone'],
  },
  {
    title: 'The morning edition',
    send: [
      'I followed the payout. Half to a councillor’s yacht club. Half to a Moscow broker who buys railway timetables across Europe.',
      'He has the departure times for the real generators. The warning has to beat the train.',
      'Find the printer in the waiter’s apron. He runs the night edition. He also makes terrible coffee.',
    ],
    note: 'CORREU — Hold freight 814. Print the weight slips. Run the names of the buyers, not the witnesses. Burn this.',
    receive: [
      'The night crew uncoupled the wagons. The hospital gets its lights. Our councillor gets the front page.',
      'Hang on. There’s writing inside the fold. Mercè’s hand. “Count the birds that come home.”',
      'We sent out six. You’re number seven.',
    ],
    ambush: ['dart', 'stone', 'dart'],
  },
];
