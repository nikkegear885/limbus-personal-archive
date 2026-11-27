/* 개인 보유 도감: 인격/E.G.O 사진 체크 */
'use strict';
let collectionKind='identity', collectionOwnerFilter='all', collectionSinnerFilter='all', collectionOrder='sinner';
const collectionRows=()=>window.LIMBUS_COLLECTION_CATALOG?.rows||[];
const collectionSinners=()=>window.LIMBUS_COLLECTION_CATALOG?.sinners||[];
// 수감자별 게임 심볼. 도감 필터와 세로형 PNG에서 동일한 마크를 사용합니다.
const collectionSinnerLogoNumbers=Object.freeze({
 yisang:1,faust:2,don:3,ryoshu:4,meursault:5,honglu:6,
 heathcliff:7,ishmael:8,rodion:9,sinclair:10,outis:11,gregor:12
});
function collectionSinnerLogoURL(id){
 return collectionSinnerLogoNumbers[id]?'assets/sinner-logos/'+id+'.webp':'';
}
function collectionSinnerLogoFallbackURL(id){
 const number=collectionSinnerLogoNumbers[id];
 return number?'https://raw.githubusercontent.com/eldritchtools/limbus-assets/main/assets/sinners/'+number+'.webp':'';
}
const collectionOwned=row=>!!row.base||!!state.collectionOwned?.[row.id];
function collectionStats(){
 const rows=collectionRows(),ids=rows.filter(x=>x.kind==='identity'),egos=rows.filter(x=>x.kind==='ego');
 $('collectionIdCount').textContent=ids.filter(collectionOwned).length+' / '+ids.length;
 $('collectionEgoCount').textContent=egos.filter(collectionOwned).length+' / '+egos.length;
 const sinner=collectionSinners().find(s=>s.id===collectionSinnerFilter);
 $('collectionStatus').textContent=(sinner?sinner.name+' · ':'전체 · ')+(collectionKind==='identity'?'인격':'E.G.O')+' 보유 '+rows.filter(x=>x.kind===collectionKind&&(collectionSinnerFilter==='all'||x.sinner===collectionSinnerFilter)&&collectionOwned(x)).length+'개';
}
// 외부 raw GitHub 접근 실패 시 동일 저장소의 동일 이미지 파일을 CDN에서 재시도.
function collectionImageMirror(src){
 try{
  const url=new URL(src);
  if(url.hostname!=='raw.githubusercontent.com')return '';
  const parts=url.pathname.split('/').filter(Boolean);
  if(parts.length<4)return '';
  const [owner,repo,branch,...path]=parts;
  if(!/^[A-Za-z0-9_.-]+$/.test(owner)||!/^[A-Za-z0-9_.-]+$/.test(repo)||!/^[A-Za-z0-9_.-]+$/.test(branch))return '';
  return 'https://cdn.jsdelivr.net/gh/'+owner+'/'+repo+'@'+branch+'/'+path.join('/');
 }catch{return ''}
}
function collectionSinnerCounts(){
 const counts=new Map([['all',{identity:[0,0],ego:[0,0]}],...collectionSinners().map(s=>[s.id,{identity:[0,0],ego:[0,0]}])]);
 for(const row of collectionRows()){
  if(row.kind!=='identity'&&row.kind!=='ego')continue;
  const owned=collectionOwned(row);
  const global=counts.get('all')[row.kind],sinner=counts.get(row.sinner)?.[row.kind];
  global[1]++;if(owned)global[0]++;
  if(sinner){sinner[1]++;if(owned)sinner[0]++}
 }
 for(const button of document.querySelectorAll('#collectionSinnerTabs [data-collection-sinner]')){
  const countsFor=counts.get(button.dataset.collectionSinner);
  if(!countsFor)continue;
  const [identityOwned,identityTotal]=countsFor.identity;
  const [egoOwned,egoTotal]=countsFor.ego;
  const idText='인격 '+identityOwned+'/'+identityTotal;
  const egoText='E.G.O '+egoOwned+'/'+egoTotal;
  const idLabel=button.querySelector('[data-collection-count="identity"]');
  const egoLabel=button.querySelector('[data-collection-count="ego"]');
  if(idLabel)idLabel.textContent=idText;
  if(egoLabel)egoLabel.textContent=egoText;
  button.title=button.dataset.collectionSinner==='all'?'전체 · '+idText+' · '+egoText:
   (collectionSinners().find(x=>x.id===button.dataset.collectionSinner)?.name||'')+' · '+idText+' · '+egoText;
 }
}
function renderCollection(){
 const grid=$('collectionGrid');if(!grid)return;
 const list=collectionRows();collectionStats();collectionSinnerCounts();collectionExportUpdateSummary();
 const q=$('collectionSearch').value.trim().toLocaleLowerCase('ko'),rank=$('collectionRarity').value;
 const sl=collectionSinners(),order=new Map(sl.map((s,i)=>[s.id,i]));
 const matches=list.map((row,i)=>({...row,seq:i})).filter(row=>row.kind===collectionKind&&(collectionSinnerFilter==='all'||row.sinner===collectionSinnerFilter)&&(collectionOwnerFilter==='all'||collectionOwned(row)===(collectionOwnerFilter==='owned'))&&(!rank||String(row.rarity)===rank)&&(!q||(row.name+' '+(sl.find(s=>s.id===row.sinner)?.name||'')).toLocaleLowerCase('ko').includes(q)));
 matches.sort((a,b)=>collectionOrder==='name'?a.name.localeCompare(b.name,'ko'):(order.get(a.sinner)-order.get(b.sinner))||(b.seq-a.seq));
 $('collectionVisible').textContent=matches.length+'개 표시';
 grid.innerHTML=matches.length?matches.map(row=>{
  const owned=collectionOwned(row),sinner=sl.find(s=>s.id===row.sinner)?.name||'';
  const fallback='<span class="collection-no-image"'+(row.image?' style="display:none"':'')+'>이미지 미등록</span>';
  // 가로형 게임 원화를 쓰는 인격만 개별 포커스에 맞춰 자릅니다.
  const portraitStyle=row.kind==='identity'&&/^[0-9]{1,3}% center$/.test(row.imagePosition||'')?' style="object-position:'+esc(row.imagePosition)+'"':'';
  const pic=row.image?'<img src="'+esc(row.image)+'" data-collection-backup="'+esc(collectionImageMirror(row.image))+'" loading="lazy" decoding="async"'+portraitStyle+' alt="'+esc(sinner+' '+row.name)+'">'+fallback:fallback;
  const attributes=' data-collection-id="'+esc(row.id)+'"'+(row.base?' disabled title="기본 지급 항목"':'')+' aria-pressed="'+owned+'" aria-label="'+esc(sinner+' '+row.name+' · '+(owned?'보유':'미보유'))+'"';
  if(row.kind==='identity'){
   return '<button type="button" class="collection-card identity-card rarity-'+row.rarity+(owned?' owned':'')+'"'+attributes+'><span class="collection-image">'+pic+'<span class="collection-card-grade">'+esc('★'.repeat(row.rarity))+'</span><span class="collection-owned-mark">'+(owned?'O':'')+'</span><span class="collection-name-overlay">'+esc(row.name)+'</span></span></button>';
  }
  return '<button type="button" class="collection-card ego-card ego-rank-'+esc(String(row.rarity).toLowerCase())+(owned?' owned':'')+'"'+attributes+'><span class="collection-ego-wrap"><span class="collection-image collection-ego-circle">'+pic+'<span class="collection-owned-mark">'+(owned?'O':'')+'</span><span class="collection-ego-name">'+esc(row.name)+'</span></span></span></button>';
 }).join(''):'<div class="collection-empty">조건에 맞는 항목이 없습니다. 필터를 초기화해 보세요.</div>';
 document.querySelectorAll('[data-collection-kind]').forEach(b=>b.classList.toggle('selected',b.dataset.collectionKind===collectionKind));
 document.querySelectorAll('[data-collection-owner]').forEach(b=>b.classList.toggle('selected',b.dataset.collectionOwner===collectionOwnerFilter));
 document.querySelectorAll('[data-collection-sinner]').forEach(b=>b.classList.toggle('selected',b.dataset.collectionSinner===collectionSinnerFilter));
}

