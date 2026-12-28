const now = () => performance.now() / 1000;
const interval = () => 2 + Math.floor(Math.random() * 3);

export function stations({ stations, ads }) {
  const valid = track => Number.isFinite(track.seconds) && track.seconds > 0;
  if (!stations.length || stations.some(s => !s.tracks.length || !s.tracks.every(valid)) || !ads.every(valid)) throw new Error('Invalid radio schedule');
  let bag = [], last;
  function spot() {
    if (!bag.length) bag = ads.slice();
    let i = Math.floor(Math.random() * bag.length);
    if (bag[i] === last && bag.length > 1) i = (i + 1) % bag.length;
    [last] = bag.splice(i, 1);
    return last;
  }
  return stations.map(s => new Station(s, ads.length ? spot : null));
}

class Station {
  constructor(station, spot) {
    Object.assign(this, station);
    this.talk = this.tracks[0].file.startsWith('talk/');
    this.spot = spot;
    this.untilBreak = interval();
    this.select(Math.floor(Math.random() * this.tracks.length));
    this.start -= Math.random() * this.track.seconds * .65;
  }

  get track() { return this.ad || this.tracks[this.index]; }

  select(index, start = now()) {
    this.index = (index + this.tracks.length) % this.tracks.length;
    this.ad = null;
    this.start = start;
  }

  advance(start = now()) {
    if (!this.ad && this.spot && --this.untilBreak === 0) {
      this.ad = this.spot();
      this.untilBreak = interval();
      this.start = start;
    } else this.select(this.index + 1, start);
  }

  tune() {
    const time = now();
    if (time - this.start > 3600) this.select(this.index + 1, time - Math.random() * this.track.seconds);
    while (time >= this.start + this.track.seconds) this.advance(this.start + this.track.seconds);
    return time - this.start;
  }
}
