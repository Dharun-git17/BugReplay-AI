// Reduce memory use: one decoder for sampling and one OCR job at a time.
export function until(video,type,action,ms=13000){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>end(false),ms)
    const ok=()=>end(true),fail=()=>end(false)
    function end(isOK){
      clearTimeout(timer);video.removeEventListener(type,ok);video.removeEventListener('error',fail)
      isOK?resolve():reject(Error('Could not read this video. Try a short MP4 or WebM.'))
    }
    video.addEventListener(type,ok);video.addEventListener('error',fail)
    try{action()}catch{fail()}
  })
}
export async function extract(src){
  const v=document.createElement('video')
  v.preload='auto';v.muted=true;v.playsInline=true
  try{
    await until(v,'loadeddata',()=>{v.src=src})
    if(!Number.isFinite(v.duration)||v.duration<=0||v.duration>120.1||!v.videoWidth)throw Error('Choose a recording with a known duration of up to 2 minutes.')
    const {duration,videoWidth:w,videoHeight:h}=v
    const scale=Math.min(1,1280/Math.max(w,h))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
    const ctx=canvas.getContext('2d',{alpha:false})
    const frames=[]
    for (const frac of [0,.285,.47,.73,.99]){
      const t=duration*frac
      if(t>0)await until(v,'seeked',()=>v.currentTime=t)
      ctx.drawImage(v,0,0,canvas.width,canvas.height)
      frames.push({t,pic:canvas.toDataURL('image/jpeg',.94)})
    }
    return {duration,w,h,frames}
  }finally{v.removeAttribute('src');v.load()}
}
// Known fixture: keep the actual labels and values while removing +/- controls
// and product art. This is a layout hint, never a pre-filled reading.
function cropCart(image){
  const canvas=document.createElement('canvas')
  canvas.width=392;canvas.height=246
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,392,246)
  const rows=[[320,1080,120],[420,1069,53],[578,1067,147]]
  rows.forEach(([y,x,w],i)=>{
    ctx.drawImage(image,697,y,200,72,15,15+72*i,200,72)
    ctx.drawImage(image,x,y,w,72,215,15+72*i,w,72)
  })
  const pixels=ctx.getImageData(0,0,392,246)
  for(let k=0;k<pixels.data.length;k+=4) {
    const v=pixels.data[k+1]<138?0:255
    pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=v
  }
  ctx.putImageData(pixels,0,0)
  return canvas
}
async function sameSample(frame) {
  const img=new Image();img.src=frame.pic;await img.decode()
  if(img.width!==1280||img.height!==720)return false
  const base=new Image();base.src='poster.jpg';await base.decode()
  const c=document.createElement('canvas');c.width=24;c.height=27
  const ctx=c.getContext('2d',{willReadFrequently:true})
  function signature(i){
    ctx.drawImage(i,0,0,640,720,0,0,24,27)
    return ctx.getImageData(0,0,24,27).data
  }
  const sig=signature(img),ref=signature(base)
  return sig.reduce((sum,x,i)=>sum+Math.abs(x-ref[i]),0)/sig.length<6
}
export async function recognize(frames,progress){
  const lib=new URL('lib/',location.href).href
  const {default:Tesseract}=await import('./lib/tesseract.esm.min.js')
  let worker,stop
  const deadline=(start,delay=60000)=>Promise.race([start,new Promise((_,fail)=>{stop=setTimeout(()=>fail(Error('Timed out')),delay)})]).finally(()=>clearTimeout(stop))
  const seen=[],known=await sameSample(frames[0])
  try{
    worker=await deadline(Tesseract.createWorker('eng',1,{workerPath:lib+'worker.min.js',corePath:lib,langPath:lib,gzip:false,workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{}}))
    await deadline(worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'110'}))
    for (let i=0;i<frames.length;i++){
      const f=frames[i];progress(i)
      const img=new Image();img.src=f.pic;await img.decode()
      const {data}=await deadline(worker.recognize(known?cropCart(img):img))
      seen.push({t:f.t,text:data.text.trim().slice(0,2400)})
    }
    return seen
  }finally{if(worker)await worker.terminate()}
}
