import {hardware, paperFacts, publications} from '../src/sets/transfer/paperFacts';

const styles=`
#references{container-type:inline-size;color:#e5e1e4;font-size:13px;line-height:1.55;font-variant-numeric:tabular-nums}
#references .sheets{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:20px 28px}
#references section{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;border-top:1px solid #ffffff1f;padding-top:14px}
#references h3,#references h4,#references p,#references dl,#references dd{margin:0}
#references h3{display:flex;align-items:baseline;gap:10px;font-size:16px;color:#fff4de;letter-spacing:.04em}
#references h3 span{font:12px ui-monospace,monospace;color:#ff8b72}
#references p{color:#bfbac6;font-size:12px}
#references .subtitle{margin:3px 0 10px;font-size:13px;color:#ded9df}
#references .figures{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 8px;margin-bottom:10px}
#references .figures dd{color:#ffe1b3;font-weight:600;text-align:right}
#references .fund{display:block}
#references .fund dd{text-align:left;font-size:25px}
#references .citation{margin-top:auto;padding-top:12px;font-size:12px}
#references nav{display:flex;flex-wrap:wrap;gap:0 16px}
#references a{display:inline-block;font-size:12px;color:#ff9d85;padding:4px 0;white-space:normal}
#references a::after{content:' ↗';font-family:sans-serif}
#references a:hover{color:#ffdbc9;text-decoration:underline;text-underline-offset:3px}
#references .hardware{margin-top:24px;scroll-margin-top:64px}
#references .hardware .subtitle{margin-bottom:2px}
#references article{margin-top:18px}
#references h4{font-size:13px;color:#f7f4ee;font-weight:500}
#references h4 strong{color:var(--trace);margin-right:10px}
#references svg{display:block;width:100%;height:60px;margin:4px 0;fill:none;color:var(--trace)}
#references .prices{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:6px;font-size:12px;text-align:center}
#references .prices dt{color:#bdb7c7}
#references .prices dd{font-weight:600}
#references article a{margin-top:4px}
@container (max-width:380px){
 #references .prices{font:clamp(9px,3.35cqw,12px)/1.5 Arial,sans-serif;letter-spacing:-.02em}
}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag:K, value='', className=''){
  const node=document.createElement(tag);
  if(value) node.textContent=value;
  if(className) node.className=className;
  return node;
}

function source(name:string, url:string){
  const a=el('a',name);
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}

// All four charts use the same scale relative to the first month's price.
// The lists carry the actual monthly prices, including fractional yuan.
const ratios=hardware.lines.flatMap(({prices})=>prices.map(price=>price/prices[0]));
const low=Math.min(...ratios), span=Math.max(...ratios)-low;
const chartY=(ratio:number)=>span?52-(ratio-low)*44/span:30;

function sparkline(prices:number[]){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  const width=prices.length*60;
  svg.setAttribute('viewBox',`0 0 ${width} 60`);
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const points=prices.map((v,i)=>[30+i*60,chartY(v/prices[0])]);
  const baseline=document.createElementNS(ns,'path');
  baseline.setAttribute('d',`M 30 ${chartY(1)} H ${width-30}`);
  baseline.setAttribute('stroke','#ffffff38');
  svg.append(baseline);
  const trace=document.createElementNS(ns,'polyline');
  trace.setAttribute('points',points.map(p=>p.join(',')).join(' '));
  trace.setAttribute('stroke','currentColor');
  trace.setAttribute('stroke-width','2');
  trace.setAttribute('stroke-linejoin','round');
  trace.setAttribute('vector-effect','non-scaling-stroke');
  svg.append(trace);
  for(const [x,y] of points){
    const guide=document.createElementNS(ns,'path');
    guide.setAttribute('d',`M ${x} 4 V 56`);
    guide.setAttribute('stroke','#ffffff23');
    guide.setAttribute('stroke-dasharray','2 3');
    const marker=document.createElementNS(ns,'path');
    marker.setAttribute('d',`M ${x} ${y} h .01`);
    marker.setAttribute('stroke-linecap','round');
    marker.setAttribute('stroke-width','6');
    marker.setAttribute('stroke','currentColor');
    marker.setAttribute('vector-effect','non-scaling-stroke');
    svg.append(guide,marker);
  }
  return svg;
}

export function buildSources(parent:HTMLElement):void {
  const links=[
    [source('融资公告',publications.funding)],
    [source('文本总榜',publications.arena),source('评分明细',publications.arenaScores)],
    [source('发布评测',publications.tests)],
    [source('一季报',publications.q1),source('二季报',publications.q2),source('三季报',publications.q3)],
    [],[source('智能指数榜',publications.intelligence)],
  ];
  const grid=el('div','','sheets');
  parent.replaceChildren(el('style',styles),grid);
  paperFacts.forEach((sheet,i)=>{
    const section=el('section'), title=el('h3');
    title.append(el('span',String(i+1).padStart(2,'0')),sheet.title);
    section.append(title,el('p',sheet.subtitle,'subtitle'));
    if(sheet.rows.length){
      grid.append(section);
      const list=el('dl','',i===0?'figures fund':'figures');
      for(const [name,value] of sheet.rows){
        const row=name.replace(/^(\d{2})财年Q(\d)$/, '20$1 财年 Q$2');
        const number=i===3?value.toFixed(2):String(value);
        list.append(el('dt',row),el('dd',number+(sheet.unit==='%'?'':' ')+sheet.unit));
      }
      const citations=el('div','','citation');
      const nav=el('nav');
      nav.setAttribute('aria-label',sheet.title+'原文');
      nav.append(...links[i]);
      citations.append(el('p',sheet.source),nav);
      section.append(list,el('p',i===5?'两款 Claude 均采用 Max 档及默认回退设置。':sheet.note),citations);
      return;
    }
    const summary=el('dl','','figures');
    const first=Number(hardware.dates[0]),last=Number(hardware.dates.at(-1));
    for(const {name,prices} of hardware.lines){
      summary.append(el('dt',name),el('dd',prices[0]+' → '+prices.at(-1)+' '+sheet.unit));
    }
    section.append(summary,el('p',first+' 月至 '+last+' 月 · 各类各取一款样本'),el('p',sheet.source,'citation'));
    grid.append(section);
    const detail=el('section','','hardware');
    parent.append(detail);
    detail.append(el('h3','月度价格明细'),el('p',sheet.note+' · 人民币（'+sheet.unit+'）','subtitle'),
      el('p','每类跟踪同一款商品。折线表示相对 '+Number(hardware.dates[0])+' 月的涨跌幅，数字为当月最低券后价。'));
    const colors=['#ff937a','#80e0d1','#ffd483','#b9b0ff'];
    hardware.lines.forEach(({name,spec,prices},index)=>{
      const product=el('article');
      product.style.setProperty('--trace',colors[index]);
      const heading=el('h4');
      heading.append(el('strong',name),spec);
      const months=el('dl','','prices');
      prices.forEach((price,j)=>{
        const month=el('div');
        month.append(el('dt',Number(hardware.dates[j])+'月'),el('dd',String(price)));
        months.append(month);
      });
      product.append(heading,sparkline(prices),months);
      detail.append(product);
    });
  });
}
