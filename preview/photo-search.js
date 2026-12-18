const picker=document.querySelector('#photo'), reset=document.querySelector('#resetPhoto');
const statusLine=document.querySelector('#photoStatus');
let activeScan=0, engine;
function loadEngine(){
  if(!engine) engine=(async()=>{
    if(!window.tf) await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='./vision/tf.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    await tf.ready();
    const [base,response,extra]=await Promise.all([tf.loadLayersModel('./vision/model.json'),fetch('./vision/index.json'),fetch('./vision/views.json')]);
    if(!response.ok||!extra.ok) throw Error('Could not load reference photos.');
    const gallery=await extra.json();
    const raw={...await response.json(),...gallery.vectors};
    const references=new Map(Object.entries(raw).map(([url,b64])=>[url,Uint8Array.from(atob(b64),v=>v.charCodeAt(0))]));
    return {encoder:buildEncoder(tf,base),references,products:gallery.products};
  })().catch(()=>{engine=null;throw Error('The visual model could not load. Reload and try again.');});
  return engine;
}
function cropPart(image){
  const canvas=document.createElement('canvas'), scale=Math.min(1,700/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale)); canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const {width:w,height:h}=canvas, data=ctx.getImageData(0,0,w,h).data;
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    if(.299*data[i]+.587*data[i+1]+.114*data[i+2]<225){
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  }
  if(right<=left || bottom<=top)throw Error('The part is hard to see. Try a closer photo on white paper.');
  const sw=right-left+1,sh=bottom-top+1,ratio=200/Math.max(sw,sh);
  const out=document.createElement('canvas');out.width=out.height=224;
  const target=out.getContext('2d');target.fillStyle='white';target.fillRect(0,0,224,224);
  target.drawImage(canvas,left,top,sw,sh,(224-sw*ratio)/2,(224-sh*ratio)/2,sw*ratio,sh*ratio);
  return out;
}
async function scanView(file,encoder,scan){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;
    await img.decode().catch(()=>{throw Error('Choose a readable JPEG, PNG or WebP photo.');});
    const crop=cropPart(img), rotated=document.createElement('canvas');rotated.width=rotated.height=224;
    const ctx=rotated.getContext('2d');ctx.translate(112,112);
    const vectors=[];
    for(let i=0;i<4;i++){
      if(scan!==activeScan)return [];
      ctx.drawImage(crop,-112,-112);ctx.rotate(Math.PI/2);
      vectors.push(tf.tidy(()=>encodePart(tf,encoder,tf.browser.fromPixels(rotated))));
      await tf.nextFrame();
    }
    return vectors;
  }finally{URL.revokeObjectURL(url);}
}
function similarity(query,ref){
  let dot=0,norm=0;
  for(let i=0;i<ref.length;i++){dot+=query[i]*ref[i];norm+=ref[i]*ref[i];}
  return dot/Math.sqrt(norm||1);
}
picker.onchange=async()=>{
  const files=Array.from(picker.files);if(!files.length)return;
  const scan=++activeScan;reset.hidden=false;
  statusLine.textContent='Loading visual model…';
  try{
    if(files.length>2)throw Error('Choose up to two photos of the same part.');
    const [{encoder,references,products}]=await Promise.all([loadEngine(),catalogueReady]);
    if(scan!==activeScan)return;
    if(!parts.length)throw Error('Reload the catalogue and try again.');
    const views=[];
    for(const file of files){
      statusLine.textContent='Scanning photo '+(views.length+1)+' of '+files.length+'…';
      views.push(await scanView(file,encoder,scan));
      if(scan!==activeScan)return;
    }
    const scores=new Map();
    for(const part of parts){
      const urls = new Set([
        part.photo,
        ...(part.referencePhotos || []),
        ...offersFor(part).flatMap(offer => products[offer.url] || []),
      ]);
      const images = [...urls].map(url => references.get(url)).filter(Boolean);
      if(!images.length)continue;
      // Each customer view can match a different reference view of the same part.
      const score=views.reduce((sum,angles)=>sum+Math.max(...images.flatMap(ref=>angles.map(v=>similarity(v,ref)))),0);
      scores.set(part,score);
    }
    rankedParts=parts.filter(p=>scores.has(p)).sort((a,b)=>scores.get(b)-scores.get(a));
    limit=5;statusLine.textContent='Closest photo matches, ordered by store coverage. Compare the stem, base and dimensions to confirm fit.';render();
  }catch(e){if(scan===activeScan){rankedParts=null;statusLine.textContent=e.message;render();}}
};
reset.onclick=()=>{activeScan++;picker.value='';rankedParts=null;reset.hidden=true;statusLine.textContent='';limit=30;render();};