// PNG로 내보내는 보유 도감: 브라우저 저장소의 O 체크만 읽고 원본 데이터는 변경하지 않습니다.
// PNG 이름은 띄어쓰기를 우선 존중하고, 카드 폭보다 긴 단어만 음절 단위로 나눕니다.
// 말줄임표 없이 전체 이름을 표시하기 위해 카드 행 높이를 이름에 맞춰 계산합니다.
function collectionPictureWrapWords(ctx,value,maxWidth){
 const words=String(value||'').trim().replace(/\s+/g,' ').split(' ').filter(Boolean);
 const lines=[];let line='';
 const fits=value=>ctx.measureText(value).width<=maxWidth;
 const flush=()=>{if(line){lines.push(line);line=''}};
 for(const word of words){
  const joined=line?line+' '+word:word;
  if(fits(joined)){line=joined;continue}
  flush();
  if(fits(word)){line=word;continue}
  const parts=word.split(/(?=::)|(?<=::)|(?=〖)|(?=・)|(?<=・)|(?=\/)|(?<=\/)|(?=-)|(?<=-)/u).filter(Boolean);
  for(const part of parts){
   if(fits(line+part)){line+=part;continue}
   flush();
   if(fits(part)){line=part;continue}
   for(const ch of Array.from(part)){
    if(line&&!fits(line+ch))flush();
    line+=ch;
   }
  }
 }
 flush();
 return lines;
}
// 제목은 사진 안에 그립니다. 기본 글씨를 기존보다 20% 줄이고,
// 긴 이름은 단어 단위로 줄바꿈한 후 카드 안에 들어갈 때까지 조금씩 축소합니다.
function collectionPictureTitleLayout(ctx,row,cardW,factor,cropPercent){
 const identity=row.kind==='identity';
 const innerWidth=cardW/factor;
 const innerHeight=identity?Math.round(innerWidth*370/240*(1-cropPercent/100)):230;
 const baseFont=identity?20.48:19.2; // 직전 PNG 이름 크기에서 추가로 20% 축소
 const bottomInset=identity?9:7;
 // E.G.O는 이름이 원형 사진 내부에 들어가므로 폭과 줄 높이 제한을 원 안쪽 기준으로 계산합니다.
 const maxTextHeight=identity?innerHeight-30-bottomInset:76;
 const titleMaxWidth=identity?innerWidth-16:110;
 let result=null;
 ctx.save();
 for(let font=baseFont;font>=8;font-=0.5){
  ctx.font='900 '+font+'px "Malgun Gothic",sans-serif';
  const lines=collectionPictureWrapWords(ctx,row.name,titleMaxWidth);
  const lineHeight=Math.ceil(font*1.17);
  const height=lines.length*lineHeight;
  result={lines,fontSize:font,lineHeight,bottomInset};
  if(height<=maxTextHeight)break;
 }
 ctx.restore();
 return result;
}
function collectionPictureGridLayout(ctx,items,columns,cardW,gap,factor,cropPercent){
 const cols=Math.max(1,columns),cells=[];let total=0;
 for(let start=0;start<items.length;start+=cols){
  const chunk=items.slice(start,start+cols);
  const rowCells=chunk.map((row,i)=>{
   const identity=row.kind==='identity';
   const title=collectionPictureTitleLayout(ctx,row,cardW,factor,cropPercent);
   const height=identity?
    Math.round(cardW*370/240*(1-cropPercent/100)):Math.round(150*factor);
   return {row,x:i*(cardW+gap),title,height};
  });
  const rowHeight=Math.max(...rowCells.map(item=>item.height));
  rowCells.forEach(item=>cells.push({...item,y:total,height:rowHeight}));
  total+=rowHeight+gap;
 }
 return {cells,height:items.length?total-gap:0};
}
function collectionPictureRounded(ctx,x,y,w,h,r){
 ctx.beginPath();
 if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r);
 else ctx.rect(x,y,w,h);
}
async function collectionPictureImage(src){
 if(!src)return null;
 const urls=[src,collectionImageMirror(src)].filter((url,i,a)=>url&&a.indexOf(url)===i);
 for(const url of urls){
  const loaded=await new Promise(resolve=>{
   const img=new Image();let done=false;
   const finish=result=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(result)};
   img.crossOrigin='anonymous';img.decoding='async';
   const timer=setTimeout(()=>finish(null),15000);
   img.onload=()=>finish(img);
   img.onerror=()=>finish(null);
   img.src=url;
  });
  if(loaded)return loaded;
 }
 return null;
}
function collectionPictureDrawCover(ctx,img,x,y,w,h,position){
 if(!img)return false;
 const iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih)return false;
 const scale=Math.max(w/iw,h/ih),sw=iw*scale,sh=ih*scale;
 const px=/^([0-9]{1,3})% center$/.exec(position||'');
 const center=px?Math.min(100,Number(px[1]))/100:0.5;
 ctx.drawImage(img,x+(w-sw)*center,y+(h-sh)*0.5,sw,sh);
 return true;
}
function collectionPictureCard(ctx,row,image,x,y,w,h,sinnerName,cardScale=1,cropPercent=0,titleLayout=null){
 // 20% 작아진 이름을 사진 안쪽 하단에 그리고, 별도 이름 영역은 만들지 않습니다.
 if(cardScale!==1){
  ctx.save();ctx.translate(x,y);ctx.scale(cardScale,cardScale);
  collectionPictureCard(ctx,row,image,0,0,w/cardScale,h/cardScale,sinnerName,1,cropPercent,titleLayout);
  ctx.restore();return;
 }
 const identity=row.kind==='identity';
 const border=identity?(row.rarity===3?'#d4a750':row.rarity===2?'#b14537':'#8b785a'):null;
 const title=titleLayout||collectionPictureTitleLayout(ctx,row,w,1,cropPercent);
 ctx.save();
 if(identity){
  // 인격에만 네모 카드와 테두리를 적용합니다. E.G.O는 원형 사진만 남깁니다.
  collectionPictureRounded(ctx,x,y,w,h,11);ctx.fillStyle='#151b20';ctx.fill();
  ctx.clip();
  if(image){
   const fullArtworkHeight=h/(1-cropPercent/100);
   collectionPictureDrawCover(ctx,image,x+2,y+2,w-4,fullArtworkHeight-4,row.imagePosition);
  }else{
   ctx.fillStyle='#a4b0b4';ctx.font='13px "Malgun Gothic",sans-serif';ctx.textAlign='center';
   ctx.fillText('이미지 연결 실패',x+w/2,y+h/2);
  }
 }else{
  const cx=x+w/2,cy=y+79,r=65;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  if(image)collectionPictureDrawCover(ctx,image,cx-r,cy-r,2*r,2*r,'50% center');
  else{
   ctx.fillStyle='#263039';ctx.fillRect(cx-r,cy-r,2*r,2*r);
   ctx.fillStyle='#b3babe';ctx.font='12px "Malgun Gothic",sans-serif';
   ctx.textAlign='center';ctx.fillText('이미지 연결 실패',cx,cy);
  }
  ctx.restore();
 }
 const titleHeight=title.lines.length*title.lineHeight;
 // 인격은 카드 하단, E.G.O는 원형 사진의 하단에 이름을 겹쳐 그립니다.
 const photoBottom=identity?y+h:y+144;
 const top=photoBottom-title.bottomInset-titleHeight;
 const shadeTop=Math.max(y,top-20);
 ctx.save();
 if(!identity){
  ctx.beginPath();ctx.arc(x+w/2,y+79,64,0,Math.PI*2);ctx.clip();
 }
 const gradient=ctx.createLinearGradient(0,shadeTop,0,photoBottom);
 gradient.addColorStop(0,'rgba(0,0,0,0)');
 gradient.addColorStop(0.35,'rgba(0,0,0,.52)');
 gradient.addColorStop(1,'rgba(0,0,0,.94)');
 ctx.fillStyle=gradient;
 ctx.fillRect(x,shadeTop,w,photoBottom-shadeTop);
 ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#ffdf85';
 ctx.shadowColor='#000';ctx.shadowBlur=3;
 ctx.font='900 '+title.fontSize+'px "Malgun Gothic",sans-serif';
 title.lines.forEach((line,i)=>ctx.fillText(line,x+w/2,top+i*title.lineHeight));
 ctx.restore();
 if(identity){
  ctx.textAlign='left';ctx.font='900 16px "Malgun Gothic",sans-serif';
  ctx.fillStyle='#ffdb75';ctx.shadowColor='#000';ctx.shadowBlur=3;
  ctx.fillText('★'.repeat(row.rarity),x+8,y+19);ctx.shadowBlur=0;
 }
 ctx.restore();
 if(identity){
  ctx.strokeStyle=border;ctx.lineWidth=2;
  collectionPictureRounded(ctx,x+1,y+1,w-2,h-2,10);ctx.stroke();
 }
}
// 저장 체크박스는 화면의 인격/E.G.O 탭·등급 선택과 독립적으로 적용합니다.
function collectionExportSelection(){
 const allowedIdentity=$('collectionExportIdentity')?.checked===true;
 const allowedEgo=$('collectionExportEgo')?.checked===true;
 const ranks=new Set([1,2,3].filter(n=>$('collectionExportRank'+n)?.checked===true));
 const sinner=collectionSinnerFilter;
 const sinnerOrder=new Map(collectionSinners().map((s,i)=>[s.id,i]));
 const selected=collectionRows().map((row,seq)=>({...row,seq})).filter(row=>
  collectionOwned(row)&&(sinner==='all'||row.sinner===sinner)&&(
   (allowedIdentity&&row.kind==='identity'&&ranks.has(Number(row.rarity)))||
   (allowedEgo&&row.kind==='ego')
  ));
 const sort=(a,b)=>collectionOrder==='name'?a.name.localeCompare(b.name,'ko'):(sinnerOrder.get(a.sinner)-sinnerOrder.get(b.sinner))||(b.seq-a.seq);
 return {
  identities:selected.filter(row=>row.kind==='identity').sort(sort),
  egos:selected.filter(row=>row.kind==='ego').sort(sort),
  ranks:[...ranks].sort()
 };
}
// 인격과 E.G.O를 같은 수감자 단위로 한 번만 묶고 빈 수감자는 생략합니다.
function collectionExportSinnerGroups(identities,egos,sinners){
 return sinners.map(s=>({
  sinner:s.id,
  identities:identities.filter(row=>row.sinner===s.id),
  egos:egos.filter(row=>row.sinner===s.id)
 })).filter(group=>group.identities.length||group.egos.length);
}
// 홍루까지 왼쪽, 히스클리프부터 오른쪽. 카탈로그 순서가 바뀌어도 수감자 ID로 분리합니다.
function collectionExportSplitSinnerGroups(groups){
 const leftIds=new Set(['yisang','faust','don','ryoshu','meursault','honglu']);
 return [
  groups.filter(group=>leftIds.has(group.sinner)),
  groups.filter(group=>!leftIds.has(group.sinner))
 ];
}
function collectionExportSizeSettings(){
 const slider=$('collectionExportCardSize');
 const raw=Number(slider?.value);
 const percent=Number.isFinite(raw)?Math.max(40,Math.min(120,raw)):70;
 const factor=percent/100;
 const width=1120,pad=32;
 const baseWidth=(width-pad*2-5*12)/6;
 const cardW=baseWidth*factor;
 const gap=Math.max(6,Math.round(12*factor));
 const cols=Math.max(1,Math.floor((width-pad*2+gap+0.001)/(cardW+gap)));
 return {percent,factor,width,pad,cardW,gap,cols};
}
// 사진 저장 설정도 다른 도감 설정과 동일한 IndexedDB(meta)에 보관합니다.
const collectionExportPreferenceDefaults=Object.freeze({
 identity:true,ego:true,rank1:true,rank2:true,rank3:true,groupBySinner:true,splitSides:false,vertical:false,cropPercent:0,cardSize:70
});
const collectionExportPreferenceControls={
 identity:'collectionExportIdentity',ego:'collectionExportEgo',
 rank1:'collectionExportRank1',rank2:'collectionExportRank2',rank3:'collectionExportRank3',
 groupBySinner:'collectionExportGroupBySinner',splitSides:'collectionExportSplitSides',vertical:'collectionExportVertical'
};
let collectionExportSaveQueue=Promise.resolve();
function collectionExportNormalizePreferences(value){
 const prefs=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const normalized={...collectionExportPreferenceDefaults};
 for(const key of Object.keys(collectionExportPreferenceControls)){
  if(typeof prefs[key]==='boolean')normalized[key]=prefs[key];
 }
 if([0,30,40].includes(prefs.cropPercent))normalized.cropPercent=prefs.cropPercent;
 else if(prefs.cropBottom===true)normalized.cropPercent=30; // 기존 30% 체크 보존
 if(typeof prefs.cardSize==='number'&&Number.isFinite(prefs.cardSize)){
  normalized.cardSize=Math.max(40,Math.min(120,Math.round(prefs.cardSize/5)*5));
 }
 return normalized;
}
function collectionExportReadPreferences(){
 const raw={};
 for(const [key,id] of Object.entries(collectionExportPreferenceControls))raw[key]=$(id).checked;
 raw.cardSize=Number($('collectionExportCardSize').value);
 raw.cropPercent=Number($('collectionExportCropPercent').value);
 return collectionExportNormalizePreferences(raw);
}
function collectionExportApplyPreferences(value){
 const prefs=collectionExportNormalizePreferences(value);
 for(const [key,id] of Object.entries(collectionExportPreferenceControls))$(id).checked=prefs[key];
 $('collectionExportCardSize').value=String(prefs.cardSize);
 $('collectionExportCropPercent').value=String(prefs.cropPercent);
 collectionExportUpdateSummary();
}
function collectionExportSavePreferences(){
 const prefs=collectionExportReadPreferences();
 state.collectionExportPrefs=prefs;
 // 순서대로 저장하여 체크를 빠르게 바꿔도 마지막 설정이 남도록 합니다.
 collectionExportSaveQueue=collectionExportSaveQueue.catch(()=>{}).then(()=>
  action('meta','put',{id:'collectionExportPrefsV1',values:prefs}));
 return collectionExportSaveQueue;
}
function collectionExportSettingsChanged(){
 collectionExportUpdateSummary();
 collectionExportSavePreferences().catch(e=>{
  console.error('사진 저장 설정 저장 실패',e);
  toast('사진 저장 설정을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.');
 });
}
function collectionExportUpdateSummary(){
 const identity=$('collectionExportIdentity');
 if(!identity)return;
 for(const n of [1,2,3]){
  const box=$('collectionExportRank'+n);
  if(box)box.disabled=!identity.checked;
 }
 const vertical=$('collectionExportVertical')?.checked===true;
 const sinnerGrouping=$('collectionExportGroupBySinner');
 if(sinnerGrouping){
  // 세로 한 줄 내보내기는 항상 수감자별로 묶고 경계선을 보여줍니다.
  // 세로 옵션을 끄면 일반 배치의 수감자 구분 설정을 다시 변경할 수 있습니다.
  if(vertical)sinnerGrouping.checked=true;
  sinnerGrouping.disabled=vertical;
 }
 const split=$('collectionExportSplitSides');
 if(split)split.disabled=vertical||sinnerGrouping?.checked!==true;
 const size=collectionExportSizeSettings();
 const sizeValue=$('collectionExportCardSizeValue');
 if(sizeValue)sizeValue.textContent=size.percent+'%';
 const selection=collectionExportSelection();
 const total=selection.identities.length+selection.egos.length;
 const out=$('collectionExportSummary');
 if(out)out.textContent='저장 예정 '+total+'종 · 인격 '+selection.identities.length+' · E.G.O '+selection.egos.length;
}
// 내보낼 PNG를 실제 저장 전에 보여줍니다. 취소하면 로컬 미리보기만 폐기합니다.
const collectionPreviewState={url:'',filename:''};
function collectionPreviewClose(download=false){
 const modal=$('collectionPreviewModal');
 if(!modal||modal.hidden)return;
 const url=collectionPreviewState.url,filename=collectionPreviewState.filename;
 modal.hidden=true;
 $('collectionPreviewImage').removeAttribute('src');
 collectionPreviewState.url='';
 collectionPreviewState.filename='';
 if(download&&url&&filename){
  const link=document.createElement('a');
  link.href=url;link.download=filename;
  document.body.appendChild(link);link.click();link.remove();
  // 브라우저 다운로드가 URL을 읽을 시간을 보장합니다.
  setTimeout(()=>URL.revokeObjectURL(url),20000);
  toast('PNG 저장을 시작했습니다.');
 }else if(url){
  URL.revokeObjectURL(url);
 }
 $('collectionDownloadPicture')?.focus();
}
function collectionPreviewOpen(blob,filename,meta){
 collectionPreviewClose();
 const url=URL.createObjectURL(blob);
 collectionPreviewState.url=url;
 collectionPreviewState.filename=filename;
 $('collectionPreviewImage').src=url;
 $('collectionPreviewMeta').textContent=meta;
 $('collectionPreviewModal').hidden=false;
 $('collectionPreviewClose').focus();
}

