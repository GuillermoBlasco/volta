export default {
  company: 'remotely', name: 'Remotely', color: '#24364f', room: 'glass', gift: 'mug',
  role: { title: 'AI Engineer (practice)', team: 'Engineering', url: 'https://www.remotely.works/hire/ai-engineer', seen: '2026-12-26' },
  people: {
    a: { person: 'sm4r', name: 'Sebastian Alvarez', title: 'CTO', voice: { gender: 'm', age: 38, mood: 'warm, asks one short question at a time' } },
    b: { person: 'm06r', name: 'Kristian Gosvig', title: 'AI Engineer', voice: { gender: 'm', age: 29, mood: 'curious, dry, leaves room for an answer' } },
  },
  receptionist: { gender: 'f', name: 'Neus' },
  posters: ['On the desk by nine', 'Try it twice', 'Who takes the keys?'], boardTitle: 'One oven, two bills',
  goals: [{ text: 'Meet the person doing the work', flag: 'met' }, { text: 'Catch the second bill', flag: 'duplicate' }, { text: 'Leave the bakery in charge', flag: 'keys' }],
  hints: [
    { id: 'flour', where: 'desk', text: 'Neus has a floury envelope. “The baker brought this in herself. She checks the bills while the bread cools. You have until nine.”' },
    { id: 'copies', where: 'demo', text: 'A bill arrives by email. A photo of the very same bill comes in by phone. The computer gives each a different file number.' },
    { id: 'switch', where: 'poster', text: 'Under “Who takes the keys?” someone has pinned a drawing of a red switch. The label says: Back to the old list.' },
  ],
  start: 'hello', pass: { total: 61, floor: 36 },
  nodes: {
    hello: { who: 'a', say: 'Welcome to Remotely. A bakery wants us to build an AI assistant for its invoices. I brought you a sample. Sorry about the flour. Where do we start?', do: 'stand shake', shot: 'wide', options: [
      { text: 'Can I sit with whoever checks the bills tomorrow morning?', tone: 'honest', add: { fit: 7, craft: 4 }, sets: 'met', then: 'baker' },
      { text: 'Send a month of invoices. I can show you a working demo by Friday.', tone: 'bold', add: { nerve: 6, fit: -3 }, then: 'desk' },
      { text: 'I would start with the latest model. The rest can wait.', tone: 'safe', add: { craft: -5, fit: -2 }, then: 'desk' },
      { text: 'It is eight. Can we call the baker now, while the bread cools?', tone: 'bold', secret: 'flour', add: { fit: 8, nerve: 6 }, sets: 'met', then: 'baker' }] },
    baker: { who: 'b', say: 'Her name is Mar. She has twenty minutes before the shop opens. Yesterday she spent eighteen of them looking for a bill she was sure she had paid.', do: 'sit nod', shot: 'two', then: 'scope' },
    desk: { who: 'b', say: 'Here is the desk. A phone, a laptop and a biscuit tin full of paper. Your demo needs to work with at least two of those.', do: 'sit point', shot: 'two', then: 'scope' },
    scope: { who: 'a', say: 'Mar has a new oven. The installer wants his money. What is the first thing she should see on her screen?', do: 'lean', shot: 'over', options: [
      { text: 'One row per file, newest first. She can sort by amount.', tone: 'safe', add: { craft: -3 }, then: 'files' },
      { text: 'One bill, the original beside it and any matching payment. She decides.', tone: 'honest', add: { craft: 8, fit: 4 }, then: 'files' },
      { text: 'A receipt. We paid it for her. That is how you save twenty minutes.', tone: 'bluff', add: { nerve: 3, craft: -8, fit: -4 }, sets: 'paid', then: 'rush' },
      { text: 'Group the photo and email by supplier and bill number. Flag any disagreement.', tone: 'bold', secret: 'copies', add: { craft: 10, nerve: 4 }, then: 'files' }] },
    rush: { who: 'a', say: 'Keep that receipt. The installer may like your answer a little too much.', do: 'think', shot: 'close', then: 'files' },
    files: { who: 'b', say: 'Here is the payment book. Mar paid Forns Vidal for oven number 7 on Monday. Which new entry would you hold back?', do: 'point', shot: 'screen', task: {
      kind: 'spot', ask: 'Which entry repeats the paid bill?', lines: ['PAID   Forns Vidal   FV-71   €840   oven 7', 'EMAIL  Forns Vidal   FV-72    €80   fitting', 'SCAN   Forns Vila    FV-71   €840   mixer', 'PHOTO  Forns Vidal   FV-71   €840   oven 7'], right: 3, near: [2],
      good: { add: { craft: 11, nerve: 3 }, sets: 'duplicate', then: 'caught' }, ok: { add: { craft: 1 }, then: 'missed' }, bad: { add: { craft: -7, nerve: -2 }, then: 'missed' } } },
    caught: { who: 'b', say: 'Right. One oven. Two copies of the bill. One very relieved baker.', says: [{ needs: 'paid', say: 'Right. You have also just worked out why we need that receipt. Please ask for our money back.' }], do: 'nod', shot: 'close', then: 'trial' },
    missed: { who: 'b', say: 'Vila makes mixers. Vidal makes ovens. The photo of the oven bill is the second copy. Mar caught it because she knows both men.', do: 'point', shot: 'board', then: 'trial' },
    trial: { who: 'a', say: 'We have a week before we decide whether to keep it. What do you measure?', do: 'write', shot: 'over', options: [
      { text: 'Run beside Mar. Compare missed duplicates, false alarms and minutes at the desk.', tone: 'honest', add: { craft: 7, fit: 6 }, then: 'call' },
      { text: 'Time from photo to payment. The faster the better.', tone: 'safe', add: { fit: -5, craft: -2 }, then: 'call' },
      { text: 'Give me last week’s mistakes, without the answers. I want to beat the biscuit tin.', tone: 'funny', add: { nerve: 5, craft: 3 }, then: 'call' }] },
    call: { who: 'b', say: 'It is Friday. The assistant has stopped reading photos. Mar is on the phone and the shop opens in five minutes. What do you tell her?', do: 'phone', shot: 'close', seconds: 18, late: 'silence', options: [
      { text: 'It should come back soon. Try taking the photos again.', tone: 'safe', add: { fit: -6, nerve: -2 }, then: 'keys' },
      { text: 'Keep the paper bills. I will mark the unread ones and call you after the rush.', tone: 'honest', add: { fit: 6, nerve: 6 }, then: 'keys' },
      { text: 'I can fix it in four minutes.', tone: 'bluff', add: { nerve: 3, fit: -7 }, then: 'keys' },
      { text: 'Press the red switch. The old list still works. I will take the photos off your hands.', tone: 'bold', secret: 'switch', add: { nerve: 8, fit: 6 }, then: 'keys' }] },
    silence: { who: 'b', say: 'She hung up. I can hear the shutters going up from here.', do: 'phone', shot: 'close', then: 'keys' },
    keys: { who: 'a', say: 'The bakery hires an engineer. On Monday we leave. What do you do together on Friday afternoon?', do: 'lean', shot: 'two', options: [
      { text: 'Break the photo reader again. They run the recovery this time, with Mar.', tone: 'bold', add: { fit: 5, craft: 4, nerve: 5 }, sets: 'keys', then: 'ask' },
      { text: 'Record a tour of the code. Give them my number for emergencies.', tone: 'honest', add: { fit: 3 }, then: 'ask' },
      { text: 'Keep the hard parts here. They will always need us.', tone: 'bluff', add: { fit: -8, craft: -3 }, then: 'ask' }] },
    ask: { who: 'b', say: 'One last thing. You get to ask us something.', do: 'coffee', shot: 'over', options: [
      { text: 'When did a customer last decide they did not need AI after all?', tone: 'bold', add: { nerve: 6, fit: 3 }, then: 'answer' },
      { text: 'Did Mar ever get her twenty minutes back?', tone: 'honest', add: { fit: 7, craft: 3 }, then: 'bread' },
      { text: 'No questions. I think we covered everything.', tone: 'safe', add: { nerve: -5 }, then: 'end' }] },
    answer: { who: 'a', say: 'Tuesday. A supplier agreed to put the order number in the subject line. Took one call. Best thing we did all week.', do: 'laugh', shot: 'close', then: 'end' },
    bread: { who: 'b', say: 'Sixteen of them. The other four she spends on the phone to us, suggesting improvements.', do: 'laugh', shot: 'close', then: 'end' },
    hired: { who: 'a', say: 'Yes. Come and build the next one with us. You can have the desk by the window.', do: 'stand shake', shot: 'two', then: 'mug' },
    mug: { who: 'b', say: 'That is your mug. See you at eight. I will bring the bread.', do: 'shake', shot: 'close' },
    craft: { who: 'b', say: 'Not this time. Bring the pile of bills back tomorrow and show me how you would check your answer.', do: 'stand shake', shot: 'close' },
    fit: { who: 'a', say: 'Not yet. I want Mar to be able to open the shop without calling either of us. Try the handover again.', do: 'stand shake', shot: 'close' },
    nerve: { who: 'b', say: 'Not today. When the shop is about to open, tell us what to do first. We can argue about it over breakfast.', do: 'stand shake', shot: 'close' },
  },
  ends: { hired: [{ then: 'hired' }], failed: [
    { low: 'craft', then: 'craft', why: 'They needed a way to catch mistakes before money moved.' },
    { low: 'fit', then: 'fit', why: 'They wanted the bakery to be able to run the system on its own.' },
    { low: 'nerve', then: 'nerve', why: 'They wanted a clear decision when time ran out.' }] },
  dream: {
    start: 'chain', nodes: {
      chain: { who: 'b', say: 'Before we sit down, a question. Twelve bakeries pay their bills from one account. The owner wants our new invoice reader live in every shop by Monday. Do you agree?', do: 'talk', shot: 'wide', options: [
        { text: 'One shop on Monday. Compare its results with a second shop before we expand.', tone: 'bold', add: { nerve: 7, craft: 6 }, then: 'hello' },
        { text: 'All twelve can try it, if the bills stay in their usual payment queue.', tone: 'honest', add: { fit: 6, craft: 4 }, then: 'hello' },
        { text: 'Yes. One bank account means one set of rules.', tone: 'safe', add: { craft: -8 }, then: 'hello' }] },
    },
  },
};
