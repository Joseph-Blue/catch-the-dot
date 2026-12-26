import {lyrics} from '../time';
import vocab from '../data/token-map.json';
import {distribution,ruleFor} from './sampling';

type Word=keyof typeof vocab.candidates;
type Part={id:number,text:string,bytes?:number[]};
export type TokenStep={
  id:number,text:string,first:number,at:number,ids:number[],
  options:[string,number][],keep:number,rule:ReturnType<typeof ruleFor>
};
export type Chosen={
  line:number,text:string,start:number,end:number,first:number,steps:TokenStep[]
};

// Each entry after the phrase scores exactly one next ID at the given prefix.
// The three probabilities are x, y and 100-x-y. The winning ID comes from
// the full sung line. We might pick the tail of a distribution on purpose.
type Weights=[x:number,other:Word,y:number,last:Word];
type Row=[phrase:Word,...steps:Weights[]];
const score:Record<number,Row[]>={
  61:[
    ['最近',[54,'如果',29,'其实']],
    ['的',[76,'你',19,'一直']],
    ['你',[69,'我',26,'我们']]
  ],
  62:[
    ['好像',[38,'一直',44,'看来'],[73,'久',17,'想']],
    ['有',[61,'在',23,'又']],
    ['一点',[91,'点',7,'了']],
    ['忙',[71,'累',16,'难']]
  ],
  63:[
    ['也许',[52,'可能',34,'其实'],[68,'好',21,'要']],
    ['是',[67,'你',19,'只是']],
    ['我',[42,'你',48,'我们']]
  ],
  64:[
    ['说得',[40,'想',45,'问'],[62,'了',24,'过']],
    ['太多',[71,'不',20,'很'],[58,'快',31,'少']],
    ['了吧',[58,'了吗',31,'吧'],[71,'呢',18,'啊']]
  ],
  65:[
    ['没关系',[16,'谢谢',56,'抱'],[65,'事',23,'问题']],
    ['没关系',[53,'真的',28,'放心'],[87,'问题',9,'事']]
  ],
  66:[
    ['不用',[64,'不要',21,'如果']],
    ['特意',[39,'再',42,'急'],[49,'地',38,'为']],
    ['回复',[67,'回来',23,'解释']],
    ['消息',[37,'我',44,'了']]
  ],
  67:[
    ['你',[61,'我',23,'如果']],
    ['有了',[62,'也',24,'还有'],[52,'一个',33,'更']],
    ['更好的',[53,'新的',26,'别'],[63,'好',23,'重要']],
    ['选择',[42,'答案',47,'方向']]
  ],
  68:[
    ['我也',[74,'其实',17,'你'],[64,'会',26,'还']],
    ['替你',[53,'会',29,'想'],[81,'我',12,'他']],
    ['高兴',[72,'开心',22,'难'],[83,'声',12,'歌']]
  ],
  69:[
    ['如果',[62,'其实',23,'也']],
    ['哪一天',[36,'有',52,'以后'],[51,'天',33,'次']]
  ],
  70:[
    ['你',[75,'我',18,'我们']],
    ['又',[53,'想',28,'还']],
    ['想起',[65,'回来',25,'记'],[59,'说',27,'我']],
    ['了',[67,'我',26,'这']],
    ['我',[73,'我们',16,'这里']]
  ],
  71:[
    ['不用',[64,'没',23,'你']],
    ['解释',[39,'说',42,'回答']]
  ],
  72:[
    ['也',[53,'更',33,'就']],
    ['不用',[73,'不',16,'别']],
    ['说',[65,'再',20,'回复']],
    ['对不起',[68,'谢谢',21,'再'],[77,'我',15,'你']]
  ],
  73:[
    ['我',[72,'你',17,'其实']],
    ['就在',[38,'一直',46,'还']],
    ['这',[74,'这里',18,'等']]
  ],
  74:[
    ['哪里',[57,'我',26,'一直']],
    ['也',[67,'都',23,'有']],
    ['不去',[76,'没',18,'不会'],[57,'走',32,'回']]
  ],
  75:[
    ['不躲',[72,'只',18,'我'],[43,'说',41,'逃'],[94,'躺',4,'躬']],
    ['不藏',[73,'也',18,'没'],[68,'逃',20,'避']],
    ['不绕',[77,'又',12,'还'],[39,'逃',46,'回']],
    ['不逃',[84,'别',12,'没'],[75,'藏',16,'回']]
  ],
  76:[
    ['我',[72,'你',21,'其实']],
    ['一直',[50,'没',32,'还']],
    ['在',[78,'没',16,'都']],
    ['等',[40,'想',53,'陪']],
    ['你',[91,'一个',6,'你的']]
  ],
  77:[
    ['如果',[64,'其实',21,'我']],
    ['你',[79,'我',13,'有']],
    ['愿意',[37,'还',45,'想'],[48,'望',40,'我']]
  ],
  78:[
    ['我',[16,'再',54,'抱']],
    ['下一步',[42,'可以',44,'会'],[80,'次',14,'句']],
    ['可以',[57,'会',32,'想']]
  ]
};

