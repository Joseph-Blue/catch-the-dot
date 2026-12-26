import {Vector4} from 'three';
import {beatAt,beatTime,lyrics,smooth} from '../../time';

// The consonants mark the downstrokes. Vowels bloom a few frames later.
// Each pair gives jaw opening and lip width in the order of the sung text.
const vowels=[
  [.90,.81],[.57,.73],[.86,1.13],[.68,.96],                 // 我就在这
  [.98,1.11],[.50,1.16],[.70,1.05],[.53,.70],[.68,.74],   // 哪里也不去
  [.63,.72],[.94,.89],[.65,.72],[1.,1.09],                // 不躲不藏
  [.68,.72],[.96,1.05],[.72,.72],[1.,1.01],               // 不绕不逃
];
const words=lyrics.slice(73,76).flatMap(line=>line.words.map(([at,glyph],i)=>({
  at,end:line.words[i+1]?.[0]??line.e,
  // Link the vowels except at a breath or the closed lips of 不.
  lead:i>0&&glyph!=='不'?.034:.013,
  tail:line.words[i+1]&&line.words[i+1][1]!=='不'?.031:.008,
})));
const accents=[0,2,4,7,9,11,13,15];
const first=Math.round(beatAt(words[0].at));
const beats=accents.map((i,k)=>beatAt(words[i].at)*.62+(first+k)*.38);
const start=235.4,stop=238.92;

// One score for the whole flight, including the contact shadows. Both passes
// are seekable, with no accumulation between frames or dependence on draw order.
export function choir(){
  const motion=new Vector4(),voice=new Vector4();
  const uniforms={choirMotion:{value:motion},choirVoice:{value:voice}};
  let last=NaN;
  function sing(beat:number){
    if(beat===last)return;
    last=beat;
    const t=beatTime(beat);
    if(t<=start||t>=stop){
      motion.setScalar(0);voice.setScalar(0);return;
    }
    const gate=smooth(start,words[0].at,t)*(1-smooth(238.75,stop,t));
    const finish=smooth(words[16].at,lyrics[75].e,t);
    const k=Math.max(0,beats.findLastIndex(b=>beat>=b));
    const phase=k+(beat-beats[k])/((beats[k+1]??first+beats.length)-beats[k]);
    // Change sides on successive beats. The back rows trail the front by
    // a fraction of a frame. Fold back to centre on the last held vowel.
    const theta=Math.PI*(phase-.18);
    const rock=gate*(1-finish)*(.88+.12*smooth(236.9,237.17,t));
    let spring=0,jaw=0,width=0;
    for(const [i,{at,end,lead,tail}] of words.entries()){
      const span=end-at;
      const loud=accents.includes(i);
      const drive=loud?(i>=9?1.12:1):i===16?.93:.53;
      const crest=at+Math.min(.082,span*.46);
      const push=smooth(at-.062,at,t)-smooth(at,crest,t);
      const rise=smooth(at,crest,t)-smooth(crest,end,t);
      spring+=drive*(.18*rise-.122*push);
      const open=smooth(at-lead,crest-.009,t)-smooth(end-Math.min(.078,span*.47),end+tail,t);
      jaw+=vowels[i][0]*open;
      width+=vowels[i][1]*open;
    }
    motion.set(gate,-rock*Math.cos(theta),rock*Math.sin(theta),spring);
    voice.set(jaw,width,smooth(words[9].at-.091,words[9].at,t),smooth(words[16].at-.078,words[16].at,t));
  }
  return {uniforms,sing};
}

export const choirPose=/* glsl */`
uniform vec4 choirMotion;
float rock(float z){
  return choirMotion.y-.12*z*choirMotion.z;
}
float seatX(vec3 berth){
  return berth.x+.378*berth.z*rock(berth.y);
}
`;
