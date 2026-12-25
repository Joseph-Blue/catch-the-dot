import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Audio,Composition,continueRender,delayRender,cancelRender,staticFile,useCurrentFrame,useVideoConfig,Sequence} from 'remotion';
import {FPS,FRAMES} from './time';
import {createFilm} from './engine';
import {chapters} from './chapters';
type Film=Awaited<ReturnType<typeof createFilm>>;
function Picture({captions}:{captions:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const film=useRef<Film|null>(null);
 const [handle]=useState(()=>delayRender('Preparing the press'));
 const frame=useCurrentFrame(), {fps,width,height}=useVideoConfig();
 const current=useRef(frame);current.current=frame;
 useLayoutEffect(()=>{
  let aborted=false;
  const base=staticFile('fonts/Block.woff2').split('fonts/Block.woff2')[0];
  createFilm(canvas.current!,base).then(next=>{
   if(aborted){next.dispose();return}
   film.current=next;
   next.draw(current.current/fps,captions);
   next.draw(current.current/fps,captions);
   continueRender(handle);
  }).catch(cancelRender);
  return ()=>{aborted=true;film.current?.dispose();film.current=null};
 },[fps,handle,width,height,captions]);
 useLayoutEffect(()=>{film.current?.draw(frame/fps,captions)},[frame,fps,captions]);
 return <canvas ref={canvas} width={width} height={height} style={{width:'100%',height:'100%',display:'block'}}/>;
}
export function MusicVideo({captions=true}:{captions?:boolean}){
 return <AbsoluteFill style={{backgroundColor:'#131219'}}>
  <Picture key={Number(captions)} captions={captions}/>
  <Audio src={staticFile('audio/master.m4a')} />
  {chapters.map(([s,name],i)=><Sequence key={s} layout="none" name={name}
   from={Math.round(s*FPS)} durationInFrames={(chapters[i+1]?Math.round(chapters[i+1][0]*FPS):FRAMES)-Math.round(s*FPS)}><React.Fragment/></Sequence>)}
 </AbsoluteFill>;
}
export function Root(){
 return <>
 {([['MV',1920,true],['MV-4K',3840,true],['Draft',960,true],
    ['Clean',1920,false],['Clean-4K',3840,false]] as const).map(([id,w,captions])=>
  <Composition id={id} key={id} width={w} height={w*9/16} component={MusicVideo}
    defaultProps={{captions}} durationInFrames={FRAMES} fps={FPS}/>)}
 </>;
}
