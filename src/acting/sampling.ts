// The film fixes the offered continuations, their initial weights and the
// moments at which a sampler fires. Work on a copy, in stable physical slots.
export type Options=readonly (readonly [word:string,weight:number])[];
export const gates={xtc:.43,apology:.31,farewell:.57} as const;
type Cause='超出 Top-p'|'超出 Top-k'|'低于 Min-p'|'偏离 Typical-p'|'低于 ε 阈值'
 | '重复序列'|'XTC 淘汰'|'已经说过太多次'|'不想再说谎'|'舍不得';
export type Candidate=
 | {word:string,percent:number,reason:null}
 | {word:string,percent:null,reason:Cause};

type Rule=
 | {kind:'top-p'|'top-k'|'min-p'|'typical'|'epsilon'|'xtc',value:number}
 | {kind:'bias',word:string,bias:number,minP:number}
 | {kind:'temperature',value:number}
 | {kind:'repeat',blocked:string[]}
 | {kind:'honest'|'farewell'};
const base:Rule={kind:'top-p',value:.9};

// Most choices need only a short nucleus. Longer rests carry the two
// animated logit changes and the reversals. The last two masks are prose.
export function ruleFor(line:number,first:number,options:Options,text:string,step:number):Rule{
  if(step>0){
    if(line===75&&text==='不逃')return {kind:'repeat',blocked:['藏','绕']};
    if(text==='愿意'||text==='不躲'&&step===1)return {kind:'top-k',value:2};
    return base;
  }
  if(line===65&&first===0)return {kind:'xtc',value:.10};
  if(line===78&&first===0)return {kind:'farewell'};
  if(line===76&&text==='一直')return {kind:'honest'};
  if(line===62&&text==='忙')return {kind:'bias',word:'累',bias:-1.28,minP:.15};
  if(line===64&&text==='说得')return {kind:'temperature',value:.68};
  if(line===76&&text==='你')return {kind:'temperature',value:.73};
  if(['好像','选择','想起','解释','不躲','愿意'].includes(text))return {kind:'top-k',value:2};
  if(['也许','了吧','高兴','我也','哪一天','对不起','这'].includes(text))return {kind:'min-p',value:.26};
  if(['太多','回复','就在'].includes(text))return {kind:'typical',value:.81};
  if(['的','有了','不用','又','不去'].includes(text)&&options.some(([,w])=>w<17))return {kind:'epsilon',value:.17};
  return base;
}

const rise=(phase:number)=>{const k=Math.max(0,Math.min(1,(phase-.08)/.5));return k*k*(3-2*k)};

export function distribution(options:Options,rule:Rule=base,phase=1):Candidate[]{
  if(!options.length)return [];
  const slots=options.map(([word,weight],i)=>{
    if(!(weight>0&&Number.isFinite(weight)))throw Error('Invalid candidate weight');
    // A change of temperature and a negative logit bias both change ratios.
    // Neither of them removes a candidate by itself.
    if(rule.kind==='bias'&&word===rule.word)weight*=Math.exp(rule.bias*rise(phase));
    if(rule.kind==='temperature')weight=weight**(1/(1+(rule.value-1)*rise(phase)));
    return {word,weight,i,reason:null as Cause|null};
  });
  const ranked=slots.slice().sort((a,b)=>b.weight-a.weight);
  const mass=slots.reduce((s,r)=>s+r.weight,0);
  const clip=(order:typeof slots,p:number,cause:Cause)=>{
    let sum=0;
    for(const r of order){
      if(sum+1e-10*mass>=p*mass)r.reason=cause;
      sum+=r.weight;
    }
  };
  switch(rule.kind){
    case 'top-k':
      ranked.slice(rule.value).forEach(r=>r.reason='超出 Top-k');break;
    case 'top-p':clip(ranked,rule.value,'超出 Top-p');break;
    case 'min-p':case 'bias':{
      const limit=ranked[0].weight*(rule.kind==='bias'?rule.minP:rule.value);
      for(const r of ranked)if(r.weight<limit)r.reason='低于 Min-p';
      break;
    }
    case 'epsilon':
      for(const r of ranked.slice(1))if(r.weight<mass*rule.value)r.reason='低于 ε 阈值';
      break;
    case 'typical':{
      const entropy=slots.reduce((s,{weight:w})=>s-(w/mass)*Math.log(w/mass),0);
      const distance=(w:number)=>Math.abs(-Math.log(w/mass)-entropy);
      clip(ranked.slice().sort((a,b)=>distance(a.weight)-distance(b.weight)),rule.value,'偏离 Typical-p');
      break;
    }
    case 'xtc':{
      // XTC has fired. Keep the last item at or above threshold AND all
      // items below it. This is different from taking the global minimum.
      if(phase>=gates.xtc){
        const through=ranked.findLastIndex(r=>r.weight>=rule.value*mass);
        for(let i=0;i<through;i++)ranked[i].reason='XTC 淘汰';
      }
      break;
    }
    case 'repeat':
      for(const r of slots)if(rule.blocked.includes(r.word))r.reason='重复序列';
      break;
    case 'honest':
      for(const r of slots)if(r.word==='没')r.reason='不想再说谎';
      break;
    case 'farewell':
      for(const r of slots){
        if(r.word==='抱'&&phase>=gates.apology)r.reason='已经说过太多次';
        if(r.word==='再'&&phase>=gates.farewell)r.reason='舍不得';
      }
      break;
    case 'temperature':break;
  }
  const active=slots.filter(r=>r.reason===null);
  if(!active.length)throw Error('No continuation left');
  // Hamilton apportionment keeps the integers on each visible frame at 100.
  const kept=active.reduce((s,r)=>s+r.weight,0);
  const percentages=slots.map(()=>0);
  const fractions=active.map(r=>{
    const share=100*r.weight/kept;
    percentages[r.i]=Math.floor(share);
    return {i:r.i,part:share-percentages[r.i]};
  }).sort((a,b)=>b.part-a.part);
  const extra=100-percentages.reduce((a,b)=>a+b,0);
  for(let i=0;i<extra;i++)percentages[fractions[i].i]++;
  return slots.map(({word,i,reason})=>reason===null?
    {word,percent:percentages[i],reason:null}:{word,percent:null,reason});
}
