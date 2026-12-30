// CC BY-NC-SA 4.0. Uses the flight-to-2027 launch and burst SFX
// from 吮指原味小p (cccwinp) https://v.douyin.com/0xs1NcfouF0/.
// Shibuya adaptation. score.js owns the audio routing and transport.
export class Ambience{
 constructor(){this.ctx=null;this.muted=false;this.isPlaying=false;this.offset=0}
 connect(ctx){
  this.ctx=ctx;
  this.sfxGain=ctx.createGain();this.sfxGain.gain.value=.846;this.sfxGain.connect(this.output||ctx.destination);
  let filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1170;
  let delay=ctx.createDelay();delay.delayTime.value=.183;
  let gain=ctx.createGain();gain.gain.value=.214;
  this.sfxGain.connect(delay);delay.connect(filter);filter.connect(gain);gain.connect(this.output||ctx.destination);gain.connect(delay);
  this.noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=this.noiseBuf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  this.isPlaying=true;
 }
 launch(p,time=0){this.offset=time;this.playRocketLaunch(Math.min(.72,p.x*.007))}
 boom(p,s,kind,time=0){this.offset=time+.188;this.playFireworkBoom(s,p.x*.007,kind)}
  playRocketLaunch(pan = 0, isHero = false) {
    if (!this.ctx || !this.sfxGain || this.muted || !this.isPlaying) return;
    const now = this.ctx.currentTime + this.offset;
    if (!isHero && now - this._lastLaunchTime < 0.28) return;
    this._lastLaunchTime = now;

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const out = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxGain);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = isHero ? 2.4 : 3.2;
    bp.frequency.setValueAtTime(isHero ? 520 : 680, now);
    bp.frequency.exponentialRampToValueAtTime(isHero ? 1950 : 2200, now + (isHero ? 0.65 : 0.45));

    const g = this.ctx.createGain();
    const peak = isHero ? 0.22 : 0.11;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isHero ? 0.72 : 0.48));

    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now, Math.random() * 0.6);
    src.stop(now + (isHero ? 0.75 : 0.52));
  }

  // Cinema 3-layer spatial firework explosion: Sub-Bass Harbor Thump + Gunpowder Air-Crack + Lingering Crackle Sizzle!
  playFireworkBoom(scale = 1.0, pan = 0, type = 'chrysanthemum') {
    if (!this.ctx || !this.sfxGain || this.muted || !this.isPlaying) return;
    const now = this.ctx.currentTime + this.offset;
    const isMega = type === 'shakuCrackle' || scale >= 1.85;
    if (!isMega && now - this._lastBoomTime < 0.065) return;
    const first = this._lastBoomTime < 0;
    this._lastBoomTime = now;

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const out = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxGain);
    }

    const s = Math.min(1.6, Math.max(0.4, scale));

    // 1) Deep chest-thump harbor sub-bass shockwave (78Hz -> 26Hz)
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMega ? 86 : 74, now);
    sub.frequency.exponentialRampToValueAtTime(25, now + (isMega ? 0.55 : 0.36));
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(Math.min(0.55, (isMega ? 0.48 : 0.28) * s), now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + (isMega ? 0.62 : 0.40));
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + (isMega ? 0.65 : 0.44));

    // 2) Crisp mid-air gunpowder pop + harbor echo decay
    const pop = this.ctx.createBufferSource();
    pop.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(first ? 1690 : isMega ? 1100 : 760, now);
    lp.frequency.exponentialRampToValueAtTime(120, now + (isMega ? 0.85 : 0.48));
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(Math.min(0.58, (isMega ? 0.50 : 0.34) * s), now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + (isMega ? 0.95 : 0.54));
    pop.connect(lp);
    lp.connect(pg);
    pg.connect(out);
    pop.start(now, Math.random() * 0.5);
    pop.stop(now + (isMega ? 1.0 : 0.58));

    // 3) Sparkling high-frequency Hanabi crackle / golden rain sizzle!
    const crackleDur = type === 'shakuCrackle' ? 2.4 : type === 'kamuroWillow' || type === 'strobeWillow' ? 1.35 : 0.92;
    const crackle = this.ctx.createBufferSource();
    crackle.buffer = this.noiseBuf;
    crackle.loop = true;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 1.2;
    hp.frequency.setValueAtTime(type === 'shakuCrackle' ? 6200 : 5200, now + 0.04);
    const cg = this.ctx.createGain();
    const peakC = (type === 'shakuCrackle' ? 0.34 : 0.16) * Math.min(1.4, s);
    cg.gain.setValueAtTime(0.0001, now + 0.03);
    cg.gain.linearRampToValueAtTime(peakC, now + (type === 'shakuCrackle' ? 0.25 : 0.12));
    cg.gain.exponentialRampToValueAtTime(0.0001, now + crackleDur);
    crackle.connect(hp);
    hp.connect(cg);
    cg.connect(out);
    crackle.start(now + 0.03, Math.random() * 0.6);
    crackle.stop(now + crackleDur + 0.05);
  }

}