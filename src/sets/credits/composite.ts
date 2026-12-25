import * as T from 'three';

// Keep the theatre's lens free to focus on the instruments. This second
// exposure gives the moving letterforms a fine edge and a soft cast shadow.
export function overprint(){
 const image=new T.WebGLRenderTarget(1,1,{
  samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 });
 const opacity={value:1},colour=new T.Color();
 const pass=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,transparent:true,
   uniforms:{letters:{value:image.texture},opacity},
   vertexShader:`varying vec2 st;
     void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 st;
     uniform sampler2D letters;
     uniform float opacity;
     void main(){
       vec2 px=vec2(1./1920.,1./1080.);
       vec4 ink=texture2D(letters,st);
       float scale=log2(float(textureSize(letters,0).x)/1920.);
       float halo=textureLod(letters,st+px*vec2(-2.,11.),scale+4.8).a;
       float edge=textureLod(letters,st,scale+2.75).a;
       float shade=textureLod(letters,st+px*vec2(-1.,6.),scale+3.55).a;
       float a=max(.95*smoothstep(.025,.33,edge),max(smoothstep(.0,.33,shade)*.94,smoothstep(.0,.38,halo)*.7));
       vec3 shadow=vec3(.007,.005,.024);
       vec3 rgb=ink.rgb+(1.-ink.a)*a*shadow;
       float total=ink.a+(1.-ink.a)*a;
       gl_FragColor=vec4(rgb/max(.001,total),total*opacity);
       #include <colorspace_fragment>
     }`
 }));
 pass.add(quad);
 return {
  draw(renderer:T.WebGLRenderer,stage:T.Scene,camera:T.PerspectiveCamera,w:number,h:number,alpha:number){
   if(alpha<=0)return;
   image.setSize(w,h);
   const previous=renderer.getRenderTarget(),auto=renderer.autoClear,a=renderer.getClearAlpha();
   renderer.getClearColor(colour);
   try{
    renderer.setRenderTarget(image);
    renderer.setClearColor(0,0);
    renderer.render(stage,camera);
    renderer.setRenderTarget(previous);
    opacity.value=alpha;
    renderer.autoClear=false;
    renderer.render(pass,view);
   }finally{
    renderer.autoClear=auto;
    renderer.setClearColor(colour,a);
    renderer.setRenderTarget(previous);
   }
  },
  dispose(){quad.geometry.dispose();quad.material.dispose();image.dispose()}
 };
}