async function collectionDownloadOwnedPicture(){
 const button=$('collectionDownloadPicture');
 if(!button||button.disabled)return;
 const {identities,egos,ranks}=collectionExportSelection();
 const allRows=[...identities,...egos];
 if(!allRows.length){toast('선택한 사진 저장 조건에 해당하는 보유 항목이 없습니다.');return}
 const sinnerFilter=collectionSinnerFilter;
 const sinners=collectionSinners();
 const old=button.textContent;
 button.disabled=true;button.textContent='사진 준비 중…';
 try{
  const images=new Array(allRows.length);let next=0,loaded=0;
  const worker=async()=>{while(next<allRows.length){
   const i=next++;
   images[i]=await collectionPictureImage(allRows[i].image);
   loaded++;
   if(loaded%8===0||loaded===allRows.length)button.textContent='사진 준비 '+loaded+'/'+allRows.length;
  }};
  await Promise.all(Array.from({length:Math.min(8,allRows.length)},()=>worker()));
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('브라우저에서 이미지 캔버스를 지원하지 않습니다');
  const {width,pad,cols,gap,cardW,factor}=collectionExportSizeSettings();
  const vertical=$('collectionExportVertical')?.checked===true;
  const grouped=vertical||$('collectionExportGroupBySinner')?.checked!==false;
  const splitSides=grouped&&!vertical&&$('collectionExportSplitSides')?.checked===true;
  // 가로 저장은 그룹 시작 부분에 수감자 로고+이름 전용 열을 둡니다.
  const horizontalLabels=grouped&&!vertical;
  const horizontalLabelWidth=horizontalLabels?Math.max(60,Math.min(96,Math.round(cardW*.66))):0;
  const horizontalLabelGap=horizontalLabels?8:0;
  const horizontalLabelOffset=horizontalLabelWidth+horizontalLabelGap;
  const horizontalLogoSize=horizontalLabels?Math.min(horizontalLabelWidth-10,Math.max(30,Math.round(54*factor))):0;
  const horizontalLabelFont=horizontalLabels?Math.max(11,Math.round(19*factor)):0;
  const horizontalLabelHeight=horizontalLabels?6+horizontalLogoSize+4+horizontalLabelFont+8:0;
  const layoutCols=vertical?1:cols;
  const cropPercent=Number($('collectionExportCropPercent').value)||0;
  const groups=grouped?collectionExportSinnerGroups(identities,egos,sinners):[];
  // 기존 분할 구성과 카드 크기 설정은 유지하고, 이름 줄 수에 맞춰 행 높이만 계산합니다.
  const splitGroups=splitSides?collectionExportSplitSinnerGroups(groups):[];
  const availableSideWidth=(width-pad*2-12)/2;
  const maxSideCols=Math.max(1,Math.floor((availableSideWidth+gap+0.001)/(cardW+gap)));
  const sideColumnCounts=splitGroups.map(side=>{
   const maxItems=Math.max(0,...side.map(group=>Math.max(group.identities.length,group.egos.length)));
   return maxItems?Math.min(maxSideCols,maxItems):0;
  });
  const sideWidths=sideColumnCounts.map(count=>count?count*cardW+(count-1)*gap:0);
  const sideLabelWidths=sideWidths.map(w=>w?horizontalLabelOffset:0);
  const sideGap=sideWidths.length===2&&sideWidths[0]&&sideWidths[1]?8:0;
  // 수감자마다 카드 1열을 할당하고, 각 열을 한 장에 가로로 나란히 배치합니다.
  const sinnerColumnGap=8;
  const verticalGroups=vertical?groups:[];
  const exportWidth=vertical?Math.ceil(pad*2+verticalGroups.length*cardW+Math.max(0,verticalGroups.length-1)*sinnerColumnGap):
   splitSides?Math.ceil(pad*2+sideWidths.reduce((sum,w)=>sum+w,0)+sideLabelWidths.reduce((sum,w)=>sum+w,0)+sideGap):
   grouped?width+horizontalLabelOffset:width;
  const sidePositions=[pad,pad+(sideWidths[0]||0)+(sideLabelWidths[0]||0)+sideGap];
  const sections=[
   {kind:'identity',items:identities},
   {kind:'ego',items:egos}
  ].filter(section=>section.items.length);
  // 헤더에서 심볼과 이름이 겹치지 않도록 둘의 실제 크기로 높이를 계산합니다.
  const verticalLogoSize=Math.min(cardW-12,Math.max(34,Math.round(64*factor)));
  const verticalTitleSize=Math.min(27,Math.max(11,Math.round(25*factor)));
  // PNG 세로 열 상단은 무배경·무테두리로 표시하며 로고와 글자 간격을 10px에서 5px로 줄입니다.
  const sinnerHeaderGap=5;
  const head=vertical?Math.ceil(9+verticalLogoSize+sinnerHeaderGap+verticalTitleSize+8):8;
  const footer=8,sectionGap=8,groupBreak=5,mixedGap=3;
  const layoutCache=new WeakMap();
  const getLayout=(items,columnCount)=>{
   let cache=layoutCache.get(items);
   if(!cache){cache=new Map();layoutCache.set(items,cache)}
   const actualCols=Math.max(1,columnCount);
   if(!cache.has(actualCols))cache.set(actualCols,collectionPictureGridLayout(ctx,items,actualCols,cardW,gap,factor,cropPercent));
   return cache.get(actualCols);
  };
  const groupHeight=(group,columnCount)=>Math.max(horizontalLabelHeight,
   getLayout(group.identities,columnCount).height+
   (group.identities.length&&group.egos.length?mixedGap:0)+
   getLayout(group.egos,columnCount).height);
  const groupsHeight=(items,columnCount)=>items.reduce((sum,group,i)=>sum+(i?groupBreak:0)+groupHeight(group,columnCount),0);
  const contentHeight=vertical?
   Math.max(...verticalGroups.map(group=>groupHeight(group,1))):
   splitSides?Math.max(...splitGroups.map((side,i)=>groupsHeight(side,sideColumnCounts[i]||1))):
   grouped?groupsHeight(groups,layoutCols):
   sections.reduce((sum,section,i)=>sum+(i?sectionGap:0)+getLayout(section.items,layoutCols).height,0);
  const logicalHeight=head+contentHeight+footer;
  if(logicalHeight>30000)throw new Error('보유 이미지가 너무 길어 저장할 수 없습니다. 수감자를 선택해 나눠 저장해 주세요');
  const pixelBudget=90000000,maxEdge=30000;
  const outputScale=[3,2,1].find(n=>
   exportWidth*n<=maxEdge&&logicalHeight*n<=maxEdge&&exportWidth*logicalHeight*n*n<=pixelBudget);
  if(!outputScale)throw new Error('사진이 너무 길어 저장할 수 없습니다. 수감자를 나눠 저장해 주세요');
  canvas.width=exportWidth*outputScale;
  canvas.height=Math.ceil(logicalHeight*outputScale);
  ctx.setTransform(outputScale,0,0,outputScale,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#0c1216';ctx.fillRect(0,0,exportWidth,logicalHeight);
  const loadedMap=new Map(allRows.map((row,i)=>[row.id,images[i]]));
  // PNG의 심볼은 캔버스 렌더링 전에 완전히 불러와 내보낸 이미지에도 포함시킵니다.
  const sinnerLogoImages=new Map();
  if(grouped)await Promise.all(groups.map(async group=>{
   const logo=await collectionPictureImage(collectionSinnerLogoURL(group.sinner))||
    await collectionPictureImage(collectionSinnerLogoFallbackURL(group.sinner));
   if(logo)sinnerLogoImages.set(group.sinner,logo);
  }));
  const drawGrid=(items,columnCount,x,y,sinnerName='')=>{
   const current=getLayout(items,columnCount);
   for(const item of current.cells){
    collectionPictureCard(ctx,item.row,loadedMap.get(item.row.id),x+item.x,y+item.y,cardW,item.height,
     sinnerName,factor,cropPercent,item.title);
   }
   return current.height;
  };
  const sinnerNames=new Map(sinners.map(s=>[s.id,s.name]));
  const drawHorizontalSinnerLabel=(group,x,y)=>{
   if(!horizontalLabels)return;
   const logo=sinnerLogoImages.get(group.sinner);
   const name=sinnerNames.get(group.sinner)||group.sinner;
   ctx.save();
   if(logo){
    const iw=logo.naturalWidth||logo.width,ih=logo.naturalHeight||logo.height;
    const scale=Math.min(horizontalLogoSize/iw,horizontalLogoSize/ih);
    const dw=iw*scale,dh=ih*scale;
    ctx.drawImage(logo,x+(horizontalLabelWidth-dw)/2,y+6+(horizontalLogoSize-dh)/2,dw,dh);
   }
   let fontSize=horizontalLabelFont;
   ctx.textAlign='center';ctx.textBaseline='top';
   ctx.fillStyle='#fff0c8';ctx.shadowColor='#050807';ctx.shadowBlur=3;
   while(fontSize>8){
    ctx.font='900 '+fontSize+'px "Malgun Gothic",sans-serif';
    if(ctx.measureText(name).width<=horizontalLabelWidth-6)break;
    fontSize-=0.5;
   }
   ctx.font='900 '+fontSize+'px "Malgun Gothic",sans-serif';
   ctx.fillText(name,x+horizontalLabelWidth/2,y+6+horizontalLogoSize+4,horizontalLabelWidth-6);
   ctx.restore();
  };
  const drawHorizontalSinnerGroup=(group,columns,x,y)=>{
   drawHorizontalSinnerLabel(group,x,y);
   let used=drawGrid(group.identities,columns,x+horizontalLabelOffset,y);
   if(group.identities.length&&group.egos.length)used+=mixedGap;
   used+=drawGrid(group.egos,columns,x+horizontalLabelOffset,y+used);
   return Math.max(used,horizontalLabelHeight);
  };
  if(vertical){
   // 각 수감자 열 위에 이름을 넣고, 이름 아래부터 인격과 E.G.O를 쌓습니다.
   for(let i=0;i<verticalGroups.length;i++){
    const group=verticalGroups[i];
    const x=pad+i*(cardW+sinnerColumnGap);
    const name=sinnerNames.get(group.sinner)||group.sinner;
    ctx.save();
    // 로고와 수감자 이름만 투명한 헤더 공간에 그립니다. 상자/테두리/배경은 없습니다.
    const logo=sinnerLogoImages.get(group.sinner);
    const logoSize=verticalLogoSize;
    const logoY=9;
    if(logo){
     const iw=logo.naturalWidth||logo.width,ih=logo.naturalHeight||logo.height;
     const sizeScale=Math.min(logoSize/iw,logoSize/ih);
     const dw=iw*sizeScale,dh=ih*sizeScale;
     ctx.drawImage(logo,x+(cardW-dw)/2,logoY+(logoSize-dh)/2,dw,dh);
    }
    ctx.textAlign='center';ctx.textBaseline='top';
    ctx.fillStyle='#fff0c8';ctx.shadowColor='#050807';ctx.shadowBlur=3;
    let fontSize=verticalTitleSize;
    while(fontSize>9){
     ctx.font='900 '+fontSize+'px "Malgun Gothic",sans-serif';
     if(ctx.measureText(name).width<=cardW-10)break;
     fontSize-=0.5;
    }
    ctx.font='900 '+fontSize+'px "Malgun Gothic",sans-serif';
    ctx.fillText(name,x+cardW/2,logoY+logoSize+sinnerHeaderGap,cardW-10);
    ctx.shadowBlur=0;
    ctx.restore();
    if(i>0){
     const dividerX=x-sinnerColumnGap/2;
     ctx.strokeStyle='#83958b';ctx.lineWidth=1.5;
     // 세로 열 경계는 로고·이름부터 모든 카드 끝까지 한 줄로 이어지도록 그립니다.
     ctx.beginPath();ctx.moveTo(dividerX,0);ctx.lineTo(dividerX,logicalHeight-footer);ctx.stroke();
    }
    let columnY=head;
    columnY+=drawGrid(group.identities,1,x,columnY);
    if(group.identities.length&&group.egos.length)columnY+=mixedGap;
    columnY+=drawGrid(group.egos,1,x,columnY);
   }
  }else if(splitSides){
   if(sideGap){
    const centerX=sidePositions[1]-sideGap/2;
    ctx.strokeStyle='#4c5c59';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(centerX,head);ctx.lineTo(centerX,logicalHeight-footer);ctx.stroke();
   }
   for(let sideIndex=0;sideIndex<2;sideIndex++){
    const sideX=sidePositions[sideIndex],sideCols=sideColumnCounts[sideIndex]||1,sideWidth=sideWidths[sideIndex];
    let y=head;
    for(const [groupIndex,group] of splitGroups[sideIndex].entries()){
     if(groupIndex){
      const dividerY=y+groupBreak/2;
      ctx.strokeStyle='#62716c';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(sideX+3,dividerY);ctx.lineTo(sideX+sideWidth-3,dividerY);ctx.stroke();
      y+=groupBreak;
     }
     y+=drawHorizontalSinnerGroup(group,sideCols,sideX,y);
    }
   }
  }else if(grouped){
   let y=head;
   for(const [i,group] of groups.entries()){
    if(i){
     const dividerY=y+groupBreak/2;
     ctx.strokeStyle='#62716c';ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(pad+12,dividerY);ctx.lineTo(width-pad-12,dividerY);ctx.stroke();
     y+=groupBreak;
    }
    y+=drawHorizontalSinnerGroup(group,layoutCols,pad,y);
   }
  }else{
   let y=head;
   for(const [i,section] of sections.entries()){
    if(i){
     const dividerY=y+sectionGap/2;
     ctx.strokeStyle='#62716c';ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(pad+12,dividerY);ctx.lineTo(width-pad-12,dividerY);ctx.stroke();
     y+=sectionGap;
    }
    y+=drawGrid(section.items,layoutCols,pad,y);
   }
  }
  const failed=images.filter(img=>!img).length;
  const blob=await new Promise((resolve,reject)=>{
   try{canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG 파일 생성에 실패했습니다')),'image/png')}
   catch(e){reject(e)}
  });
  const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
  const mode=identities.length&&egos.length?'both':identities.length?'identity':'ego';
  const filterPart=sinnerFilter==='all'?'':('-'+sinnerFilter);
  const rankPart=identities.length?('-stars'+ranks.join('')):'';
  const filename='limbus-owned-'+mode+rankPart+filterPart+'-'+date+'.png';
  const fileSize=(blob.size/1024/1024).toFixed(1);
  const meta='총 '+allRows.length+'종 · 인격 '+identities.length+'종 · E.G.O '+egos.length+'종 · '+canvas.width+'×'+canvas.height+'px · '+fileSize+'MB'+(failed?' · 사진 '+failed+'장 연결 실패':'');
  collectionPreviewOpen(blob,filename,meta);
  if(failed)toast('사진 '+failed+'장이 연결되지 않았습니다. 미리보기를 확인해 주세요.');
 }catch(e){
  console.error('보유 사진 저장 실패',e);
  toast('사진 저장 실패: '+(e?.message||'브라우저 이미지 제한을 확인해 주세요'));
 }finally{
  button.disabled=false;button.textContent=old;
 }
}
// GPT 제출용: 이미지 인식 없이 전체 도감의 O 체크와 고유 ID를 모두 저장.
function collectionDownloadForGPT(){
 const rows=collectionRows(),sinners=collectionSinners();
 if(!rows.length){toast('인격·E.G.O 목록을 불러오지 못했습니다');return}
 const sinnerNames=Object.fromEntries(sinners.map(s=>[s.id,s.name]));
 const knownIds=new Set(rows.map(r=>r.id));
 const records=rows.map(r=>({
  id:r.id,sinnerId:r.sinner,sinner:sinnerNames[r.sinner]||r.sinner,
  kind:r.kind==='identity'?'인격':'E.G.O',rarity:r.rarity,
  name:r.name,base:!!r.base,owned:collectionOwned(r)
 }));
 const owned=records.filter(r=>r.owned);
 const unknownSavedOwnedIds=Object.keys(state.collectionOwned||{}).filter(id=>state.collectionOwned[id]===true&&!knownIds.has(id)).sort();
 const count=(items,k)=>items.filter(r=>r.kind===k).length;
 const payload={
  format:'limbus-gpt-collection',version:1,
  exportedAt:new Date().toISOString(),
  source:'림버스 개인 보유 도감의 브라우저 O 체크',
  scope:'모든 수감자·인격(1/2/3성)·E.G.O (현재 화면 필터와 사진 저장 옵션 무관)',
  howToRead:'records의 owned=true는 보유, false는 미보유입니다. 기본 지급 항목은 항상 보유로 계산합니다. 도감에 없는 최신 캐릭터는 포함되지 않습니다.',
  summary:{
   total:records.length,owned:owned.length,
   identity:{total:count(records,'인격'),owned:count(owned,'인격')},
   ego:{total:count(records,'E.G.O'),owned:count(owned,'E.G.O')},
   identity3StarOwned:owned.filter(r=>r.kind==='인격'&&r.rarity===3).length,
   bySinner:sinners.map(s=>({
    sinnerId:s.id,sinner:s.name,
    identityOwned:owned.filter(r=>r.sinnerId===s.id&&r.kind==='인격').length,
    egoOwned:owned.filter(r=>r.sinnerId===s.id&&r.kind==='E.G.O').length
   }))
  },
  unknownSavedOwnedIds,
  records
 };
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
 a.href=url;a.download='limbus-gpt-owned-'+date+'.json';
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),5000);
 toast('GPT 제출용 저장 완료: 인격 '+payload.summary.identity.owned+'종 · E.G.O '+payload.summary.ego.owned+'종'+(unknownSavedOwnedIds.length?' · 미등록 ID '+unknownSavedOwnedIds.length+'개':''));
}
async function collectionSave(){await action('meta','put',{id:'collectionOwnedV1',values:state.collectionOwned||{}})}
function wireCollection(){
 const sinners=collectionSinners();
 const sinnerTab=(id,name,selected)=>{
  const logo=collectionSinnerLogoURL(id);
  const badge=logo?'<img class="collection-sinner-logo" src="'+esc(logo)+'" data-collection-backup="'+esc(collectionSinnerLogoFallbackURL(id))+'" loading="lazy" decoding="async" alt="" aria-hidden="true">':'<span class="collection-sinner-logo-placeholder" aria-hidden="true"></span>';
  return '<button type="button" class="collection-filter collection-sinner-tab'+(selected?' selected':'')+'" data-collection-sinner="'+esc(id)+'">'+badge+'<span class="collection-sinner-name">'+esc(name)+'</span><span class="collection-sinner-count"><span data-collection-count="identity">인격 0/0</span><span data-collection-count="ego">E.G.O 0/0</span></span></button>';
 };
 $('collectionSinnerTabs').innerHTML=sinnerTab('all','전체',true)+sinners.map(s=>sinnerTab(s.id,s.name,false)).join('');
 // 첫 이미지 서버에 문제가 있으면 CDN 미러로 다시 요청합니다.
 $('collectionSinnerTabs').addEventListener('error',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement)||!img.classList.contains('collection-sinner-logo'))return;
  const backup=img.dataset.collectionBackup;
  if(backup&&!img.dataset.collectionRetried){img.dataset.collectionRetried='1';img.src=backup;return}
  img.style.visibility='hidden';
 },true);
 $('collectionSinnerTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-collection-sinner]');if(!b)return;collectionSinnerFilter=b.dataset.collectionSinner;renderCollection()});
 $('collectionMode').addEventListener('click',e=>{const b=e.target.closest('button[data-collection-kind]');if(!b)return;collectionKind=b.dataset.collectionKind;$('collectionRarity').innerHTML=collectionKind==='identity'?'<option value="">전체 등급</option><option value="3">3성</option><option value="2">2성</option><option value="1">1성</option>':'<option value="">전체 등급</option><option>ZAYIN</option><option>TETH</option><option>HE</option><option>WAW</option><option>ALEPH</option>';$('collectionRarity').value='';renderCollection()});
 $('collectionOwnershipFilters').addEventListener('click',e=>{const b=e.target.closest('button[data-collection-owner]');if(!b)return;collectionOwnerFilter=b.dataset.collectionOwner;renderCollection()});
 $('collectionSearch').addEventListener('input',renderCollection);
 $('collectionRarity').addEventListener('change',renderCollection);
 $('collectionSort').addEventListener('change',e=>{collectionOrder=e.target.value;renderCollection()});
 // 캡처 단계에서 이미지 실패를 처리하여 검증된 동일 파일 미러로 우선 재시도합니다.
 $('collectionGrid').addEventListener('error',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement))return;
  const backup=img.dataset.collectionBackup;
  if(backup&&!img.dataset.collectionRetried){
   img.dataset.collectionRetried='1';
   img.src=backup;
   return;
  }
  img.style.display='none';
  const placeholder=img.nextElementSibling;
  if(placeholder?.classList.contains('collection-no-image')){
   placeholder.style.display='grid';
   placeholder.textContent='이미지 연결 실패';
  }
 },true);
 $('collectionGrid').addEventListener('click',async e=>{
  const b=e.target.closest('button[data-collection-id]');if(!b||b.disabled)return;
  const id=b.dataset.collectionId,row=collectionRows().find(r=>r.id===id);if(!row)return;
  state.collectionOwned={...(state.collectionOwned||{})};if(collectionOwned(row))delete state.collectionOwned[id];else state.collectionOwned[id]=true;
  renderCollection();
  try{await collectionSave()}catch(err){console.error(err);toast('보유 상태 저장 실패: 다시 확인해 주세요')}
 });
 $('collectionClearFilters').addEventListener('click',()=>{collectionSinnerFilter='all';collectionOwnerFilter='all';collectionOrder='sinner';$('collectionSearch').value='';$('collectionRarity').value='';$('collectionSort').value='sinner';renderCollection()});
 collectionExportApplyPreferences(state.collectionExportPrefs);
 $('collectionExportCardSize').addEventListener('input',collectionExportUpdateSummary);
 $('collectionExportCardSize').addEventListener('change',collectionExportSettingsChanged);
 $('collectionExportCropPercent').addEventListener('change',collectionExportSettingsChanged);
 for(const id of ['collectionExportIdentity','collectionExportEgo','collectionExportRank1','collectionExportRank2','collectionExportRank3','collectionExportGroupBySinner','collectionExportSplitSides','collectionExportVertical']){
  $(id).addEventListener('change',collectionExportSettingsChanged);
 }
 $('collectionDownloadPicture').addEventListener('click',collectionDownloadOwnedPicture);
 $('collectionPreviewClose').addEventListener('click',()=>collectionPreviewClose());
 $('collectionPreviewCancel').addEventListener('click',()=>collectionPreviewClose());
 $('collectionPreviewSave').addEventListener('click',()=>collectionPreviewClose(true));
 $('collectionPreviewModal').addEventListener('click',e=>{if(e.target===$('collectionPreviewModal'))collectionPreviewClose()});
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('collectionPreviewModal').hidden){
   e.preventDefault();collectionPreviewClose();
  }
 });
 $('collectionDownloadForGPT').addEventListener('click',collectionDownloadForGPT);
 $('collectionCopy').addEventListener('click',async()=>{
  const rows=collectionRows().filter(r=>collectionOwned(r)&&!r.base),sinners=collectionSinners();
  const txt='림버스 컴퍼니 보유 목록\n인격 '+collectionRows().filter(r=>r.kind==='identity'&&collectionOwned(r)).length+' / 195 · E.G.O '+collectionRows().filter(r=>r.kind==='ego'&&collectionOwned(r)).length+' / 117\n\n'+sinners.map(s=>s.name+'\n'+rows.filter(r=>r.sinner===s.id).map(r=>'- ['+(r.kind==='identity'?'인격':'E.G.O')+'] '+r.name).join('\n')).join('\n\n');
  try{await navigator.clipboard.writeText(txt);toast('보유 목록을 복사했어요')}catch{toast('클립보드 복사 권한을 확인해 주세요')}
 });
}