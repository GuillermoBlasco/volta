export const contacts = [
  { name: 'Mercè', id: 'old_woman', trade: 'Retired postmistress' },
  { name: 'Lev', id: 'builder', trade: 'Crane operator' },
  { name: 'Inés', id: 'office_woman', trade: 'Marine insurance' },
  { name: 'El Correu', id: 'waiter', trade: 'Night printer' },
];

export const dispatches = [
  {
    title: 'The weight of light', distance: 155,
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
    title: 'A very punctual fire', distance: 235,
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
    title: 'The morning edition', distance: 315,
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