// The decoder can have a pending UTF-8 prefix. In that case a candidate
// glyph describes the result of appending only its final byte token.
function continuation(word:Word,pending:number[]):Part{
  const parts:Part[]=vocab.candidates[word];
  if(parts.length!==pending.length+1||pending.some((id,i)=>parts[i].id!==id))
    throw Error('Not one next token: '+word);
  return parts[pending.length];
}
function label(p:Part){
  return p.text||p.bytes!.map(b=>b.toString(16).padStart(2,'0')).join(' ').toUpperCase();
}
export const spoken:Record<number,Chosen[]>={};
for(const [key,pieces] of Object.entries(vocab.lines)){
  const line=+key,{words,e}=lyrics[line];
  const voiced:Part[]=pieces.filter(p=>!/^[，…]+$/.test(p.text));
  let first=0,index=0;
  spoken[line]=score[line].map(([text,...weights])=>{
    const next=first+text.length,parts=voiced.slice(index,index+weights.length);
    if(parts.length!==weights.length||parts.map(p=>p.text).join('')!==text||
       words.slice(first,next).map(w=>w[1]).join('')!==text)
      throw Error('Broken word boundary at '+line+' / '+text);
    let letter=first;
    const pending:number[]=[];
    const steps=parts.map((p,k)=>{
      const [x,b,y,c]=weights[k];
      const pool:[Part,number][]=[[p,x],[continuation(b,pending),y],[continuation(c,pending),100-x-y]];
      pool.sort((a,b)=>b[1]-a[1]);
      const ids=pool.map(([item])=>item.id);
      if(new Set(ids).size!==3)throw Error('Repeated next ID at '+line+' / '+text);
      const options:[string,number][]=pool.map(([item,weight])=>[label(item),weight]);
      const rule=ruleFor(line,first,options,text,k);
      const final=distribution(options,rule);
      const keep=final.filter(r=>r.percent!==null).length;
      if(final[ids.indexOf(p.id)].percent===null)throw Error('Filtered selected ID '+p.id);
      // The first byte token in 躲 commits between notes. No letter appears
      // until the second one completes the character at its sung onset.
      const at=p.text?words[letter][0]:(words[letter-1][0]+words[letter][0])*.5;
      const step={id:p.id,text:p.text,first:letter,at,ids,options,rule,keep};
      if(p.text)pending.length=0;
      else pending.push(p.id);
      letter+=p.text.length;
      return step;
    });
    const choice={line,text,first,start:words[first][0],end:words[next]?.[0]??e,steps};
    first=next;index+=parts.length;
    return choice;
  });
  if(index!==voiced.length||first!==words.length)throw Error('Incomplete score '+line);
}
