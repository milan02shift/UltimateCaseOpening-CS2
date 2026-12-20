import{j as y,a as b,u as ho,f as ms}from"./react-DgVKzsOC.js";import{c as q,A as Z,S as Tn,a as pt,b as Je,D as et,w as ds,W as Yn,d as Qn,C as Zn,e as Re,f as hs,g as ps,h as po,i as go,j as gs,u as vs}from"./index-BLosPfrE-uco6.js";import{l as vo,C as _s,T as xs,m as ys,X as _o,q as ws,n as xo,o as yo,D as bs,I as ks,L as Ss}from"./vendor-OVmbzUYe.js";import{B as Ps,S as Ms,a as Cs,D as Rs,b as Ts,c as Ds,d as As,e as Es,f as Ls,g as Is,h as Fs,i as zs,j as Bs,k as Ns,l as Os,m as Us,n as Gs}from"./base-ui-PgWtVRMq.js";import{D as Ft,T as js,S as ue,N as xt,R as ee,E as Ws,F as $s,W as wo,L as Ne,a as Le,C as Oe,b as Ie,G as Fe,M as F,P as _e,O as Xs,c as bo,d as Ue,e as zt,V as k,f as B,g as H,h as G,i as fe,j as ko,k as Vs,l as Bt,m as ze,H as Nt,n as N,o as qs,p as yt,q as tt,r as So,s as Dn,t as Hs,u as Ks,v as vn,B as Be,w as Ys,Q as O,x as le,y as Qs,z as Q,A as Zs,I as Po,J as Js,K as Mo,U as rt,X as er,Y as Co,Z as Ro,_ as tr,$ as An,a0 as Jn,a1 as nr,a2 as ar,a3 as ea,a4 as or,a5 as _n,a6 as sr,a7 as rr,a8 as ir,a9 as lr,aa as cr,ab as ur,ac as fr,ad as mr,ae as dr,af as hr,ag as pr}from"./three-BFGM6pn7.js";const gr=vo("group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",{variants:{variant:{default:"bevel-primary text-primary-foreground",outline:"bevel text-foreground aria-expanded:brightness-110",secondary:"bevel text-secondary-foreground",ghost:"hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",destructive:"bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",link:"text-primary underline-offset-4 hover:underline"},size:{default:"h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",xs:"h-6 gap-1 px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",sm:"h-7 gap-1 px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",lg:"h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",icon:"size-8","icon-xs":"size-6 in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3","icon-sm":"size-7 in-data-[slot=button-group]:rounded-lg","icon-lg":"size-9"}},defaultVariants:{variant:"default",size:"default"}});function wt({className:t,variant:e="default",size:n="default",...a}){return y.jsx(Ps,{"data-slot":"button",nativeButton:a.render?!1:void 0,className:q(gr({variant:e,size:n,className:t})),...a})}const V="extracted/viewer/",j="extracted/game/";function We(t,e){const n={params:{},textures:{}},a=o=>{for(const[s,r]of Object.entries(o))r&&(n.textures[s]=j+r)};for(const o of t)if("container"in o){const s=e[o.container];s&&(Object.assign(n.params,s.params),a(s.textures))}else if("copy"in o){const[s,r,i]=o.copy,l=e[s];if(!l)continue;r in l.params?n.params[i]=l.params[r]:l.textures[r]&&(n.textures[i]=j+l.textures[r])}else Object.assign(n.params,o.params),a(o.textures);return n}const vr={0:"Solid color",1:"Hydrographic",2:"Spray-paint",3:"Anodized",4:"Anodized multicolor",5:"Anodized airbrush",6:"Custom paint",7:"Patina",8:"Gunsmith"},bt=t=>t.shader==="vanilla",_r=t=>`${Z}${V}others/${t}.png`,Gt=t=>t.shader==="csgo_customglove.vfx"?"Gloves":bt(t)?"Vanilla":t.style!==null?vr[t.style]??`Style ${t.style}`:"Unknown",jt=new Map;function En(t,e){let n=jt.get(e);return n||(n=fetch(t+e).then(a=>{if(!a.ok)throw new Error(`${e}: HTTP ${a.status}`);return a.json()}),n.catch(()=>jt.delete(e)),jt.set(e,n)),n}const xr=t=>En(t,V+"index.json"),Ln=(t,e)=>En(t,`${V}items/${e}.json`),In=(t,e)=>En(t,`${V}kits/${e}.json`),Y=(t,e)=>typeof t=="number"?t:typeof t=="boolean"?+t:e,$e=(t,e)=>Array.isArray(t)?t:e,K=t=>t?j+t:void 0;function ta(t){const e={};for(const a of t.rolls){const o=t.params[a.var];e[a.var]=Array.isArray(o)?o:[Y(o,0)]}const n={};for(const a of(t.rollGroups??[]).flatMap(o=>o.when)){const o=t.params[a.var];o!==void 0&&!Array.isArray(o)&&(n[a.var]=String(typeof o=="boolean"?+o:o))}return{rolls:t.rolls,fixed:e,groups:t.rollGroups,flags:n}}function yr(t,e){const n=Object.keys(t.meshes),a=e?"body_legacy":"body_hd";return n.includes(a)?a:n.find(o=>/body/.test(o))??n[0]}function Fn(t,e,n=1){const a=na(t,e,n);if(a.style==="glove"||!a.mesh)return a;const o=t.meshes[a.mesh]??[],s=o.find(i=>!i.sticker&&!i.missing)??o[0],r={};for(const i of o)i.sticker||i.missing||!i.composite||i===s||i.material===s?.material||/scope/i.test(i.material)||(r[i.material]=na(t,e,n,i));return Object.keys(r).length?{...a,parts:r}:a}function na(t,e,n=1,a){const o=e.params,s=e.textures,r={id:`${t.name}|${e.name}`,title:bt(e)?t.displayName:`${t.displayName} | ${e.displayName}`,subtitle:bt(e)?`${t.type} · Vanilla`:`Paint kit ${e.index} · ${Gt(e)} · float ${e.floatMin} – ${e.floatMax}`,floatMin:e.floatMin,floatMax:e.floatMax,seed:n,model:j+t.glb};if(e.shader==="csgo_customglove.vfx"&&e.compositor&&e.passes?.g_tColor){const x=We(e.passes.g_tColor,{}),P=We(e.materialLayers??[],{});return{...r,style:"glove",vmat:{shader:e.shader,ints:{},floats:{},vectors:{},textures:{}},textureRoot:j,drawCalls:t.meshes,v2:{params:x.params,textures:x.textures,material:P.params,rollPlan:ta(e)}}}if(e.shader==="csgo_customglove.vfx"){const x={shader:e.shader,ints:{},floats:{},vectors:{},textures:{}};for(const[S,w]of Object.entries(o))Array.isArray(w)?x.vectors[S]=[...w,0,0,0,0].slice(0,4):typeof w=="boolean"?x.ints[S]=+w:typeof w=="number"&&((Number.isInteger(w)&&/^(F_|g_b|g_n)/.test(S)?x.ints:x.floats)[S]=w);for(const[S,w]of Object.entries(s))w&&(x.textures[S]=w);const P=e.rolls.find(S=>/PatternTexCoordRotation/.test(S.var));return{...r,style:"glove",vmat:x,textureRoot:j,patternRotation:P?.min&&P.max&&P.min[0]===P.max[0]?P.min[0]:void 0,leftAttrSides:["left","right"].filter(S=>Object.values(t.meshes).some(w=>w.some(E=>E.leftAttr&&new RegExp(`_${S}\\.vmat$`).test(E.material)))),drawCalls:t.meshes}}const i=yr(t,e.legacyModel),l=t.meshes[i]??[],f=a??l.find(x=>!x.sticker&&!x.missing)??l[0],c=f?.composite,u={mesh:i,drawCalls:t.meshes,base:K(f?.color),normal:K(f?.normal),rough:K(f?.rough),ao:K(c?.ao??f?.ao),uvScale:c?.uvScale??1,ignoreWeaponSizeScale:Y(o.g_bIgnoreWeaponSizeScale,0)!==0,wearTexture:K(s.g_tWear),grungeTexture:K(s.g_tGrunge),rollPlan:ta(e),patternScale:Y(o.g_flPatternTexCoordScale,1),stickerMask:K(f?.stickerMask),stickerSlots:t.stickerSlots.filter(x=>x.mesh===i||!x.mesh),keychainAnchors:t.keychainAnchors.filter(x=>x.legacy===(i==="body_legacy")),pp:void 0},m=(x,P)=>$e(o[x],[P,P,P,P]).slice(0,4),d={durability:m("g_vPaintDurability",0).map(x=>1-x),roughness4:m("g_vPaintRoughness",.6),metalness4:m("g_vPaintMetalness",0),roughPerColor:Y(o.F_ROUGHNESS_PER_COLOR,0)!==0,colorAdjust:Y(o.g_nColorAdjustmentMode,1),wearSoftness:Y(o.g_fWearSoftness,0),paintMetalness:Y(o.g_flPaintMetalness,0),brightness:Y(o.g_flColorBrightness,1),paintRoughness:Y(o.g_flPaintRoughness,.2)};u.pp=d;const h=Y(o.g_bOverrideDefaultMasks,0)&&s.g_tPaintByNumberMasks?K(s.g_tPaintByNumberMasks):K(c?.masks),p=[0,1,2,3].map(x=>$e(o[`g_vColor${x}`],[0,0,0]).slice(0,3)),v={masks:h,colors:p,brightness:Y(o.g_flColorBrightness,1),paintRoughness:Y(o.g_flPaintRoughness,.38)};if(e.shader==="csgo_customweapon.vfx"&&c&&e.passes?.g_tColor&&e.passes.g_tMetalness){const x={composite_inputs:{params:{g_flUvScale1:c.uvScale??1,g_flWeaponLength1:c.weaponLength??32,F_SEPARATE_CHANNEL_INPUTS:c.separateChannels??0},textures:{g_tAmbientOcclusion:c.ao,g_tColor:c.color,g_tMasks:c.masks,g_tMetalness:c.rough,g_tPosition:c.pos,g_tSurface:c.surface}},target:{params:{},textures:{g_tColor:f?.color,g_tMetalness:f?.rough,g_tNormal:f?.normal,g_tAmbientOcclusion:f?.ao}}},P=We(e.passes.g_tColor,x),S=We(e.passes.g_tMetalness,x),w=We(e.materialLayers??[],x),E=w.textures.g_tNormal??u.normal;return{...r,...u,normal:E,style:"composite",styleName:Gt(e),composite:{passes:{color:P,rough:S},material:w.params,materialTextures:w.textures}}}switch(e.style){case 6:if(!s.g_tPattern)break;return{...r,...u,style:"custom",paint:K(s.g_tPattern),paintRoughness:Y(o.g_flPaintRoughness,.38),wearSoftness:Y(o.g_fWearSoftness,0),paintMetalness:Y(o.g_flPaintMetalness,0)};case 5:if(!s.g_tPattern||!c?.pos||!c.surface||!c.masks)break;return{...r,...u,...v,style:"airbrush",paint:K(s.g_tPattern),pos:K(c.pos),surface:K(c.surface),flipInputs:!1,patternOffsetX:$e(o.g_vPatternTexCoordOffset,[0,0])[0],sprayBias:[Y(o.g_bBiasSpray,0),...$e(o.g_vSprayBlend,[1,1]).slice(0,2)]};case 4:if(!s.g_tPattern||!c?.masks)break;return{...r,...u,...v,style:"multi",paint:K(s.g_tPattern),flipInputs:!1}}const g=K(s.g_tPattern),_=[Y(o.g_bBiasSpray,0),...$e(o.g_vSprayBlend,[1,1]).slice(0,2)];switch(e.style){case 0:if(h)return{...r,...u,style:"solid",colors:p,masks:h};break;case 1:if(g&&h)return{...r,...u,style:"hydro",colors:p,masks:h,paint:g};break;case 2:if(g&&c?.pos&&c.surface)return{...r,...u,style:"spray",colors:p,paint:g,pos:K(c.pos),surface:K(c.surface),sprayBias:_};break;case 3:if(h)return{...r,...u,style:"anodized",colors:p,masks:h};break;case 7:if(g&&h)return{...r,...u,style:"patina",colors:p,masks:h,paint:g};break;case 8:if(g&&h)return{...r,...u,style:"gunsmith",colors:p,masks:h,paint:g};break}return{...r,...u,style:"bare",styleName:Gt(e)}}const wr={7:"#e4ae39",6:"#eb4b4b",5:"#d32ce6",4:"#8847ff",3:"#4b69ff",2:"#5e98d9",1:"#b0c3d9"},br={7:"Contraband",6:"Covert",5:"Classified",4:"Restricted",3:"Mil-Spec",2:"Industrial Grade",1:"Consumer Grade"},kr={7:"Contraband",6:"Extraordinary",5:"Exotic",4:"Remarkable",3:"High Grade",2:"Industrial Grade",1:"Base Grade"},Sr={6:"Master",5:"Superior",4:"Exceptional",3:"Distinguished"},Pr={skin:br,other:kr,agent:Sr};function Wt(t,e){return Pr[e][t]??`Rarity ${t}`}const Mr={common:1,uncommon:2,rare:3,mythical:4,legendary:5,ancient:6,immortal:7};function Cr(t){return t==null?void 0:wr[t]}function gt(t,e){return t??(e?Mr[e]:void 0)}function Me(t,e,n){return Cr(gt(t,e))??n}function zn(t){const[e,n]=t.split("|");return e&&n?{item:e,kit:n}:null}function Rr(t){return t.kind==="skin"?`/skin/${encodeURIComponent(t.item)}/${encodeURIComponent(t.kit)}`:`/${t.kind}/${encodeURIComponent(t.id)}`}const Tr={paper:"Paper",foil:"Foil",holo:"Holo",glitter:"Glitter",lenticular:"Lenticular"};function Dr(t){return/\(lenticular\)/i.test(t.name)?"lenticular":t.kind}function aa(t){const e=/phase(\d)/.exec(t.kit);if(e)return`${t.name} Phase ${e[1]}`;const n=/^am_(ruby|sapphire|blackpearl|emerald)_/.exec(t.kit);return n?`${t.name} ${{ruby:"Ruby",sapphire:"Sapphire",blackpearl:"Black Pearl",emerald:"Emerald"}[n[1]]}`:t.name}function ce(t,e,n){const a=t.get(e);if(a===null||a==="")return n;const o=Number(a);return Number.isFinite(o)?o:n}function To(t){return t.map(e=>[e.id,e.slot,+e.wear.toFixed(3),+e.offset[0].toFixed(4),+e.offset[1].toFixed(4),+e.rotation.toFixed(1),+(e.scale??1).toFixed(3)].join("~")).join(",")}function Ar(t){return t?t.split(",").filter(Boolean).slice(0,Tn).map(e=>{const[n,a,o,s,r,i,l]=e.split("~");return{id:n,slot:Number(a)||0,wear:Number(o)||0,offset:[Number(s)||0,Number(r)||0],rotation:Number(i)||0,scale:Number(l)||1}}):[]}const Bn=3;function Ge(t){const e=Array.from({length:Bn},(n,a)=>t[a]?`${t[a].id}~${+t[a].scale.toFixed(3)}`:"");for(;e.length&&!e[e.length-1];)e.pop();return e.join(",")}function kt(t){const e=(t??"").split(",");return Array.from({length:Bn},(n,a)=>{const[o,s]=(e[a]??"").split("~");return o?{id:o,scale:Number(s)>0?Number(s):1}:null})}function Er({children:t,className:e}){return y.jsx("kbd",{className:q("pointer-events-none inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-[5px] bg-ink/12 px-1 font-sans text-[10px] font-medium leading-none tracking-normal text-current opacity-80 ring-1 ring-ink/15",e),children:t})}const xn="3dviewer:",$t="3dviewer:storage",oa=t=>typeof t=="object"&&t!==null&&!Array.isArray(t);function sa(t,e){try{const n=localStorage.getItem(xn+t);if(n===null)return e;const a=JSON.parse(n);return oa(e)&&oa(a)?{...e,...a}:typeof a==typeof e?a:e}catch{return e}}function Lr(t,e){const n=b.useRef(e),a=()=>typeof n.current=="function"?n.current():n.current,[o,s]=b.useState(()=>sa(t,a())),r=b.useRef(o);r.current=o;const i=b.useCallback(l=>{const f=typeof l=="function"?l(r.current):l;r.current=f,s(f);try{localStorage.setItem(xn+t,JSON.stringify(f))}catch{}window.dispatchEvent(new CustomEvent($t,{detail:t}))},[t]);return b.useEffect(()=>{const l=()=>s(sa(t,a())),f=u=>{u.key===xn+t&&l()},c=u=>{u.detail===t&&l()};return window.addEventListener("storage",f),window.addEventListener($t,c),()=>{window.removeEventListener("storage",f),window.removeEventListener($t,c)}},[t]),[o,i]}function Do(t,e){const[n,a]=Lr(t,e),o=b.useCallback(s=>a(r=>({...r,...s})),[a]);return[n,o]}const Ir=1209,Fr=1355;function zr(t,e=()=>!1){return t.defindex===Ir?"sticker":t.defindex===Fr?"charm":e(t.defindex)?"agent":"skin"}function Xt(t,e){let n=0,a=1;for(;;){if(e>=t.length)throw new Error("Truncated data");const o=t[e++];if(n+=(o&127)*a,a*=128,o<128)return[n,e]}}function Ao(t){const e=[];let n=0;for(;n<t.length;){const[a,o]=Xt(t,n);n=o;const s=Math.floor(a/8),r=a&7;if(r===0){const[i,l]=Xt(t,n);n=l,e.push({field:s,wire:r,value:i})}else if(r===5)e.push({field:s,wire:r,value:t.slice(n,n+4)}),n+=4;else if(r===1)e.push({field:s,wire:r,value:t.slice(n,n+8)}),n+=8;else if(r===2){const[i,l]=Xt(t,n);n=l,e.push({field:s,wire:r,value:t.slice(n,n+i)}),n+=i}else throw new Error("Not an item (wire type "+r+")")}return e}const Ce=t=>t instanceof Uint8Array?new DataView(t.buffer,t.byteOffset,4).getFloat32(0,!0):t,Br=t=>{const e=new DataView(new ArrayBuffer(4));return e.setUint32(0,t>>>0,!0),e.getFloat32(0,!0)};function ra(t){const e={slot:0,id:0};for(const{field:n,value:a}of Ao(t))n===1?e.slot=a:n===2?e.id=a:n===3?e.wear=Ce(a):n===4?e.scale=Ce(a):n===5?e.rotation=Ce(a):n===7?e.offsetX=Ce(a):n===8?e.offsetY=Ce(a):n===9?e.offsetZ=Ce(a):n===10?e.pattern=a:n===12&&(e.wrappedSticker=a);return e}function Nr(t){const e=decodeURIComponent(t.trim()).replace(/\s+/g," ");if(/[SM]\d+A\d+D\d+/.test(e))throw new Error("This is an old-style inspect link (S…A…D…): it only points at an item in an inventory. Its data comes from the game coordinator, which this viewer does not query. Use a link with the item data in it (csgo_econ_action_preview followed by a long hex string).");const n=/csgo_econ_action_preview\s+([0-9A-Fa-f]+)/.exec(e)??/^([0-9A-Fa-f]{20,})$/.exec(e);if(!n)throw new Error("No item data in this link.");return n[1]}function Or(t){const e=Nr(t);if(e.length%2)throw new Error("Odd-length hex data.");const n=new Uint8Array(e.length/2);for(let a=0;a<n.length;a++)n[a]=parseInt(e.slice(a*2,a*2+2),16);try{const a=n[0];return ia(n.map(o=>o^a).subarray(1,n.length-4))}catch(a){try{return ia(n)}catch{throw a}}}function ia(t){if(t.length<2)throw new Error("Too short.");const e={defindex:0,paintindex:0,paintwear:0,paintseed:0,stickers:[],keychains:[]};for(const{field:n,value:a}of Ao(t))n===3?e.defindex=a:n===4?e.paintindex=a:n===5?e.rarity=a:n===6?e.quality=a:n===7?e.paintwear=Br(a):n===8?e.paintseed=a:n===10?e.killeatervalue=a:n===11?e.customname=new TextDecoder().decode(a):n===12?e.stickers.push(ra(a)):n===20&&e.keychains.push(ra(a));if(!e.defindex)throw new Error("No item in this link.");return e}const Ur={error:{icon:ys,className:"border-destructive/30 bg-destructive/10 text-destructive"},warning:{icon:xs,className:"border-amber-400/30 bg-amber-400/10 text-amber-200"},success:{icon:_s,className:"border-emerald-400/25 bg-emerald-400/[0.06] text-emerald-300"}};function Eo({tone:t,pill:e,className:n,children:a}){const{icon:o,className:s}=Ur[t];return y.jsxs("div",{role:t==="error"?"alert":void 0,className:q("flex items-start gap-2 border text-[12px]",e?"items-center rounded-full px-3.5 py-1.5 shadow-lg":"rounded-lg px-3.5 py-2.5",s,n),children:[y.jsx(o,{className:q("size-4 shrink-0",!e&&"mt-px")}),y.jsx("span",{className:"min-w-0",children:a})]})}function Gr({className:t,...e}){return y.jsx("label",{"data-slot":"label",className:q("flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",t),...e})}function jr({className:t,size:e="default",...n}){return y.jsx(Ms,{"data-slot":"switch","data-size":e,className:q("peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-all outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 shadow-[inset_0_1px_3px_oklch(0_0_0/55%)] data-checked:bg-primary data-checked:shadow-[inset_0_1px_3px_oklch(0_0_0/35%)] data-unchecked:bg-shade/40 data-disabled:cursor-not-allowed data-disabled:opacity-50",t),...n,children:y.jsx(Cs,{"data-slot":"switch-thumb",className:"pointer-events-none block rounded-full bg-background shadow-[0_1px_0_oklch(0_0_0/30%),0_2px_4px_oklch(0_0_0/45%)] ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-zinc-200"})})}function Vt({checked:t,label:e,onChange:n}){const a=b.useId();return y.jsxs("div",{className:"flex items-center gap-2.5",children:[y.jsx(jr,{id:a,checked:t,onCheckedChange:n}),y.jsx(Gr,{htmlFor:a,className:"text-[12.5px] font-normal text-foreground/80",children:e})]})}function Wr({...t}){return y.jsx(Rs,{"data-slot":"dialog",...t})}function $r({...t}){return y.jsx(As,{"data-slot":"dialog-portal",...t})}function Xr({className:t,...e}){return y.jsx(Es,{"data-slot":"dialog-overlay",className:q("fixed inset-0 isolate z-50 bg-black/25 duration-100 dark:bg-black/55 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",t),...e})}function Vr({className:t,children:e,showCloseButton:n=!0,...a}){return y.jsxs($r,{children:[y.jsx(Xr,{}),y.jsxs(Ts,{"data-slot":"dialog-content",className:q("fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-surface p-4 shadow-[0_25px_50px_-12px_rgb(0_0_0/0.6)] text-sm text-popover-foreground duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",t),...a,children:[e,n&&y.jsxs(Ds,{"data-slot":"dialog-close",render:y.jsx(wt,{variant:"ghost",className:"absolute top-2 right-2",size:"icon-sm"}),children:[y.jsx(_o,{}),y.jsx("span",{className:"sr-only",children:"Close"})]})]})]})}function qr({className:t,...e}){return y.jsx(Ls,{"data-slot":"dialog-title",className:q("font-heading text-base leading-none font-medium",t),...e})}function Hr({className:t,...e}){return y.jsx(Is,{"data-slot":"dialog-description",className:q("text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",t),...e})}const be="customplayer_ct_map_based",qt=new Map;function Nn(t){let e=qt.get(t);return e||(e=fetch(t+V+"agents.json").then(n=>n.json()).then(n=>({...n,agent:new Map(n.agents.map(a=>[a.id,a]))})),e.catch(()=>qt.delete(t)),qt.set(t,e)),e}const Kr="extracted/charm/",Yr={ak47:{stickerMask:Kr+"weapons/models/ak47/materials/stickers/weapon_rif_ak47_sticker_mask_legacy_tga_1bdb00a.png",stickerSlots:[{offset:[.154,-.438],scale:15.349997,rotation:0},{offset:[.065,-.432],scale:15.349997,rotation:0},{offset:[-.032,-.438],scale:15.349997,rotation:0},{offset:[-.164,-.444],scale:15.349997,rotation:0}],keychain:[5.676511,1.009098,-.816741],keychainAnchors:[[[-.8648,.7658,2.6645],[-.5161,.7474,2.9639],[8.9878,.7527,2.6613],[8.9873,.7439,2.9703]],[[-1.0984,.7249,1.4506],[-1.1074,.7249,2.2356],[9.8331,.7249,1.6978],[9.8302,.7249,2.2497]],[[-11.4139,.7176,1.625],[-4.9764,.7176,1.7611],[-11.5196,.7176,-2.2495],[-3.7694,.7176,.4918]],[[-4.7099,.7176,1.5282],[-1.2969,.7176,2.2032],[-3.7826,.7176,.4577],[-1.2614,.7218,1.4661]],[[1.3576,.9321,1.5747],[1.3059,.9321,1.8199],[4.8658,.9321,1.5355],[4.9196,.9321,1.763]],[[2.5656,.9321,1.3113],[2.5119,.9321,1.6158],[3.3993,.9321,1.313],[3.4402,.9321,1.5584]],[[-1.2429,-.0365,-2.8806],[-1.2474,.0228,-2.8775],[-1.235,-.0439,-2.9333],[-1.2421,.0214,-2.932]],[[24.6128,.3322,3.5909],[24.7781,.3322,3.7243],[24.7814,.3322,3.4087],[24.9497,.3322,3.5837]],[[9.2202,.4334,3.1579],[9.2456,.4334,3.5327],[11.7435,.4334,3.079],[11.7006,.4334,3.5277]],[[-.3696,.5447,3.1337],[-.117,.437,3.3996],[9.0192,.5111,3.1715],[9.0337,.4257,3.457]],[[-.5019,.746,2.968],[-.357,.5527,3.127],[9.0295,.6974,3.0114],[9.0102,.5259,3.1503]],[[-1.0375,.7658,2.3419],[-.848,.7658,2.6589],[7.4584,.7527,2.3523],[7.487,.7527,2.6454]],[[10.9669,.4334,2.7729],[9.2348,.4334,3.1598],[11.7608,.4334,2.7801],[11.7328,.4334,3.0555]],[[9.9375,.4334,2.7544],[9.9353,.4334,2.9716],[10.9269,.4334,2.7794],[10.3106,.4334,2.9211]],[[9.248,.4334,3.5667],[9.9781,.4334,3.7268],[11.7387,.4334,3.534],[11.7353,.4334,3.7673]],[[11.3996,.4679,3.908],[11.5384,.4636,4.0064],[11.5552,.4677,3.7748],[11.6424,.4657,3.8831]],[[4.1335,.4275,.6018],[4.8028,.4275,.6229],[4.1648,.4276,-.1572],[4.7311,.4275,-.0421]],[[.1678,.3314,3.6806],[8.943,.3501,3.6564],[-.0784,.4332,3.4188],[8.9735,.4216,3.4781]],[[10.2916,.7284,2.6946],[12.2803,.7256,2.6887],[10.3206,.7279,1.881],[11.4972,.7262,1.9005]],[[10.2974,.7279,1.8804],[11.535,.7261,1.9184],[10.3021,.7242,1.4023],[10.5913,.7251,1.3932]],[[12.1607,.5888,3.3854],[16.3706,.6555,3.4621],[12.1829,.6804,2.9572],[16.3636,.6833,3.2298]],[[12.2296,.5093,3.8026],[16.3985,.461,3.8147],[12.2035,.6718,3.4034],[16.4077,.6564,3.4464]],[[9.2367,.5567,3.0389],[9.8765,.5567,2.9477],[9.3361,.5567,2.5914],[9.8744,.5567,2.5023]],[[11.9049,.6197,3.4274],[12.1152,.6192,3.4306],[11.8899,.6263,2.9204],[12.1039,.6263,2.9248]],[[11.9005,.4974,3.7624],[12.113,.5053,3.7545],[11.9062,.62,3.4256],[12.1145,.62,3.4252]],[[16.4864,.4634,3.7769],[16.7528,.4722,3.7682],[16.4851,.6405,3.3968],[16.763,.6385,3.4092]],[[16.4875,.6384,3.4099],[16.758,.6388,3.4077],[16.4752,.6508,3.2147],[16.7614,.6508,3.2238]],[[16.8082,.437,3.3194],[19.833,.4078,3.3298],[16.8114,.3826,3.1267],[19.9603,.3434,3.1171]],[[16.8049,.1579,3.7362],[19.8016,.1531,3.7043],[16.8205,.342,3.6012],[19.7737,.3155,3.5845]],[[18.8429,.3176,3.588],[19.7678,.3329,3.5643],[18.8337,.411,3.3247],[19.8081,.4078,3.3305]],[[19.5825,.1795,2.8318],[20.2293,.1795,2.8393],[19.5821,.2673,2.5799],[20.9876,.3131,2.5342]],[[19.5929,.2827,2.5646],[20.9684,.3278,2.5194],[19.5833,.3991,2.2222],[20.9653,.4008,2.2333]],[[19.5777,.3981,2.2158],[20.9555,.401,2.2342],[19.548,.2601,1.9682],[20.9879,.2858,1.9939]],[[20.6244,.2349,1.9235],[21.0227,.2349,1.9208],[20.642,.2349,1.8309],[21.041,.2349,1.8393]],[[20.6327,.1666,1.8014],[21.018,.1666,1.8062],[20.6375,.1666,1.6503],[21.0239,.1666,1.6553]],[[20.7018,.2349,1.5884],[21.018,.2164,1.5933],[20.6894,.2349,1.4769],[21.0293,.2045,1.4769]],[[23.929,.4067,2.2856],[25.0893,.4066,2.2706],[23.9138,.2505,1.9595],[25.0649,.2869,1.9852]],[[24.2681,.2346,1.9204],[25.072,.2502,1.9148],[24.5905,.1855,1.6719],[25.0446,.1875,1.6778]],[[23.944,.3148,2.537],[25.0785,.337,2.5043],[23.9493,.406,2.2901],[25.0874,.4075,2.2763]],[[23.9353,.252,2.6407],[25.0774,.2506,2.6492],[23.9439,.3194,2.5313],[25.0812,.3346,2.5091]],[[23.9089,.2477,2.7694],[25.0822,.2477,2.7738],[23.911,.2511,2.6461],[25.0762,.2522,2.6397]],[[24.9917,.2887,3.1827],[25.088,.2887,3.1879],[24.9933,.2477,2.7709],[25.0783,.2477,2.7722]],[[24.135,.2477,3.1555],[24.2111,.2477,3.1477],[23.9009,.2477,2.7669],[24.021,.2477,2.7658]],[[24.509,.2887,3.8146],[25.0825,.2887,3.8121],[24.1857,.2887,3.2304],[25.0882,.2887,3.2247]],[[16.5589,.992,2.543],[16.6499,.9929,2.5373],[16.5532,.9987,2.0911],[16.6559,.9989,2.0926]],[[7.5949,.6872,2.5614],[9.1539,.6872,2.5877],[7.6017,.6872,2.4054],[9.391,.6872,2.4169]],[[4.2825,.3595,-.2524],[4.813,.3595,-.1982],[4.2683,.3595,-.3887],[4.8144,.3595,-.4659]],[[2.7021,.7249,.8091],[2.472,.9321,1.508],[9.8294,.7249,1.222],[9.8168,.7249,1.7224]],[[10.0109,.7593,1.2638],[9.9795,.7593,2.4475],[10.1794,.7591,1.2267],[10.1919,.7591,2.4418]],[[-11.2747,.7176,1.8572],[-5.1874,.6639,1.8539],[-11.4078,.7176,1.6302],[-5.1213,.7176,1.7852]],[[-10.5485,.7176,-1.8732],[-6.4882,.7176,-.4774],[-11.5196,.7176,-2.2495],[-10.9403,.7176,-2.34]],[[9.8471,.5787,4.3025],[9.9553,.5787,4.1919],[9.7269,.5787,4.1884],[9.843,.5787,4.0788]],[[6.477,.7658,2.6012],[6.7218,.7658,2.5997],[6.4756,.7658,2.4888],[6.7219,.7658,2.4897]]],keychainDefault:52}},nt=1e5,Ht=new Map;function Ze(t){let e=Ht.get(t);return e||(e=(async()=>{const[n,a]=await Promise.all([fetch(t+"extracted/viewer/stickers.json").then(s=>s.json()),fetch(t+"extracted/viewer/charms.json").then(s=>s.json())]),o=n.stickers.map(([s,r,i,l,f])=>({id:s,name:r,rarity:i,kind:l,index:f}));return{scratches:n.scratches,stickers:o,sticker:new Map(o.map(s=>[s.id,s])),stickerByIndex:new Map(o.map(s=>[s.index,s])),charms:a.charms,charm:new Map(a.charms.map(s=>[s.id,s])),charmByIndex:new Map(a.charms.map(s=>[s.index,s]))}})(),e.catch(()=>Ht.delete(t)),Ht.set(t,e)),e}const Kt=new Map;function Qr(t,e){const n=t+e;let a=Kt.get(n);return a||(a=fetch(t+"extracted/viewer/stickers/"+encodeURIComponent(e)+".json").then(o=>{if(!o.ok)throw new Error("No sticker "+e);return o.json()}),a.catch(()=>Kt.delete(n)),Kt.set(n,a)),a}const Yt=new Map;function On(t){let e=Yt.get(t);return e||(e=fetch(t+V+"patches.json").then(n=>n.json()).then(n=>{const a=n.patches.map(o=>({...o,id:String(o.index)}));return{patches:a,card:n.card,patch:new Map(a.map(o=>[o.id,o]))}}),e.catch(()=>Yt.delete(t)),Yt.set(t,e)),e}const Qt=new Map;function Lo(t){let e=Qt.get(t);if(!e){const n=a=>fetch(t+V+a).then(o=>o.json());e=Promise.all([n("pets.json"),n("pets/anim_index.json").catch(()=>({skeletons:{},clips:[]}))]).then(([a,o])=>{const s=a.pets.map(r=>({...r,id:String(r.id)}));return{pets:s,models:a.models,pet:new Map(s.map(r=>[r.id,r])),skeletons:o.skeletons,clips:o.clips}}),e.catch(()=>Qt.delete(t)),Qt.set(t,e)}return e}function Io(t,e){const n=t.models[e.model]?.skeleton.bones??[],a=new Map;return t.clips.filter(o=>{if(!a.has(o.skeleton)){const s=new Set(t.skeletons[o.skeleton]?.bones);a.set(o.skeleton,n.length>0&&n.every(r=>s.has(r)))}return a.get(o.skeleton)})}const Zt=new Map;function yn(t,e,n){const a=t+n.file;let o=Zt.get(a);if(!o){const s=e.skeletons[n.skeleton];o=fetch(t+V+"pets/anim/"+n.file).then(r=>r.json()).then(r=>({clip:n.name,duration:r.duration,frames:r.frames,viewmodel:{bones:s.bones,parents:s.parents,tracks:r.tracks.map(([i,l],f)=>/_rm$|^root_motion$/.test(s.bones[f])?[[0,0,0],l]:[i,l])}})),o.catch(()=>Zt.delete(a)),Zt.set(a,o)}return o}function Fo(t){return t.find(e=>/idle01(_still)?$/.test(e.name))??t.find(e=>/idle/.test(e.name))??t[0]}const Jt=new Map;function zo(t){let e=Jt.get(t);return e||(e=fetch(t+V+"pins.json").then(n=>n.json()).then(n=>{const a=n.pins.map(o=>({...o,id:String(o.index)}));return{pins:a,models:n.models,pin:new Map(a.map(o=>[o.id,o]))}}),e.catch(()=>Jt.delete(t)),Jt.set(t,e)),e}function Zr(){const[t,e]=b.useState(null),[n,a]=b.useState(null),[o,s]=b.useState(null),[r,i]=b.useState(null),[l,f]=b.useState(null),[c,u]=b.useState(null),[m,d]=b.useState("");return b.useEffect(()=>{xr(Z).then(e).catch(h=>d("Catalog: "+h.message)),Ze(Z).then(a).catch(h=>d("Stickers / charms: "+h.message)),Nn(Z).then(s).catch(h=>d("Agents: "+h.message)),zo(Z).then(i).catch(h=>d("Pins: "+h.message)),On(Z).then(f).catch(h=>d("Patches: "+h.message)),Lo(Z).then(u).catch(()=>{})},[]),{catalog:t,attachments:n,agents:o,pins:r,patches:l,pets:c,error:m}}const Jr=999999,St=t=>Math.max(0,Math.min(Jr,Math.round(t)||0));function ei(t,e,n,a=null){const o=a?.agents.find(r=>r.index===t.defindex),s=zr(t,()=>!!o);if(s==="agent")return{kind:"agent",id:o.id};if(s==="sticker"){const r=t.stickers[0],i=r?n.stickerByIndex.get(r.id):void 0;return i?{kind:"sticker",id:i.id,wear:Math.max(0,Math.min(1,r.wear??0))}:r?`Unknown sticker (kit ${r.id}).`:"This sticker link has no sticker in it."}if(s==="charm"){const r=t.keychains[0],i=r?n.charmByIndex.get(r.id):void 0;return i?{kind:"charm",id:i.id,seed:Math.max(0,Math.min(nt,r.pattern??0)),sticker:r.wrappedSticker?n.stickerByIndex.get(r.wrappedSticker)?.id??null:null}:r?`Unknown charm (definition ${r.id}).`:"This charm link has no charm in it."}return ti(t,e,n)}function ti(t,e,n){const a=Object.keys(e.items).find(u=>e.items[u].defindex===t.defindex);if(!a)return`Unknown item (definition ${t.defindex}).`;let o=e.skins.find(u=>u.item===a&&u.paintIndex===t.paintindex);/* UCO (mln&Clody) 2026-12-12: made-up skin = this gun + the finish of another one */if(!o&&t.paintindex){const g=e.skins.find(u=>u.paintIndex===t.paintindex);g&&(o={...g,item:a})}if(!o)return t.paintindex?`${e.items[a].displayName}: no skin with paint kit ${t.paintindex} in the catalog.`:`${e.items[a].displayName} without a skin (vanilla) isn't supported yet.`;const s=[],r=[];for(const u of[...t.stickers].sort((m,d)=>m.slot-d.slot).slice(0,Tn)){const m=n.stickerByIndex.get(u.id);if(!m){s.push(u.id);continue}r.push({id:m.id,slot:u.slot,wear:u.wear??0,offset:[u.offsetX??0,u.offsetY??0],rotation:u.rotation??0,scale:u.scale&&u.scale>0?u.scale:1})}const i=t.keychains[0],l=i?n.charmByIndex.get(i.id):void 0,f={id:l?l.id:null};l&&i&&(f.seed=Math.max(0,Math.min(nt,i.pattern??0)),f.offset=[0,0],f.position=i.offsetX!==void 0||i.offsetZ!==void 0?[i.offsetX??0,i.offsetY??0,i.offsetZ??0]:null,f.sticker=i.wrappedSticker?n.stickerByIndex.get(i.wrappedSticker)?.id??null:null);const c=t.quality===9||t.killeatervalue!==void 0?St(t.killeatervalue??0):null;return{kind:"skin",item:o.item,kit:o.kit,float:t.paintwear,seed:t.paintseed,stickers:r,charm:f,statTrak:c,unknownStickers:s}}const Bo=(t,e)=>t.target instanceof Element&&!!t.target.closest(e),No=t=>Bo(t,"input, textarea, select, [contenteditable]"),Oo=t=>Bo(t,"button, a, [role=button]"),ni=t=>t.ctrlKey||t.metaKey||t.altKey;function la(t,e,n){b.useEffect(()=>{if(!e)return;const a=o=>{if(!(o.key.toLowerCase()!==t||ni(o)||No(o))){if(t===" "){if(Oo(o))return;o.preventDefault()}n()}};return window.addEventListener("keydown",a),()=>window.removeEventListener("keydown",a)},[t,e,n])}const ca=typeof navigator<"u"&&(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches);function ai({icon:t,title:e,description:n,onClose:a}){return y.jsxs("div",{className:"flex h-14 shrink-0 items-center gap-3 border-b border-border pl-5 pr-3",children:[y.jsx(t,{className:"size-4.5 shrink-0 text-muted-foreground"}),y.jsxs("div",{className:"flex min-w-0 flex-1 items-baseline gap-2.5",children:[y.jsx(qr,{className:"shrink-0 text-[15px] font-medium tracking-tight",children:e}),y.jsx(Hr,{className:"hidden truncate text-[12.5px] text-muted-foreground sm:block",children:n})]}),y.jsxs("button",{type:"button","aria-label":"Close",onClick:a,className:"flex h-8 shrink-0 items-center rounded-lg px-2 text-muted-foreground transition hover:bg-ink/6 hover:text-foreground",children:[y.jsx(Er,{className:"hidden sm:inline-flex",children:"Esc"}),y.jsx(_o,{className:"size-4 sm:hidden"})]})]})}function oi({className:t,defaultValue:e,value:n,min:a=0,max:o=100,...s}){const r=Array.isArray(n)?n:Array.isArray(e)?e:[a,o];return y.jsx(Fs,{className:q("data-horizontal:w-full data-vertical:h-full",t),"data-slot":"slider",defaultValue:e,value:n,min:a,max:o,thumbAlignment:"edge",...s,children:y.jsxs(zs,{className:"relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col",children:[y.jsx(Bs,{"data-slot":"slider-track",className:"relative grow overflow-hidden rounded-full bg-shade/40 shadow-[inset_0_1px_3px_oklch(0_0_0/60%),0_1px_0_oklch(1_0_0/8%)] select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5",children:y.jsx(Ns,{"data-slot":"slider-range",className:"bg-foreground select-none data-horizontal:h-full data-vertical:w-full"})}),Array.from({length:r.length},(i,l)=>y.jsx(Os,{"data-slot":"slider-thumb",className:"relative block size-4 shrink-0 rounded-full border border-white/70 bg-gradient-to-b from-white to-zinc-300 shadow-[0_1px_3px_rgb(0_0_0/0.5),0_0_0_1px_rgb(0_0_0/0.3)] ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 disabled:pointer-events-none disabled:opacity-50"},l))]})})}const ua=60,si=400,ri=1e3/60;function ii(t,e){const[n,a]=b.useState(null),o=b.useRef(e),s=b.useRef(0),r=b.useRef(ua),i=b.useRef(null),l=b.useRef(null);b.useEffect(()=>{o.current=e}),b.useEffect(()=>()=>{l.current&&clearTimeout(l.current)},[]);const f=b.useCallback(()=>{if(l.current=null,i.current===null)return;const m=performance.now();s.current=m,o.current(i.current),i.current=null,requestAnimationFrame(()=>requestAnimationFrame(()=>{const d=performance.now()-m-ri;r.current=Math.min(si,Math.max(ua,d*3))}))},[]),c=b.useCallback(m=>{const d=Array.isArray(m)?m[0]:m;a(d),i.current=d;const h=r.current-(performance.now()-s.current);h<=0?f():l.current||(l.current=setTimeout(f,h))},[f]),u=b.useCallback(m=>{const d=Array.isArray(m)?m[0]:m;l.current&&clearTimeout(l.current),l.current=null,i.current=null,s.current=performance.now(),o.current(d),a(null)},[]);return{value:n??t,onValueChange:c,onValueCommitted:u}}function li({label:t,value:e,min:n,max:a,step:o,format:s,className:r,onChange:i}){const l=ii(e,i);return y.jsxs(y.Fragment,{children:[y.jsx(oi,{"aria-label":t,min:n,max:a,step:o,value:[l.value],onValueChange:l.onValueChange,onValueCommitted:l.onValueCommitted,className:q("min-w-0 flex-1",r)}),s&&y.jsx("span",{className:"w-12 shrink-0 text-right font-mono text-[11px] tabular-nums text-foreground/80",children:s(l.value)})]})}function ci({label:t,className:e,children:n}){return y.jsxs("div",{className:q("flex items-center gap-2.5",e),children:[y.jsx("span",{className:"w-14 shrink-0 text-[11px] text-muted-foreground",children:t}),n]})}function ui({label:t,...e}){return y.jsx(ci,{label:t,children:y.jsx(li,{label:t,...e})})}/* UCO (mln&Clody) 2026-12-18: loading progress + pictures unpacked in the background (tools/viewer/patch_built_uco6.py) */
const ucoTexture=Object.getPrototypeOf(Ft),ucoBmp=new Map;let ucoList=[],ucoTop=0,ucoTimer=0;
function ucoTell(){ucoTimer||(ucoTimer=setTimeout(()=>{ucoTimer=0;let w=0,d=0;for(const k of ucoList)w+=k.total,d+=k.total*(.85*Math.min(1,k.got/k.total)+(k.done?.15:0));
d>ucoTop&&(ucoTop=d,we({type:"cs3d:progress",got:Math.round(d),total:Math.round(w)}))},40))}
function ucoAsset(w){const k={got:0,total:w||4e6,done:!1};ucoList.push(k);return{size(g,t){k.got=g;k.total=t>0?t:Math.max(k.total,g);ucoTell()},end(){k.got=k.total;k.done=!0;ucoTell()}}}
function ucoReset(){ucoList=ucoList.filter(k=>!k.done);ucoTop=0}
async function ucoFetch(u,k){const r=await ucoNet(u,{mode:"cors",credentials:"omit"});if(!r.ok)throw new Error(u+" "+r.status);
const n=+r.headers.get("content-length")||0,rd=r.body.getReader(),parts=[];let g=0;k.size(0,n);for(;;){const c=await rd.read();if(c.done)break;parts.push(c.value);g+=c.value.length;k.size(g,n)}
return createImageBitmap(new Blob(parts,{type:r.headers.get("content-type")||""}),{premultiplyAlpha:"none",colorSpaceConversion:"none"})}
async function ucoTex(u){let e=ucoBmp.get(u);if(!e){const k=ucoAsset();e={wait:0,p:ucoFetch(u,k).finally(k.end)};ucoBmp.set(u,e);e.p.catch(()=>ucoBmp.delete(u))}
e.wait++;const t=new ucoTexture(await e.p);let up=!1;t.onUpdate=()=>{up||(up=!0,e.wait--)};t.needsUpdate=!0;return t}
function ucoClean(){setTimeout(()=>{for(const[u,e]of ucoBmp){ucoBmp.delete(u);!e.wait&&/\/(weapons|paintkits)\//.test(u)&&!/sticker|keychain|charm|patch|stattrak/i.test(u)&&e.p.then(b=>{e.wait||b.close()},()=>{})}},1500)}
const ucoNet=window.fetch.bind(window);
window.fetch=async function(u,o){if(typeof u!="string"||!/^https?:/.test(u)||u.startsWith(location.origin+"/")||/\.glb(\?|$)/.test(u))return ucoNet(u,o);const k=ucoAsset(2e5);
try{const r=await ucoNet(u,o),n=+r.headers.get("content-length")||0;k.size(0,n);if(!r.body){k.end();return r}
(async()=>{const rd=r.clone().body.getReader();let g=0;for(;;){const c=await rd.read();if(c.done)break;g+=c.value.length;k.size(g,n)}})().catch(()=>{}).finally(k.end);return r}catch(e){k.end();throw e}};
{const L=Object.getPrototypeOf(js.prototype),f=L.loadAsync;L.loadAsync=function(u,p){if(!/\.glb(\?|$)/.test(u))return f.call(this,u,p);const k=ucoAsset();
return f.call(this,u,e=>{k.size(e.loaded,e.total);p&&p(e)}).finally(k.end)}}
const fi=t=>t.replace(/\.png$/i,".webp");class mi{constructor(e,n){this.base=e,this.anisotropy=n.capabilities.getMaxAnisotropy(),this.blank=new Ft(new Uint8Array([255,255,255,255]),1,1),this.blank.needsUpdate=!0}base;loader=new js().setCrossOrigin("anonymous");anisotropy;blank;url(e){return this.base+e}async load(e,n){const a=this.url(e),o=await ucoTex(this.url(fi(e))).catch(()=>ucoTex(a)).catch(()=>{throw new Error("Missing "+a)});return o.flipY=!1,o.colorSpace=n?ue:xt,o.wrapS=o.wrapT=ee,o.anisotropy=this.anisotropy,o}optional(e,n){return e?this.load(e,n):Promise.resolve(this.blank)}async exr(e){const n=this.url(e),a=await new Ws().setDataType($s).loadAsync(n).catch(()=>{throw new Error("Missing "+n)}),{data:o,height:s}=a.image,r=o.length/s,i=new Float32Array(r);for(let l=0;l<s>>1;l++){const f=l*r,c=(s-1-l)*r;i.set(o.subarray(f,f+r)),o.copyWithin(f,c,c+r),o.set(i,c)}return a.flipY=!1,a.colorSpace=xt,a.needsUpdate=!0,a}}const Un=`
  #define STICKER_MAX 5
  uniform highp sampler2DArray uStTex;
  uniform vec4 uStFlags[STICKER_MAX]; uniform vec4 uStFlags2[STICKER_MAX]; uniform vec4 uStFlags3[STICKER_MAX];
  uniform vec3 uStTint[STICKER_MAX]; uniform vec4 uStParams[STICKER_MAX]; uniform vec4 uStWear[STICKER_MAX];
  struct StickerOut { vec3 color; float alpha; float rough; float metal; vec3 emissive; vec3 normal; };
  // A tangent frame from the screen-space derivatives of the position and the sticker UV (cotangent frame).
  // (from derivatives taken by the caller in uniform control flow: inside a per-pixel branch they are undefined)
  mat3 stTbnD(vec3 dp1, vec3 dp2, vec2 du1, vec2 du2, vec3 n) {
    vec3 a = cross(dp2, n), b = cross(n, dp1);
    vec3 t = a * du1.x + b * du2.x, bt = a * du1.y + b * du2.y;
    float s = inversesqrt(max(max(dot(t, t), dot(bt, bt)), 1e-12));
    return mat3(t * s, bt * s, n);
  }
  mat3 stTbn(vec3 p, vec3 n, vec2 uv) { return stTbnD(dFdx(p), dFdy(p), dFdx(uv), dFdy(uv), n); }
  const vec3 ST_LW = vec3(0.2125, 0.7154, 0.0721);
  const vec3 ST_ALBEDO = vec3(0.045, 0.736968, 0.85);
  const vec3 ST_DARK_METAL = vec3(0.1, 0.736968, 0.92);
  const vec3 ST_METAL = vec3(0.45, 0.736968, 0.92);
  const vec3 ST_HOLO = vec3(0.05, 0.62149, 0.85);
  const float FOIL_SAT = 1.7;
  // The sticker UV's screen derivatives for the current sticker (set by stickerEval: see stTbnD).
  vec2 gStDx, gStDy;
  vec4 stTex(vec2 uv, float layer) { return textureGrad(uStTex, vec3(uv, layer), gStDx, gStDy); }
  vec3 stLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
  // The CLI exports the game's normal textures as plain RGB normals (roughness, where packed, in alpha); the game
  // reads them hemi-octahedral and flips y.
  vec3 stNrm(vec3 e) {
    vec3 n = normalize(e * 2.0 - 1.0);
    n.y = -n.y;
    return n;
  }
  // The game's PBR color fitting: n = the color's direction (·1.06), brightness remapped into the levels.
  vec3 stFit(vec3 dir, vec3 c, vec3 lv, float lo, float boost, float lum, float boostDiv) {
    vec3 n = normalize(max(vec3(0.0003), dir)) * 1.06;
    vec3 a = max(n * lo * 1.732 / length(n) / dot(n, ST_LW), n * mix(lv.x, lv.z, clamp(pow(max(c.r, max(c.g, c.b)) * boost, lv.y), 0.0, 1.0)));
    return mix(vec3(lo), mix(a, min(vec3(lv.z), a + vec3(lum)), max(0.0, boost - 1.0) / boostDiv), pow(smoothstep(0.0003, lo, lum), 0.5));
  }
  // The glitter flakes' normals stay hemi-octahedral in the export (x + y and x − y), as the game reads them.
  vec3 stOct(vec2 e) {
    float a = e.x + e.y - 1.00392162, b = e.x - e.y;
    return normalize(vec3(a, b, 1.0 - abs(a) - abs(b)));
  }
  vec3 stSparkle(vec3 V, vec3 n) {
    vec3 s = sin(reflect(V, n) * 12.0);
    vec3 hi = max(vec3(0.0), s - 0.99) * 100.0;
    return vec3(pow(dot(clamp(-s, 0.0, 1.0), ST_LW), 4.0)) + vec3(dot(clamp(0.15 - s, 0.0, 1.0), ST_LW) * 0.25) + (hi + pow(hi.yzx, vec3(4.0))) * 3.0;
  }
  StickerOut stickerEval(int si, vec2 sk, vec2 skDx, vec2 skDy, float maskR, float maskG, vec3 V, vec3 N, mat3 tbn) {
    gStDx = skDx; gStDy = skDy;
    StickerOut o;
    vec4 uF = uStFlags[si], uF2 = uStFlags2[si], uF3 = uStFlags3[si], uP = uStParams[si], uW = uStWear[si];
    vec3 uT = uStTint[si];
    float B = float(si * 6);
    bool metallic = uF.x > 0.5, paper = uF.w > 0.5, autoFit = uF2.y > 0.5, legacy = uF2.z > 0.5;
    float tintSat = uP.x, boost = uP.y, sfxBoost = uP.z;
    vec2 uv = clamp(sk, 0.0, 1.0);
    vec4 st = stTex(uv, B + 0.0);
    st.rgb = stLin(st.rgb);
    float alpha = clamp(st.a * 12.75, 0.0, 1.0);
    vec3 c = st.rgb;
    vec4 nr = uF3.x > 0.5 ? stTex(uv, B + 1.0) : vec4(0.5, 0.5, 1.0, 0.5);
    // Foil: a polished metal of the sticker's own color (the fitted albedo came out dark and the default roughness map too glossy)
    float rough = metallic ? 0.28 : uF3.x > 0.5 ? nr.a : 0.55;
    // (a touch under full metal: the viewer's dim environment would leave a pure metal dark)
    float metal = metallic ? 0.8 : 0.0;
    o.emissive = vec3(0.0);
    // Glitter: the sfx mask's 1 − w, sparkles from the glitter normals (two layers, offset by half a tile).
    if (uF.z > 0.5) {
      float g = 1.0 - stTex(uv, B + 2.0).w;
      if (g > 0.0) {
        // g_flGlitterScaleSticker0 × 2.5 tiles across the sticker, as in the game.
        float k = 2.5 * uP.w;
        // Tiled and filtered, as the game samples it (point sampling at this density turns into moiré stripes);
        // the gradients come from the unwrapped UV so the tile seams don't drop to the smallest mip.
        vec2 t1 = uv * k, t2 = (uv + 0.5) * k;
        vec2 dx = skDx * k, dy = skDy * k;
        vec4 g1 = textureGrad(uStTex, vec3(fract(t1), B + 5.0), dx, dy);
        vec4 g2 = textureGrad(uStTex, vec3(fract(t2), B + 5.0), dx, dy);
        vec3 n1 = stOct(g1.xy); n1 *= n1.z;
        vec3 n2 = stOct(g2.xy);
        vec3 w1 = normalize(tbn * n1), w2 = normalize(tbn * n2);
        vec3 base = autoFit ? stFit(c, c, ST_ALBEDO, ST_ALBEDO.x, 1.0, dot(clamp(c, 0.0, 1.0), ST_LW), 63.0) : c;
        o.emissive = max(stSparkle(V, w1) * g1.w, stSparkle(V, w2) * g2.w) * base * sfxBoost * g;
        metal = max(metal, g * 0.5);
      }
    }
    // Color: tint / saturation, automatic PBR fitting.
    if (autoFit && !metallic) {
      vec3 tint = mix(vec3(1.0), uT, metal);
      float sat = mix(0.0, tintSat, metal);
      vec3 lvMix = vec3(metal);
      if (legacy) {
        vec3 t = clamp(mix(c, vec3(dot(c, ST_LW)), sat) * tint, 0.0, 1.0);
        float lum = dot(clamp(t * boost, 0.0, 1.0), ST_LW);
        vec3 lv = mix(ST_ALBEDO, mix(ST_METAL, ST_DARK_METAL, smoothstep(0.55, 0.0156, lum)), lvMix);
        c = stFit(t, t, lv, mix(ST_ALBEDO.x, ST_DARK_METAL.x, metal), boost, lum, 63.0);
      } else {
        // (The decompiled shader blends toward the plain tint by g_flTintSaturate — which would turn every gold sticker
        // silver, while the game's own renders keep the texture's hue: the color stays.)
        vec3 dir = tint * c;
        float lum = dot(clamp(c * boost, 0.0, 1.0), ST_LW);
        vec3 lv = mix(ST_ALBEDO, mix(ST_METAL, ST_DARK_METAL, smoothstep(0.55, 0.0156, lum)), lvMix);
        c = stFit(dir, c, lv, mix(ST_ALBEDO.x, ST_DARK_METAL.x, metal), boost, lum, 63.0);
      }
    } else if (metallic) {
      // Foil metals read richer than their texture (the pale gold ones come out cream otherwise): saturated around the luma.
      // (in gamma space: in linear the oranges turn red)
      vec3 gm = pow(c, vec3(1.0 / 2.2));
      gm = max(vec3(0.0), mix(vec3(dot(gm, ST_LW)), gm, FOIL_SAT));
      c = pow(gm, vec3(2.2)) * uT * (legacy ? boost : 1.0);
      // The game's fitting brightens dark textures by g_flColorBoostSticker0 (the Gold Web is authored at ×4.5).
      if (!legacy) c = min(c * max(1.0, boost / 2.0), vec3(1.0));
    }
    // (self-illumination's mask, the normal texture's .w in the game, isn't in the CLI export: not shown)
    // Holographic: spectrum at (mask.y + view terms, mask.z), fitted to the holo levels, over mask.x.
    if (uF.y > 0.5) {
      vec3 m = stTex(uv, B + 2.0).xyz;
      if (m.x > 0.0) {
        vec2 suv = vec2(m.y + dot(V, N) - V.z, m.z);
        suv = vec2(fract(suv.x), uF3.y > 0.5 ? clamp(suv.y, 0.0, 1.0) : fract(suv.y));
        vec3 sp = stLin(textureLod(uStTex, vec3(suv, B + 4.0), 0.0).rgb);
        float lum = dot(clamp(sp * sfxBoost, 0.0, 1.0), ST_LW);
        vec3 n = normalize(max(vec3(0.0003), sp)) * 1.06;
        vec3 a = max(n * ST_HOLO.x * 1.732 / length(n) / dot(n, ST_LW), n * mix(ST_HOLO.x, ST_HOLO.z, clamp(pow(max(sp.r, max(sp.g, sp.b)) * sfxBoost, ST_HOLO.y), 0.0, 1.0)));
        vec3 holo = mix(vec3(ST_HOLO.x), mix(a, min(vec3(ST_HOLO.z), a + vec3(lum) * sfxBoost), max(0.0, sfxBoost - 1.0) / 63.0), pow(smoothstep(0.0003, ST_HOLO.x, lum), 0.5));
        c = mix(c, holo, m.x);
        metal *= 1.0 - m.x;
      }
    }
    // Wear.
    float wear = uW.w;
    if (wear > 0.0) {
      float qf = 1.0 - min(uW.z, stTex(uv, B + 3.0).r);
      float qg = mix(qf, qf * 0.5, wear);
      float ut = clamp(mix(wear, wear + 2.0 * (maskG - 0.5) * smoothstep(1.0, 0.85, wear), wear), 0.0, 1.0);
      float ni = paper ? 0.5 : (uW.y * (uW.y > 0.0 ? 0.5 : 0.25) + 0.5) * 0.5;
      float ts = clamp(ut - pow(clamp((st.a - 0.0784314) * 1.0851064, 0.0, 1.0), uW.x * uW.x), 0.0, 1.0);
      if (paper) {
        float e = clamp(ts * 2.0, 0.0, 1.0) + uW.y * ut;
        c = mix(vec3(mix(0.7, 0.2 + 0.4 * qg, ut)), c, smoothstep(e, e + 0.1, qg));
      }
      float us = clamp(ts * (1.0 + ni) - ni, 0.0, 1.0);
      if (!(metallic || uF2.w > 0.5)) rough = mix(rough, 0.8, step(qg, smoothstep(0.0, 0.35, ut)));
      c = mix(c, c * qg, ut * 0.3);
      alpha *= smoothstep(us, us + 0.1, qg);
    }
    o.color = c;
    // the sticker's own normal map (g_tNormalRoughnessSticker0 .xy, hemi-octahedral)
    o.normal = uF3.x > 0.5 ? normalize(tbn * stNrm(nr.xyz)) : N;
    o.alpha = alpha * maskR;
    o.rough = rough;
    o.metal = metal;
    return o;
  }`,Pt=5,Xe=(t=0,e=0,n=0,a=0)=>Array.from({length:Pt},()=>new B(t,e,n,a));function Gn(){return{uStTex:{value:null},uStCount:{value:0},uStFlags:{value:Xe()},uStFlags2:{value:Xe()},uStFlags3:{value:Xe()},uStTint:{value:Array.from({length:Pt},()=>new k(1,1,1))},uStParams:{value:Xe(1,1,1,1)},uStWear:{value:Xe(2,1,1,0)}}}function jn(t,e,n,a,o){const s=a.has[e];t.uStTex.value=a.array,t.uStFlags.value[e].set(+n.metallic,+(n.holo&&s.sfx&&s.spectrum),+(n.glitter&&s.sfx&&s.glitterNormal),+n.paper),t.uStFlags2.value[e].set(+n.selfIllum,+n.autoFit,+n.legacyTint,+n.preserveRough),t.uStFlags3.value[e].set(s.normalRough?1:0,+n.clampSpectrumV,a.size,0),t.uStTint.value[e].set(...n.tint),t.uStParams.value[e].set(n.tintSaturate,n.colorBoost,n.sfxColorBoost,n.glitterScale),t.uStWear.value[e].set(n.wearBias[0],n.wearBias[1],n.scratches,o)}const di="out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",hi="precision highp float; uniform sampler2D src; in vec2 vUv; out vec4 o; void main() { o = texture(src, vUv); }";async function pi(t,e,n){const a=c=>c?n(c,!1).catch(()=>null):Promise.resolve(null),[o,s,r,i,l,f]=await Promise.all([n(t.color,!1),a(t.normalRough),a(t.sfx),a(t.spectrum),a(t.glitterNormal),n(e,!1)]);return{color:o,normalRough:s,sfx:r,spectrum:i,glitterNormal:l,scratches:f}}function wn(t,e){const n=Math.max(256,...e.map(f=>f.color.image.width||512)),a=Math.min(1024,n),o=new wo(a,a,Math.max(1,e.length)*6,{depthBuffer:!1});o.texture.generateMipmaps=!0,o.texture.minFilter=Ne,o.texture.magFilter=Le,o.texture.wrapS=o.texture.wrapT=Oe;const s=new Ie({glslVersion:Fe,vertexShader:"in vec3 position; in vec2 uv; "+di,fragmentShader:hi,uniforms:{src:{value:null}},depthTest:!1}),r=new F(new _e(2,2),s),i=new Xs(-1,1,1,-1,0,1),l=t.getRenderTarget();return e.forEach((f,c)=>{[f.color,f.normalRough,f.sfx,f.scratches,f.spectrum,f.glitterNormal].forEach((u,m)=>{u&&(u.flipY=!1,u.minFilter=u.magFilter=m===5?bo:Le,u.generateMipmaps=!1,u.needsUpdate=!0,s.uniforms.src.value=u,t.setRenderTarget(o,c*6+m),t.render(r,i))})}),t.setRenderTarget(l),s.dispose(),r.geometry.dispose(),{array:o.texture,size:a,has:e.map(f=>({normalRough:!!f.normalRough,sfx:!!f.sfx,spectrum:!!f.spectrum,glitterNormal:!!f.glitterNormal})),dispose:()=>o.dispose()}}const Uo=new Ft(new Uint8Array([255,255,255,255]),1,1);Uo.needsUpdate=!0;function gi(t,e){const n=Gn();jn(n,0,t,e,0),n.uStCount.value=1;const a=new Ue({side:zt,transparent:!0,specularIntensity:.5});a.onBeforeCompile=i=>{Object.assign(i.uniforms,n),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
        ${Un}
        StickerOut gSt;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        {
          vec3 V = normalize(vViewPosition);
          vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
          gSt = stickerEval(0, vMapUv, dx, dy, 1.0, 0.5, V, normal, stTbn(-vViewPosition, normal, vMapUv));
          normal = normalize(mix(normal, gSt.normal, gSt.alpha));
          diffuseColor = vec4(gSt.color, gSt.alpha);
          if (gSt.alpha < 0.02) discard;
        }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor = gSt.rough;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
        metalnessFactor = gSt.metal;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance += gSt.emissive * 2.5;`)},a.map=Uo;const o=new _e(1,1),s=o.getAttribute("uv");for(let i=0;i<s.count;i++)s.setY(i,1-s.getY(i));return{mesh:new F(o,a),setWear:i=>{n.uStWear.value[0].w=i}}}const vi="COUNTER-STRIKE 2",_i="MINT GRADED STICKER",en="'Inter Variable', sans-serif",fa=.82;async function xi(t,e){const n=t.image,a=document.createElement("canvas");a.width=n.width,a.height=n.height;const o=a.getContext("2d");o.drawImage(n,0,0),await Promise.all([document.fonts.load(`500 30px ${en}`),document.fonts.load(`600 20px ${en}`)]).catch(()=>[]);const s=a.width/1024;o.scale(s,s),o.globalAlpha=.85,o.textBaseline="middle",o.letterSpacing="1px";const r=(l,f,c,u,m,d,h,p,v)=>{if(!l)return;let g=f;do o.font=`${c} ${g}px ${en}`;while(o.measureText(l).width*fa>h&&--g>8);o.fillStyle=u,o.textAlign=v,o.save(),o.translate(v==="left"?m:m+h,d+p/2+1),o.scale(fa,1),o.fillText(l,0,0),o.restore()};r(vi,20,600,"#575757",25,23,465,25,"left"),r(_i,20,600,"#575757",25,23,465,25,"right"),r(e.name,30,500,"#000000",25,48,470,35,"left"),r(e.itemId,20,600,"#999999",25,85,465,25,"right");const i=new ko(a);return i.flipY=t.flipY,i.colorSpace=t.colorSpace,i.wrapS=t.wrapS,i.wrapT=t.wrapT,i.anisotropy=t.anisotropy,i}const ye=(t,e)=>t===void 0||t===""||isNaN(Number(t))?e:Number(t),ma=(t,e)=>{const n=(t??"").replace(/[[\]]/g," ").trim().split(/\s+/).filter(Boolean).map(Number);return n.length?n:e},tn={lerp:(t,e,n)=>t+(e-t)*n,frac:t=>t-Math.floor(t),pow:Math.pow,abs:Math.abs,sin:Math.sin,cos:Math.cos,min:Math.min,max:Math.max,sqrt:Math.sqrt,clamp:(t,e,n)=>Math.min(n,Math.max(e,t)),saturate:t=>Math.min(1,Math.max(0,t)),float2:(...t)=>t,float3:(...t)=>t,float4:(...t)=>t},da={x:0,y:1,z:2,w:3};function yi(t){const e=[0,0,0],n=[0,0,1];return t.replace(/\$ent_weapon_shake\.([xyzw])/g,(a,o)=>String(e[da[o]]??0)).replace(/\$ent_weapon_shake/g,`float3(${e.join(",")})`).replace(/\$bone_upvector\$\w+\.([xyzw])/g,(a,o)=>String(n[da[o]]??0)).replace(/\$bone_upvector\$\w+/g,`float3(${n.join(",")})`)}function wi(t){const e=yi(t.replace(/\\n/g,`
`)).replace(/\$KeychainSeed/gi,"S");if(e.includes("$")||/[^\w\s.,;:+\-*/%()<>=!?&|]/.test(e))return null;const a=[...new Set(e.match(/[A-Za-z_]\w*/g)??[])].filter(o=>o!=="S"&&o!=="return"&&!(o in tn));if(a.some(o=>!new RegExp(`\\b${o}\\s*=[^=]`).test(e)))return null;try{const o=new Function("S",...Object.keys(tn),`let ${a.length?a.join(","):"_"};
${e}`),s=r=>o(r,...Object.values(tn));return s(.5),s}catch{return null}}const bi={g_fContrast:1,g_fBrightness:1,g_fHueShift:0,g_fSaturation:1,g_fTextureRoughnessBrightness:1,g_fTextureRoughnessContrast:1,g_flPearlescentScale:0,g_fGlitterScale:1,g_fGlitterIntensity:0,g_fGlitterRainbowSpread:0,g_fGlitterRainbowBalance:.25,g_flUvScale1:1,g_flIridescentScale:1,g_flIridescentStrength:0,g_flIridescentHueShift:0,g_fDetailBlendFactor:0,g_nDetailBlendMode:0,g_flDetailTexCoordRotation:0,g_flLiquidLevelHeight:.5,g_flLiquidColorHueShift:0,g_flLiquidBrightness:1,g_flLiquidInnerGlow:0},ki={g_vColorTint:[1,1,1],g_vMetalnessRemapRange:[0,1],g_vDetailTexCoordScale:[1,1],g_vDetailTexCoordOffset:[0,0],g_vLiquidColor:[.5,.5,.5]},Si=`
  uniform float uOn[8]; // 0 tint mask, 1 adjustments, 2 detail, 3 sfx mask, 4 glitter, 5 iridescence, 6 liquid, 7 sticker
  uniform vec3 uTint; uniform sampler2D uTintMask;
  uniform vec4 uAdjust;      // contrast, brightness, hue (radians), saturation
  uniform vec4 uRoughAdj;    // brightness, contrast, mask by tint, metal remap min
  uniform float uMetalMax;
  uniform sampler2D uDetail; uniform vec4 uDetailXf; uniform vec4 uDetailOpt; // xf: scale xy, offset xy; opt: rotation, factor, mode, mask by tint
  uniform float uPearl;
  uniform sampler2D uGlitterN; uniform vec4 uGlitter; // scale (· uv scale), intensity, spread, balance
  uniform vec4 uIrid;        // scale, strength, hue shift
  uniform vec4 uLiquid;      // level 0–1, brightness, hue (radians), sharpness
  uniform vec2 uLiquidGlass; // fresnel glass thickness, inner glow
  uniform vec3 uLiquidColor; uniform vec3 uLiquidLevels; uniform vec4 uLiquidMisc; uniform sampler2D uLiquidMask;
  uniform int uStCount;
  varying vec3 vLocalPos;
  varying vec2 vStUv;
  float gSfx = 1.0; float gTintM = 1.0; vec3 gGlitter = vec3(0.0); float gRough = 0.5; float gMetal = 0.0;
  const vec3 CH_LW = vec3(0.2125, 0.7154, 0.0721);
  vec3 chHue(vec3 b, float ang) {
    float hi = max(b.r, max(b.g, b.b));
    float sat = hi > 0.0 ? (hi - min(b.r, min(b.g, b.b))) / hi : 0.0;
    vec3 k = vec3(0.57735026918);
    float co = cos(ang), si = sin(ang);
    vec3 rot = b * co + cross(k, b) * si + k * dot(k, b) * (1.0 - co);
    return mix(vec3(dot(b, CH_LW)), rot, pow(sat, 0.125));
  }
`;async function Pi(t,e,n){const a=t.textures,o=t.params,s=t.shader==="csgo_simple_liquid.vfx",r=M=>o[M]==="1",i=(M,R)=>M?e.load(M,R).catch(()=>null):Promise.resolve(null),[l,f,c,u,m,d,h,p]=await Promise.all([i(a.g_tColor??a.g_tColorA,!0),i(s?void 0:a.g_tMetalness,!1),i(a.g_tNormal??a.g_tNormalA,!1),i(a.g_tAmbientOcclusion,!1),i(r("F_TINT_MASK")?a.g_tTintMask:void 0,!1),i(a.g_tDetail,!0),i(r("F_GLITTER")?a.g_tGlitterNormal:void 0,!1),i(s?a.g_tLiquidMask:void 0,!1)]);h&&(h.minFilter=h.magFilter=bo,h.generateMipmaps=!1,h.needsUpdate=!0);const v=new Ue({map:l??null,roughnessMap:f??null,metalnessMap:f??null,roughness:1,metalness:f?1:0,normalMap:c??null,aoMap:u??null});s&&(v.roughness=ye(o.g_flLiquidRoughness,.3),v.metalness=0);const g={};for(const[M,R]of Object.entries(bi))g[M]=ye(o[M],R);for(const[M,R]of Object.entries(ki))g[M]=ma(o[M],R);const _=M=>Number(g[M]),x=M=>g[M],P=Gn(),S={uOn:{value:[m?1:0,r("F_ENABLE_ADJUSTMENTS")?1:0,d?1:0,r("F_ENABLE_SFX_MASK")?1:0,h?1:0,r("F_IRIDESCENCE")?1:0,s?1:0,0]},uTint:{value:new k},uTintMask:{value:m},uAdjust:{value:new B},uRoughAdj:{value:new B},uMetalMax:{value:1},uDetail:{value:d},uDetailXf:{value:new B},uDetailOpt:{value:new B},uPearl:{value:0},uGlitterN:{value:h},uGlitter:{value:new B},uIrid:{value:new B},uLiquid:{value:new B},uLiquidColor:{value:new k},uLiquidLevels:{value:new k(...ma(o.g_vLiquidLevelUpwardsMinMidMax,[-1,0,1]).slice(0,3))},uLiquidMisc:{value:new B(ye(o.g_flBrightenEmptyArea,0),ye(o.g_flMaskMinimum,0),ye(o.g_flMaskMaximum,1),n?.[2]??0)},uLiquidGlass:{value:new H(ye(o.g_flFresnelGlassThickness,.2),0)},uLiquidMask:{value:p??e.blank},...P},w=()=>{const M=x("g_vColorTint");S.uTint.value.set(M[0],M[1],M[2]),S.uAdjust.value.set(_("g_fContrast"),_("g_fBrightness"),G.degToRad(_("g_fHueShift")),_("g_fSaturation"));const R=x("g_vMetalnessRemapRange");S.uRoughAdj.value.set(_("g_fTextureRoughnessBrightness"),_("g_fTextureRoughnessContrast"),r("g_bMaskRoughnessAdjustmentsByTintMask")?1:0,R[0]),S.uMetalMax.value=R[1]??1;const z=x("g_vDetailTexCoordScale"),X=x("g_vDetailTexCoordOffset");S.uDetailXf.value.set(z[0]??1,z[1]??z[0]??1,X[0]??0,X[1]??0),S.uDetailOpt.value.set(G.degToRad(_("g_flDetailTexCoordRotation")),_("g_fDetailBlendFactor"),_("g_nDetailBlendMode"),r("g_bMaskDetailTextureByTintMask")?1:0),S.uPearl.value=_("g_flPearlescentScale"),S.uGlitter.value.set(_("g_fGlitterScale")*_("g_flUvScale1"),_("g_fGlitterIntensity"),_("g_fGlitterRainbowSpread"),_("g_fGlitterRainbowBalance")),S.uIrid.value.set(_("g_flIridescentScale"),_("g_flIridescentStrength"),_("g_flIridescentHueShift"),0),S.uLiquid.value.set(_("g_flLiquidLevelHeight"),_("g_flLiquidBrightness"),G.degToRad(_("g_flLiquidColorHueShift")),ye(o.g_flLiquidSharpness,100)),S.uLiquidGlass.value.y=_("g_flLiquidInnerGlow");const U=new fe().setRGB(...x("g_vLiquidColor").slice(0,3),ue);S.uLiquidColor.value.set(U.r,U.g,U.b)};w(),v.onBeforeCompile=M=>{Object.assign(M.uniforms,S),M.vertexShader=M.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vLocalPos;
attribute vec2 uvSticker;
varying vec2 vStUv;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vLocalPos = position;
vStUv = uvSticker;`),M.fragmentShader=M.fragmentShader.replace("#include <common>",`#include <common>
        ${Si}
        ${Un}`).replace("#include <map_fragment>",`#include <map_fragment>
        {
          vec3 c = diffuseColor.rgb;
          gTintM = uOn[0] > 0.5 ? texture2D(uTintMask, vMapUv).r : 1.0;
          c = mix(c, c * uTint, gTintM);
          if (uOn[2] > 0.5) {
            vec2 duv = vMapUv - 0.5;
            float dc = cos(uDetailOpt.x), ds = sin(uDetailOpt.x);
            duv = vec2(duv.x * dc - duv.y * ds, duv.x * ds + duv.y * dc) + 0.5;
            vec3 d = texture2D(uDetail, duv * uDetailXf.xy + uDetailXf.zw).rgb;
            float amt = uDetailOpt.y * (uDetailOpt.w > 0.5 ? gTintM : 1.0);
            c = uDetailOpt.z > 0.5 ? mix(c, d, amt) : mix(c, c * d, amt);
          }
          if (uOn[1] > 0.5) {
            vec3 b = clamp(mix(vec3(0.5), c, uAdjust.x) * uAdjust.y, 0.0, 1.0);
            vec3 h = chHue(b, uAdjust.z);
            c = mix(c, clamp(mix(vec3(dot(h, CH_LW)), h, uAdjust.w), 0.0, 1.0), gTintM);
          }
          if (uOn[6] > 0.5) {
            /**
             * csgo_simple_liquid at rest (decompiled, combo S_USE_TEST_VALUES): the level is a height above the
             * liquid_surface bone (inches; the Upwards min / mid / max by g_flLiquidLevelHeight), the mask says where
             * liquid can be. The color texture is tinted by the hue-shifted liquid color where it is, glows a little
             * from inside, darkens toward the glass's rim, and is brightened where the vessel is empty.
             */
            float L = uLiquid.x;
            float above = mix(mix(uLiquidLevels.x, uLiquidLevels.y, clamp(L * 2.0, 0.0, 1.0)), uLiquidLevels.z, clamp((L - 0.5) * 2.0, 0.0, 1.0));
            float mask = clamp((texture2D(uLiquidMask, vMapUv).r - uLiquidMisc.y) / (uLiquidMisc.z + 0.001), 0.0, 1.0);
            float depth = vLocalPos.y / 0.0254 - (uLiquidMisc.w + above);
            float liquid = 1.0 - clamp(depth * uLiquid.w * mask * 0.25, 0.0, 1.0);
            float wet = clamp(liquid * mask, 0.0, 1.0);
            float ndv = abs(dot(normalize(vNormal), normalize(vViewPosition)));
            float rim = clamp(2.0 * ((1.0 - ndv) - uLiquidGlass.x), 0.0, 1.0);
            vec3 lc = chHue(uLiquidColor * uLiquid.y, uLiquid.z);
            c *= mix(vec3(1.0), vec3(0.2), rim * mask);
            c *= mix(vec3(1.0), lc, wet);
            c += lc * uLiquid.y * pow(ndv, 3.0) * wet * uLiquidGlass.y;
            c *= 1.0 + uLiquidMisc.x * mask * (1.0 - liquid);
          }
          diffuseColor.rgb = c;
        }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        #ifdef USE_ROUGHNESSMAP
        {
          vec4 rm = texture2D(roughnessMap, vRoughnessMapUv);
          float m = uRoughAdj.z > 0.5 ? gTintM : 1.0;
          float con = mix(1.0, uRoughAdj.y, m), bri = mix(1.0, uRoughAdj.x, m);
          roughnessFactor = clamp(((rm.r - 0.5) * con + 0.5) * bri, 0.0, 1.0);
          gSfx = uOn[3] > 0.5 ? rm.b : 1.0;
        }
        #endif
        gRough = roughnessFactor;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
        #ifdef USE_METALNESSMAP
          metalnessFactor = mix(uRoughAdj.w, uMetalMax, texture2D(metalnessMap, vMetalnessMapUv).g);
        #endif
        gMetal = metalnessFactor;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        {
          vec3 V = normalize(vViewPosition);
          if (uPearl != 0.0) {
            // pearlescence: a hue rotation by scale · (1 − N·V) · sfx mask
            diffuseColor.rgb = chHue(diffuseColor.rgb, uPearl * (1.0 - dot(V, normal)) * gSfx);
          }
          float gAmt = gSfx * min(1.0, uGlitter.y);
          if (uOn[4] > 0.5 && gAmt > 0.0) {
            // glitter: point-sampled glitter normals tilt the normal; sin(reflect(V, N')·k) rainbow sparkles
            vec4 gs = texelFetch(uGlitterN, ivec2(fract(vMapUv * 1.75 * uGlitter.x) * vec2(textureSize(uGlitterN, 0))), 0);
            vec3 gn = normalize(gs.xyz * 2.0 - 1.0); vec3 tilt = gn * gn.z;
            vec3 np = normal;
            #ifdef USE_NORMALMAP_TANGENTSPACE
              np = normalize(normal + tbn * vec3(tilt.xy, 0.0));
            #endif
            vec3 sp = sin(reflect(V, np) * mix(12.0, 5.6, uGlitter.z));
            float th = mix(0.99, 0.8, uGlitter.z), inv = 1.0 / (1.0 - th);
            vec3 hi = max(vec3(0.0), sp - th) * inv, lo = max(vec3(0.0), -sp - th) * inv;
            vec3 cc = vec3(pow(dot(clamp(-sp, 0.0, 1.0), CH_LW), 4.0)) + vec3(dot(clamp(0.15 - sp, 0.0, 1.0), CH_LW) * max(0.0, uGlitter.w))
              + (hi + pow(hi.yzx + lo * max(0.0, -uGlitter.w), vec3(4.0 - 3.5 * max(0.0, uGlitter.z)))) * 4.0 * max(0.0, 1.0 - uGlitter.w);
            gGlitter = (cc * 0.05 + cc * normalize(max(vec3(0.0003), diffuseColor.rgb)) * 1.06 * 0.95) * gs.a * max(0.0, dot(V, normal)) * uGlitter.y * gSfx;
            float k = gAmt * gs.a * abs(1.0 - tilt.z);
            diffuseColor.rgb *= mix(1.0 + k * 2.5, 1.0, smoothstep(0.0, 0.8, dot(diffuseColor.rgb, CH_LW)));
            roughnessFactor *= 1.0 - k * 0.25;
            metalnessFactor = max(metalnessFactor, k * 0.5 * gAmt);
          }
          vec2 csDx = dFdx(vStUv), csDy = dFdy(vStUv);
          vec3 cpDx = dFdx(-vViewPosition), cpDy = dFdy(-vViewPosition);
          if (uOn[7] > 0.5 && uStCount > 0 && all(greaterThanEqual(vStUv, vec2(0.0))) && all(lessThanEqual(vStUv, vec2(1.0)))) {
            // the sticker slab's sticker, through the model's second UV set (the sticker's)
            StickerOut so = stickerEval(0, vStUv, csDx, csDy, 1.0, 0.5, V, normal, stTbnD(cpDx, cpDy, csDx, csDy, normal));
            normal = normalize(mix(normal, so.normal, so.alpha));
            diffuseColor.rgb = mix(diffuseColor.rgb, so.color, so.alpha);
            roughnessFactor = mix(roughnessFactor, so.rough, so.alpha);
            metalnessFactor = mix(metalnessFactor, so.metal, so.alpha);
            gGlitter += so.emissive * so.alpha * 3.1;
          }
        }`).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
        if (uOn[5] > 0.5 && uIrid.y != 0.0) {
          // iridescence: a hue wheel by the view angle replaces the specular color (× strength · sfx mask)
          vec3 V = normalize(vViewPosition);
          float h = fract((dot(V, normalize(vNormal)) + dot(V, vec3(0.0, 0.0, -1.0))) * uIrid.x + uIrid.z) * 6.0;
          float sec = floor(h), f = h - sec, g = 1.0 - f;
          vec3 hue = sec == 0.0 ? vec3(1.0, f, 0.0) : sec == 1.0 ? vec3(g, 1.0, 0.0) : sec == 2.0 ? vec3(0.0, 1.0, f)
            : sec == 3.0 ? vec3(0.0, g, 1.0) : sec == 4.0 ? vec3(f, 0.0, 1.0) : vec3(1.0, 0.0, g);
          vec3 s0 = material.specularColor;
          float l = dot(s0, CH_LW);
          vec3 hn = normalize(max(hue, vec3(0.001)));
          vec3 irid = hn * min(l / dot(hn, CH_LW), 3.0 * l * max(hue.r, max(hue.g, hue.b)));
          material.specularColor = clamp(mix(s0, irid, uIrid.y * gSfx), 0.0, 1.0);
        }`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance += gGlitter * 0.8;`)};const E=Object.entries(t.dynamic??{}).filter(([M])=>M in g).map(([M,R])=>[M,wi(R)]).filter(M=>!!M[1]),L=M=>{if(!E.length)return;const R=Math.max(0,Math.min(nt,M))/nt;for(const[z,X]of E){const U=X(R);g[z]=Array.isArray(g[z])?Array.isArray(U)?U:[U,U]:Array.isArray(U)?U[0]:U}w()},T=M=>{const R=M.geometry;R.getAttribute("uvSticker")||R.setAttribute("uvSticker",R.getAttribute("uv1")??R.getAttribute("uv")??new Vs(new Float32Array(R.getAttribute("position").count*2),2))},D=r("F_STICKERS")?M=>{S.uOn.value[7]=M?1:0,S.uStCount.value=M?1:0,M&&jn(S,0,M.def,M.textures,0)}:void 0;let C=null,A=0;const I=r("F_STICKERS")&&l?async M=>{const R=++A,z=M?await xi(l,M):null;if(R!==A){z?.dispose();return}C?.dispose(),C=z,v.map=z??l}:void 0;return{material:v,setSeed:L,attach:T,setSticker:D,setLabel:I}}const nn=new Map;function Mi(t){let e=nn.get(t);return e||(e=fetch(t+V+"pet_hats.json").then(n=>n.json()),e.catch(()=>nn.delete(t)),nn.set(t,e)),e}const Ci=vo("group/toggle inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap transition-all outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-muted data-[state=on]:bg-muted dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",{variants:{variant:{default:"bg-transparent",outline:"border border-input bg-transparent hover:bg-muted"},size:{default:"h-8 min-w-8 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",sm:"h-7 min-w-7 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",lg:"h-9 min-w-9 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2"}},defaultVariants:{variant:"default",size:"default"}}),Go=b.createContext({size:"default",variant:"default",spacing:2,orientation:"horizontal"});function Ri({className:t,variant:e,size:n,spacing:a=2,orientation:o="horizontal",children:s,...r}){return y.jsx(Us,{"data-slot":"toggle-group","data-variant":e,"data-size":n,"data-spacing":a,"data-orientation":o,style:{"--gap":a},className:q("group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-vertical:flex-col data-vertical:items-stretch",t),...r,children:y.jsx(Go.Provider,{value:{variant:e,size:n,spacing:a,orientation:o},children:s})})}function Ti({className:t,children:e,variant:n="default",size:a="default",...o}){const s=b.useContext(Go);return y.jsx(Gs,{"data-slot":"toggle-group-item","data-variant":s.variant||n,"data-size":s.size||a,"data-spacing":s.spacing,className:q("shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-l-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-r-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t",Ci({variant:s.variant||n,size:s.size||a}),t),...o,children:e})}function vt({options:t,value:e,onChange:n,label:a,size:o="default",className:s}){const r=o==="pill",i=t.findIndex(f=>f.value===e),l=f=>{const c=t.find(u=>String(u.value)===f[0]);c?n(c.value):r&&t.length&&n(t[(i+1)%t.length].value)};return y.jsx(Ri,{"aria-label":a,spacing:.5,value:e===null?[]:[String(e)],onValueChange:l,className:q("w-full p-0.5",r?"pointer-events-auto h-9 w-auto shrink-0 bg-shade/30":"bg-shade/25",s),children:t.map(f=>y.jsx(Ti,{value:String(f.value),className:q("rounded-md font-medium text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-ink/12 aria-pressed:text-foreground",r?"h-full px-3 text-[12.5px]":"h-7 min-w-0 flex-1 px-2.5 text-[12px]"),children:f.label},f.value))})}function it({label:t,children:e}){return y.jsxs("div",{className:"flex flex-col gap-2",children:[y.jsx("span",{className:"text-[11.5px] font-medium text-muted-foreground",children:t}),e]})}const Di=["16:9","1:1","9:16"],Ai=[{value:1080,label:"1080p"},{value:1440,label:"2K"},{value:2160,label:"4K"}],Ei=[{value:"png",label:"PNG"},{value:"jpeg",label:"JPG"},{value:"webp",label:"WebP"}],Mt=[{id:"rarity",label:"Rarity",from:"#111110",to:""},{id:"midnight",label:"Midnight",from:"#0f0c29",to:"#302b63"},{id:"aurora",label:"Aurora",from:"#0f2027",to:"#2c7a7b"},{id:"ember",label:"Ember",from:"#1a0a0a",to:"#9a2c1f"},{id:"violet",label:"Violet",from:"#140a26",to:"#6d34c9"},{id:"gold",label:"Gold",from:"#16110a",to:"#a8741a"},{id:"mono",label:"Mono",from:"#09090b",to:"#3f3f46"},{id:"custom",label:"Custom",from:"",to:""},{id:"transparent",label:"None",from:"",to:""}],Li={background:"rarity",from:"#111110",to:"#494844",angle:135,aspect:"16:9",quality:1080,format:"png",show:{details:!0,attachments:!0,qr:!0}},ha="chainskins.net",re='"Geist Variable", "Geist", system-ui, sans-serif',Ii='ui-monospace, "SF Mono", Menlo, monospace';function Ct(t,e){const n=Math.round(e*16/9);return t==="16:9"?[n,e]:t==="9:16"?[e,n]:[e,e]}const Fi=(t,e)=>Math.round(Math.max(...Ct(t,e))*.75);function zi(t,e){if(t.background==="transparent")return null;if(t.background==="custom")return[t.from,t.to];if(t.background==="rarity")return["#111110",Bi(e,"#111110",.55)];const n=Mt.find(a=>a.id===t.background)??Mt[1];return[n.from,n.to]}function Bi(t,e,n){const a=r=>{const i=parseInt(r.replace("#","").padEnd(6,"0").slice(0,6),16);return[i>>16,i>>8&255,i&255]},[o,s]=[a(t),a(e)];return"#"+o.map((r,i)=>Math.round(r+(s[i]-r)*n).toString(16).padStart(2,"0")).join("")}const Ni=t=>new Promise(e=>{const n=new Image;n.crossOrigin="anonymous",n.onload=()=>e(n),n.onerror=()=>e(null),n.src=t});function _t(t,e,n,a,o,s){t.beginPath(),t.roundRect(e,n,a,o,s)}function pa(t,e,n,a,o){let s=e;for(;s.length>1&&t.measureText(s).width>o;)s=s.slice(0,-2)+"…";return t.fillText(s,n,a),t.measureText(s).width}function Oi(t,e,n,a){const o=[];let s="";for(const r of e.split(" ")){const i=s?`${s} ${r}`:r;t.measureText(i).width<=n||!s?s=i:(o.push(s),s=r)}if(s&&o.push(s),o.length>a){const r=o.slice(0,a);for(r[a-1]=o.slice(a-1).join(" ");r[a-1].length>1&&t.measureText(r[a-1]+"…").width>n;)r[a-1]=r[a-1].slice(0,-1);return r[a-1]+="…",r}return o}function Ui(t,e,n,a,o){const s=ws(0,"M");s.addData(e),s.make();const r=s.getModuleCount(),i=2,l=o/(r+i*2);t.fillStyle="#ffffff",_t(t,n,a,o,o,o*.08),t.fill(),t.fillStyle="#111110";for(let f=0;f<r;f++)for(let c=0;c<r;c++)s.isDark(f,c)&&t.fillRect(n+(c+i)*l,a+(f+i)*l,Math.ceil(l),Math.ceil(l))}function Gi(t,e,n,a,o,s,r){const i=Math.min(o/e.width,s/e.height),l=e.width*i,f=e.height*i;t.save(),t.shadowColor="rgba(0,0,0,0.55)",t.shadowBlur=40*r,t.shadowOffsetY=18*r,t.drawImage(e,n+(o-l)/2,a+(s-f)/2,l,f),t.restore()}async function ga(t,e,n,a,o=1){const[s,r]=Ct(n.aspect,n.quality),i=Math.round(s*o),l=Math.round(r*o),f=document.createElement("canvas");f.width=i,f.height=l;const c=f.getContext("2d"),u=Math.min(i,l)/1080,m=i>l;await Promise.all([document.fonts.load(`600 40px ${re}`),document.fonts.load(`400 40px ${re}`)]).catch(()=>{});const d=n.show.attachments?[...e.stickers.map(C=>({...C,pattern:null})),...e.charm?[e.charm]:[]]:[],h=await Promise.all(d.map(C=>C.image?Ni(C.image):Promise.resolve(null))),p=zi(n,e.color);if(p){const C=(n.background==="custom"?n.angle:135)*Math.PI/180,A=Math.hypot(i,l)/2,I=c.createLinearGradient(i/2-Math.cos(C)*A,l/2-Math.sin(C)*A,i/2+Math.cos(C)*A,l/2+Math.sin(C)*A);I.addColorStop(0,p[0]),I.addColorStop(1,p[1]),c.fillStyle=I,c.fillRect(0,0,i,l)}const v=72*u,g=n.show.qr?(m?170:150)*u:0,_=d.length?Math.min(130*u,((m?600*u:i-2*v-(g?g+40*u:0))-(d.length-1)*16*u)/d.length):0,x=n.show.details&&(e.facts.length>0||!!e.float),P=x?90*u+(e.float?102*u:0):0;let S,w,E=0,L=0;if(m){const C=600*u;w={x:i-v-C,y:v,w:C,h:l-2*v},S={x:v,y:v,w:w.x-2*v,h:l-2*v}}else{w={x:v,y:v,w:i-2*v,h:l-2*v};const C=Math.max(g,_?_+32*u:0);E=l-v-C,L=E-(C?40*u:0)-P;const A=250*u;S={x:v,y:v+A,w:i-2*v,h:Math.max(L-30*u-(v+A),160*u)}}if(p){const C=S.x+S.w/2,A=S.y+S.h/2,I=c.createRadialGradient(C,A,0,C,A,Math.max(S.w,S.h)*.6);I.addColorStop(0,e.color+"55"),I.addColorStop(1,e.color+"00"),c.fillStyle=I,c.fillRect(0,0,i,l)}Gi(c,t,S.x,S.y,S.w,S.h,u),c.textBaseline="alphabetic";let T=w.y;const D=w.x;e.over&&(c.font=`600 ${26*u}px ${re}`,c.fillStyle=e.color,c.letterSpacing=`${4*u}px`,T+=26*u,pa(c,e.over.toUpperCase(),D,T,m?w.w:w.w-300*u),c.letterSpacing="0px"),c.font=`600 ${(m?66:72)*u}px ${re}`,c.fillStyle="#ffffff";for(const C of Oi(c,e.title,w.w,2))T+=(m?76:82)*u,c.fillText(C,D,T);if(e.rarity){T+=24*u,c.font=`700 ${22*u}px ${re}`;const C=e.rarity.toUpperCase(),A=c.measureText(C).width;c.fillStyle=e.color+"30",_t(c,D,T,A+28*u,44*u,10*u),c.fill(),c.fillStyle=e.color,c.fillText(C,D+14*u,T+30*u),T+=44*u}if(T=m?T+56*u:L,x){let C=D;for(const A of e.facts){c.font=`600 ${20*u}px ${re}`,c.fillStyle="rgba(255,255,255,0.55)",c.letterSpacing=`${2*u}px`,c.fillText(A.label.toUpperCase(),C,T+20*u),c.letterSpacing="0px",c.font=`600 ${36*u}px ${re}`,c.fillStyle=A.color??"#ffffff";const I=c.measureText(A.value).width;c.fillText(A.value,C,T+64*u),C+=Math.max(I,120*u)+48*u}if(T+=90*u,e.float){c.font=`600 ${20*u}px ${re}`,c.fillStyle="rgba(255,255,255,0.55)",c.letterSpacing=`${2*u}px`,c.fillText("FLOAT",D,T+20*u),c.letterSpacing="0px",c.font=`500 ${30*u}px ${Ii}`,c.fillStyle="#ffffff";const A=e.float.value.toFixed(10).replace(/0+$/,"").replace(/\.$/,".0");c.textAlign="right",c.fillText(A,D+w.w,T+22*u),c.textAlign="left";const I=T+40*u,M=12*u,R=[[0,.07,"#34d399"],[.07,.15,"#a3e635"],[.15,.38,"#facc15"],[.38,.45,"#fb923c"],[.45,1,"#f87171"]];c.save(),_t(c,D,I,w.w,M,M/2),c.clip();for(const[X,U,te]of R)c.fillStyle=te+"cc",c.fillRect(D+X*w.w,I,(U-X)*w.w,M);c.restore();const z=D+e.float.value*w.w;c.fillStyle="#ffffff",c.beginPath(),c.moveTo(z,I-4*u),c.lineTo(z-10*u,I-18*u),c.lineTo(z+10*u,I-18*u),c.closePath(),c.fill(),T=I+M+50*u}}if(m||(T=E),d.forEach((C,A)=>{const I=D+A*(_+16*u);c.fillStyle="rgba(255,255,255,0.07)",_t(c,I,T,_,_,18*u),c.fill();const M=h[A];if(M){const z=Math.min(_*.82/M.width,_*.82/M.height);c.drawImage(M,I+(_-M.width*z)/2,T+(_-M.height*z)/2,M.width*z,M.height*z)}c.font=`500 ${17*u}px ${re}`,c.fillStyle="rgba(255,255,255,0.75)";const R=C.name.replace(/^(Sticker|Charm) \| /,"");pa(c,C.pattern!==null&&C.pattern!==void 0?`${R} #${C.pattern}`:R,I,T+_+26*u,_)}),g&&Ui(c,a,i-v-g,l-v-g,g),c.textAlign="right",c.font=`700 ${(m?38:30)*u}px ${re}`,c.fillStyle="#ffffff",m){const C=g?i-v-g-28*u:i-v;c.fillText(ha,C,l-v-(g?60:30)*u),g&&(c.font=`500 ${20*u}px ${re}`,c.fillStyle="rgba(255,255,255,0.6)",c.fillText("Scan to open it in 3D",C,l-v-26*u))}else c.fillText(ha,i-v,v+26*u);return c.textAlign="left",f}function va(t,e){let n=t;if(e==="jpeg"){n=document.createElement("canvas"),n.width=t.width,n.height=t.height;const a=n.getContext("2d");a.fillStyle="#111110",a.fillRect(0,0,t.width,t.height),a.drawImage(t,0,0)}return new Promise((a,o)=>n.toBlob(s=>s?a(s):o(new Error("Could not encode the image.")),`image/${e}`,.95))}const ji=(t,e,n)=>{if(t==="transparent")return"repeating-conic-gradient(#3f3f46 0 25%, #18181b 0 50%) 50% / 12px 12px";if(t==="custom")return`linear-gradient(${e.angle+90}deg, ${e.from}, ${e.to})`;if(t==="rarity")return`linear-gradient(135deg, #111110, ${n})`;const a=Mt.find(o=>o.id===t);return`linear-gradient(135deg, ${a.from}, ${a.to})`};function Wi({style:t,rarityColor:e,onChange:n}){const a=(o,s)=>n({show:{...t.show,[o]:s}});return y.jsxs("div",{className:"flex flex-col gap-4",children:[y.jsxs(it,{label:"Background",children:[y.jsx("div",{className:"grid grid-cols-5 gap-1.5",children:Mt.map(o=>y.jsxs("button",{type:"button",title:o.label,"aria-pressed":t.background===o.id,onClick:()=>n({background:o.id,...o.id==="transparent"&&t.format==="jpeg"?{format:"png"}:{}}),className:q("flex flex-col items-center gap-1 rounded-lg border p-1 text-[10.5px] font-medium transition-colors",t.background===o.id?"border-foreground/50 bg-ink/10 text-foreground":"border-border text-muted-foreground hover:bg-ink/5 hover:text-foreground"),children:[y.jsx("span",{className:"h-7 w-full rounded-lg ring-1 ring-shade/40",style:{background:ji(o.id,t,e)}}),o.label]},o.id))}),t.background==="custom"&&y.jsxs("div",{className:"mt-2 flex flex-col gap-2",children:[y.jsx("div",{className:"flex gap-3",children:["from","to"].map(o=>y.jsxs("label",{className:"flex items-center gap-1.5 text-[11px] text-foreground/80",children:[y.jsx("input",{type:"color",value:t[o],onChange:s=>n({[o]:s.target.value}),className:"size-7 cursor-pointer rounded-md border border-ink/15 bg-transparent p-0"}),o==="from"?"From":"To"]},o))}),y.jsx(ui,{label:"Angle",value:t.angle,min:0,max:360,step:1,format:o=>`${Math.round(o)}°`,onChange:o=>n({angle:o})})]})]}),y.jsx(it,{label:"Shape",children:y.jsx(vt,{options:Di.map(o=>({value:o,label:o})),value:t.aspect,onChange:o=>n({aspect:o})})}),y.jsx(it,{label:"Quality",children:y.jsx(vt,{options:Ai,value:t.quality,onChange:o=>n({quality:o})})}),y.jsx(it,{label:"Format",children:y.jsx(vt,{options:Ei.filter(o=>o.value!=="jpeg"||t.background!=="transparent"),value:t.format,onChange:o=>n({format:o})})}),y.jsxs("div",{className:"flex flex-col gap-2.5",children:[y.jsx(Vt,{checked:t.show.details,label:"Float, wear and pattern",onChange:o=>a("details",o)}),y.jsx(Vt,{checked:t.show.attachments,label:"Stickers and charm",onChange:o=>a("attachments",o)}),y.jsx(Vt,{checked:t.show.qr,label:"QR code of the link",onChange:o=>a("qr",o)})]})]})}const $i=900;function Xi({card:t,link:e,renderItem:n}){const[a,o]=Do("share-image",Li),[s,r]=b.useState(null),[i,l]=b.useState(null),[f,c]=b.useState(!1),[u,m]=b.useState(""),d=b.useRef(null);b.useEffect(()=>{let x=!0;d.current??=n(1400);const P=d.current;if(!P)return;const[S,w]=Ct(a.aspect,a.quality);return ga(P,t,a,e,$i/Math.max(S,w)).then(E=>{x&&r(E.toDataURL("image/png"))}),()=>{x=!1}},[t,e,a,n]);const h=async()=>{const x=n(Fi(a.aspect,a.quality));if(!x)throw new Error("The viewer isn’t ready.");return ga(x,t,a,e)},p=async()=>{l("download"),m("");try{const x=await va(await h(),a.format),P=document.createElement("a");P.href=URL.createObjectURL(x),P.download=`${[t.over,t.title].filter(Boolean).join(" ").replace(/[^\w-]+/g,"-").replace(/^-|-$/g,"").toLowerCase()||"skin"}-${a.quality}p.${a.format==="jpeg"?"jpg":a.format}`,P.click(),setTimeout(()=>URL.revokeObjectURL(P.href),1e4)}catch(x){m(x.message)}finally{l(null)}},v=async()=>{l("copy"),m("");try{const x=await va(await h(),"png");await navigator.clipboard.write([new ClipboardItem({"image/png":x})]),c(!0),setTimeout(()=>c(!1),1600)}catch{m("Could not copy the image here. Download it instead.")}finally{l(null)}},[g,_]=Ct(a.aspect,a.quality);return y.jsxs("div",{className:"flex min-h-0 flex-col gap-5 md:flex-row",children:[y.jsxs("div",{className:"flex min-w-0 flex-1 flex-col gap-3",children:[y.jsx("div",{className:"grid min-h-60 flex-1 place-items-center rounded-2xl bg-[repeating-conic-gradient(#27272a_0_25%,#18181b_0_50%)] bg-[length:16px_16px] p-3",children:s?y.jsx("img",{src:s,alt:"Share image preview",className:"max-h-[52vh] max-w-full rounded-lg shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)]"}):y.jsx(pt,{})}),y.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[y.jsxs("span",{className:"mr-auto text-[11.5px] tabular-nums text-muted-foreground",children:[g," × ",_," · ",a.format.toUpperCase()]}),y.jsxs(wt,{variant:"outline",disabled:!!i,onClick:v,children:[i==="copy"?y.jsx(pt,{className:"size-3.5"}):f?y.jsx(xo,{}):y.jsx(yo,{})," ",f?"Copied":"Copy"]}),y.jsxs(wt,{disabled:!!i,onClick:p,children:[i==="download"?y.jsx(pt,{className:"size-3.5"}):y.jsx(bs,{})," Download"]})]}),u&&y.jsx(Eo,{tone:"error",children:u})]}),y.jsx("div",{className:"w-full shrink-0 overflow-y-auto md:w-72",children:y.jsx(Wi,{style:a,rarityColor:t.color,onChange:o})})]})}function Vi({link:t}){const[e,n]=b.useState(!1),a=async()=>{try{await navigator.clipboard.writeText(t.url),n(!0),setTimeout(()=>n(!1),1600)}catch{}};return y.jsxs("div",{className:"flex flex-col gap-3",children:[y.jsxs("div",{className:"flex gap-2",children:[y.jsx("input",{readOnly:!0,value:t.url,onFocus:o=>o.target.select(),spellCheck:!1,className:"h-10 min-w-0 flex-1 rounded-lg border border-border bg-shade/25 px-3 font-mono text-[13px] outline-none transition-colors focus:border-ink/25"}),y.jsx(wt,{className:"h-10 px-4",onClick:a,children:e?y.jsxs(y.Fragment,{children:[y.jsx(xo,{})," Copied"]}):y.jsxs(y.Fragment,{children:[y.jsx(yo,{})," Copy"]})})]}),y.jsx("p",{className:"text-[11.5px] text-muted-foreground",children:t.short?"Everything is packed in the link itself: it keeps working, nothing is stored anywhere.":"This view has something the short link can’t hold yet, so this is the full link."})]})}function qi({share:t,onClose:e}){const[n,a]=b.useState("link");return y.jsx(Wr,{open:t!==null,onOpenChange:o=>{o||e()},children:y.jsxs(Vr,{showCloseButton:!1,className:q("flex max-h-[92vh] flex-col gap-0 overflow-hidden rounded-2xl p-0",n==="image"?"sm:max-w-250":"sm:max-w-140"),children:[y.jsx(ai,{icon:n==="image"?ks:Ss,title:"Share",description:"A link to this view, or an image of it.",onClose:e}),y.jsxs("div",{className:"flex min-h-0 flex-col gap-4 overflow-y-auto p-5",children:[y.jsx(vt,{options:[{value:"link",label:"Link"},{value:"image",label:"Image"}],value:n,onChange:a,className:"max-w-60"}),t&&(n==="link"?y.jsx(Vi,{link:t.link}):y.jsx(Xi,{card:t.card,link:t.link.url,renderItem:t.renderItem}))]})]})})}function Hi(){return y.jsxs("div",{"aria-hidden":!0,className:"pointer-events-none absolute inset-0 overflow-hidden",children:[y.jsx("div",{className:"absolute inset-0",style:{background:"radial-gradient(ellipse 80% 70% at 50% 35%, color-mix(in oklab, var(--sand-5) 70%, transparent), transparent 75%)"}}),y.jsx("div",{className:"absolute -inset-x-1/2 bottom-0 h-[58%] origin-bottom",style:{transform:"perspective(520px) rotateX(64deg)",backgroundImage:"linear-gradient(color-mix(in oklab, var(--ink) 7%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--ink) 7%, transparent) 1px, transparent 1px)",backgroundSize:"56px 56px",maskImage:"linear-gradient(to top, black 5%, transparent 80%)"}})]})}const Ki=[];function Yi(t,e,n,a,o,s){const r=a==="ready",i=o&&r&&!!t?.canInspect,l=e.kind==="skin"&&n?.style==="glove",f=r&&(o&&!!t?.canInspectGloves||l),c=o&&r&&t?t.attacks:Ki,u=b.useCallback(p=>{t?.attack(p)},[t]),m=b.useCallback(()=>t?.inspect(),[t]),d=b.useCallback(()=>{l?t?.lookAtGloves(s??void 0):t?.inspectGloves()},[l,t,s]);la("f",i,m),la("g",f,d);const h=c.length>0;return b.useEffect(()=>{if(!h||!t)return;const p=g=>{g.key!==" "||g.ctrlKey||g.metaKey||g.altKey||No(g)||Oo(g)||(g.preventDefault(),g.repeat||t.startFire())},v=g=>{g.key===" "&&t.stopFire()};return window.addEventListener("keydown",p),window.addEventListener("keyup",v),()=>{window.removeEventListener("keydown",p),window.removeEventListener("keyup",v),t.stopFire()}},[h,t]),{canInspect:i,inspect:m,canInspectGloves:f,inspectGloves:d,attacks:c,attack:u}}const Qi=(()=>{const t=new Uint32Array(256);for(let e=0;e<256;e++){let n=e;for(let a=0;a<8;a++)n=n&1?3988292384^n>>>1:n>>>1;t[e]=n>>>0}return t})();function Zi(t){let e=4294967295;for(const n of t)e=Qi[(e^n)&255]^e>>>8;return(e^4294967295)>>>0}function Ji(t,e){const n=i=>Uint8Array.from(i,l=>l.charCodeAt(0)<256?l.charCodeAt(0):63),a=n(t),o=n(e),s=new Uint8Array(12+a.length+1+o.length),r=new DataView(s.buffer);return r.setUint32(0,a.length+1+o.length),s.set([116,69,88,116],4),s.set(a,8),s.set(o,9+a.length),r.setUint32(s.length-4,Zi(s.subarray(4,s.length-4))),s}function el(t,e){const n="data:image/png;base64,";if(!t.startsWith(n))return t;try{const a=Uint8Array.from(atob(t.slice(n.length)),f=>f.charCodeAt(0)),o=33,s=Object.entries(e).map(([f,c])=>Ji(f,c)),r=new Uint8Array(a.length+s.reduce((f,c)=>f+c.length,0));r.set(a.subarray(0,o),0);let i=o;for(const f of s)r.set(f,i),i+=f.length;r.set(a.subarray(o),i);let l="";for(let f=0;f<r.length;f+=32768)l+=String.fromCharCode(...r.subarray(f,f+32768));return n+btoa(l)}catch{return t}}const an="chainskins.net",tl="/logo/favicon.svg",_a=t=>new Promise(e=>{const n=new Image;n.onload=()=>e(n),n.onerror=()=>e(null),n.src=t});async function nl(t,e){const[n,a]=await Promise.all([_a(t),_a(tl)]);if(!n)return t;const o=document.createElement("canvas");o.width=n.width,o.height=n.height;const s=o.getContext("2d");if(!s)return t;s.drawImage(n,0,0);const r=Math.max(12,Math.round(Math.min(n.width,n.height)/42)),i=Math.round(r*.7),l=Math.round(r*1.4);s.font=`600 ${r}px system-ui, -apple-system, "Segoe UI", sans-serif`;const f=s.measureText(an).width,c=Math.round(r*1.2),u=Math.round(r*1.2),m=i+l+i*.8+f+i*1.2,d=l+i*1.2;return s.fillStyle="rgba(17, 17, 16, 0.55)",s.strokeStyle="rgba(255, 255, 255, 0.14)",s.lineWidth=Math.max(1,r/14),s.beginPath(),s.roundRect(c,u,m,d,d/2),s.fill(),s.stroke(),a&&s.drawImage(a,c+i,u+(d-l)/2,l,l),s.fillStyle="rgba(255, 255, 255, 0.92)",s.textBaseline="middle",s.fillText(an,c+i+l+i*.8,u+d/2+1),el(o.toDataURL("image/png"),{Software:"chainskins 3dviewer v1.0.0",Source:`https://${an}`,"Creation Time":new Date().toISOString()})}function al(t,e,n,a,o,s,r,i){const l={over:n.over,title:n.title,color:n.color,rarity:null,facts:[],float:null,stickers:[],charm:null},f=m=>{const d=r?.sticker.get(m);return{name:d?.name??m,image:d?i.sticker(d.index).image:void 0}},c=(m,d)=>{const h=r?.charm.get(m);return{name:h?.name??m,image:h?i.charm(h.index).image:void 0,pattern:d}};if(t.kind==="sticker"){const m=r?.sticker.get(t.id),d=m?gt(i.sticker(m.index).rarity,m.rarity):void 0;return l.rarity=d?Wt(d,"other"):null,e.stickerWear&&l.facts.push({label:"Wear",value:`${Math.round(e.stickerWear*100)}%`}),l}if(t.kind==="charm"){const m=r?.charm.get(t.id),d=m?gt(i.charm(m.index).rarity,m.rarity):void 0;return l.rarity=d?Wt(d,"other"):null,l.facts.push({label:"Pattern",value:`#${e.charm.seed}`}),e.charm.sticker&&l.stickers.push(f(e.charm.sticker)),l}if(t.kind==="agent")return l;const u=o?gt(i.skin(s?.items[o.item]?.defindex,o.paintIndex).rarity,o.rarity):void 0;if(l.rarity=u?Wt(u,"skin"):null,a){const m=Je(a,e.float??et),d=ds(m);l.float={value:m,wear:d.name,color:d.color},l.facts.push({label:"Wear",value:d.name,color:d.color},{label:"Pattern",value:`#${e.seed}`})}return l.stickers=e.stickers.map(m=>f(m.id)),e.charm.id&&(l.charm=c(e.charm.id,e.charm.seed)),l}const ol=1,sl=["skin","sticker","charm","agent","pin","patch","pet"],xa=1,ya=2,rl=4,wa=8,ba=16,ka=32,Sa=64,Pa=128,Ma=8,Ca=16,Ra=32,Ta=64,Da=1,Aa=2,Ea=4,La=8;class il{bytes=[];uint(e){let n=Math.max(0,Math.round(e));for(;n>=128;)this.bytes.push(n%128|128),n=Math.floor(n/128);return this.bytes.push(n),this}int(e){const n=Math.round(e);return this.uint(n<0?-2*n-1:2*n)}}const ll=t=>btoa(String.fromCharCode(...t)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");function Ia(t,e){const n=e.items[t.item]?.defindex,a=e.skins.find(o=>o.item===t.item&&o.kit===t.kit)?.paintIndex;return n===void 0||a===void 0?null:[n,a]}function cl(t,e,n){const a=new il;a.uint(ol<<3|sl.indexOf(t.kind));const o=i=>n.attachments.sticker.get(i)?.index,s=i=>n.attachments.charm.get(i)?.index,r=i=>n.agents.agent.get(i)?.index;if(t.kind==="sticker"){const i=o(t.id);if(i===void 0)return null;a.uint(i).uint(e.stickerWear*1e3),e.stickerCard&&a.uint(1)}else if(t.kind==="charm"){const i=s(t.id),l=e.charm.sticker?o(e.charm.sticker):-1;if(i===void 0||l===void 0)return null;a.uint(i).uint(e.charm.seed).uint(l+1)}else if(t.kind==="pin"||t.kind==="patch")a.uint(Number(t.id));else if(t.kind==="pet")a.uint(Number(t.id)).uint(e.petVariant);else if(t.kind==="agent"){const i=r(t.id);if(i===void 0)return null;a.uint(i);const l=e.agentPatches.map(c=>c&&Number.isInteger(Number(c.id))?c:null),f=l.reduce((c,u,m)=>c|(u?1<<m:0),0);if(f){a.uint(f);for(const c of l)c&&a.uint(Number(c.id)).uint(c.scale*1e3)}}else{const i=Ia(t,n.catalog),l=e.gloves?zn(e.gloves):null,f=l?Ia(l,n.catalog):null,c=e.agent?r(e.agent):void 0,u=e.stickers.slice(0,Tn),m=u.map(g=>o(g.id)),d=e.charm.id?s(e.charm.id):void 0,h=e.charm.sticker?o(e.charm.sticker):void 0;if(!i||l&&!f||e.agent&&c===void 0||m.includes(void 0)||e.charm.id&&d===void 0||e.charm.id&&e.charm.sticker&&h===void 0)return null;const p=e.firstPerson,v=(e.float!==null?xa:0)|(e.seed!==1?ya:0)|(p?rl:0)|(p&&f?wa:0)|(p&&c!==void 0?ba:0)|(u.length?ka:0)|(d!==void 0?Sa:0)|(e.statTrak!==null?Pa:0);if(a.uint(i[0]).uint(i[1]).uint(v),v&xa&&a.uint(e.float*1e6),v&ya&&a.uint(e.seed),v&wa&&a.uint(f[0]).uint(f[1]),v&ba&&a.uint(c),v&ka&&(a.uint(u.length),u.forEach((g,_)=>{const x=(g.wear?Ma:0)|(g.offset[0]||g.offset[1]?Ca:0)|(g.rotation?Ra:0)|((g.scale??1)!==1?Ta:0);a.uint(m[_]).uint(g.slot&7|x),x&Ma&&a.uint(g.wear*1e3),x&Ca&&a.int(g.offset[0]*1e4).int(g.offset[1]*1e4),x&Ra&&a.int(g.rotation*10),x&Ta&&a.uint((g.scale??1)*1e3)})),v&Sa){const g=e.charm,_=(g.seed?Da:0)|(g.offset[0]||g.offset[1]?Aa:0)|(g.position?Ea:0)|(h!==void 0?La:0);a.uint(d).uint(_),_&Da&&a.uint(g.seed),_&Aa&&a.int(g.offset[0]*1e4).int(g.offset[1]*1e4),_&Ea&&g.position.forEach(x=>a.int(x*1e4)),_&La&&a.uint(h)}v&Pa&&a.uint(e.statTrak)}return ll(a.bytes)}function ul({viewer:t,selection:e,state:n,heading:a,item:o,skin:s,catalog:r,attachments:i,agents:l,db:f}){return b.useCallback(()=>{const c=r&&i&&l?cl(e,n,{catalog:r,attachments:i,agents:l}):null;return{link:c?{url:`${Yn}/share/${c}`,short:!0}:{url:Yn+Rr(e)+(n.search?"?"+n.search:""),short:!1},card:al(e,n,a,o,s,r,i,f),renderItem:m=>t?.renderItem(m)??null}},[t,e,n,a,o,s,r,i,l,f])}function fl(t,e,n){const[a,o]=b.useState(0),s=b.useCallback(()=>o(x=>x+1),[]),[r,i]=b.useState({item:null,weapon:null,status:"loading",error:""}),l=b.useRef(n);l.current=n;const f=e.kind==="skin"?`skin:${e.item}|${e.kit}`:`${e.kind}:${e.id}`,c=n.firstPerson,u=c||e.kind==="agent"?n.gloves:null,m=e.kind==="pet"&&/snapshots_\d/.test(n.petClip??""),d=c||m?n.agent:null,h=e.kind==="agent"?n.loadout.weapon:null,p=e.kind==="agent"||c?Ge(n.agentPatches):"";b.useEffect(()=>{if(!t)return;let x=!1;i(w=>({...w,status:"loading",error:""}));let P=null;return(async()=>{const w=l.current;if(e.kind==="sticker")return await t.showSticker(e.id,w.stickerWear),null;if(e.kind==="agent"){const[C,A]=await Promise.all([u?Fa(u):null,ml(w.loadout.weapon,w.loadout.weaponSeed)]);return x||(await t.showAgent(e.id,C,A),x)||(A&&t.setAgentWeapon(w.loadout.weaponSeed,Je(A,w.loadout.weaponFloat??et)),w.loadout.agent!==e.id&&w.updateLoadout({agent:e.id}),P=A),null}if(e.kind==="patch")return await t.showPatch(e.id),null;if(e.kind==="pet")return await t.showPet(e.id,w.petVariant,w.petClip,w.agent??void 0,w.petHat),null;if(e.kind==="pin")return await t.showPin(e.id),null;if(e.kind==="charm")return await t.showCharm(e.id,w.charm.seed,w.charm.sticker),null;const E=c&&u?await Fa(u):null,[L,T]=await Promise.all([Ln(Z,e.item),In(Z,e.kit)]);if(x)return null;const D=Fn(L,T,w.seed);return D.style!=="glove"&&w.updateLoadout({weapon:`${e.item}|${e.kit}`,weaponSeed:w.seed,weaponFloat:w.float}),await(c?t.loadFirstPerson(D,E,d??void 0):t.load(D)),x?null:(t.setFloat(Je(D,w.float??et)),t.setSeed(w.seed),D)})().then(w=>{x||i({item:w,weapon:P,status:"ready",error:""})}).catch(w=>{x||i(E=>({...E,status:"error",error:w.message}))}),()=>{x=!0}},[t,f,c,u,d,e,h,a]);const{petVariant:v,petClip:g,petHat:_}=n;return b.useEffect(()=>{t&&e.kind==="pet"&&t.setPetVariant(v)},[t,e.kind,v]),b.useEffect(()=>{t&&e.kind==="pet"&&t.playPetClip(g)},[t,e.kind,g]),b.useEffect(()=>{t&&e.kind==="pet"&&t.setPetHat(_)},[t,e.kind,_]),b.useEffect(()=>{t&&(e.kind==="agent"||c)&&t.setAgentPatches(l.current.agentPatches)},[t,e.kind,c,p]),{...r,retry:s}}async function ml(t,e){const n=t?zn(t):null;if(!n)return null;try{const[a,o]=await Promise.all([Ln(Z,n.item),In(Z,n.kit)]),s=Fn(a,o,e);return s.style==="glove"?null:s}catch{return null}}async function Fa(t){const e=zn(t);if(!e)return null;const[n,a]=await Promise.all([Ln(Z,e.item),In(Z,e.kit)]);return Fn(n,a,1)}const $=t=>Array.isArray(t)?t:typeof t=="string"?[0]:[t],W=(t,e)=>Array.isArray(t)?t.map(e):e(typeof t=="string"?0:t);function Te(t,e,n){if(typeof t=="number"&&typeof e=="number")return n(t,e);const a=$(t),o=$(e),s=Math.max(a.length,o.length);return Array.from({length:s},(r,i)=>n(a[a.length===1?0:i]??0,o[o.length===1?0:i]??0))}function on(t,e,n,a){if(![t,e,n].some(Array.isArray))return a(t,e,n);const o=$(t),s=$(e),r=$(n),i=Math.max(o.length,s.length,r.length),l=(f,c)=>f[f.length===1?0:c]??0;return Array.from({length:i},(f,c)=>a(l(o,c),l(s,c),l(r,c)))}const dl=t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4),hl=t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055,pl=(t,e,n)=>{const a=Math.min(1,Math.max(0,(n-t)/(e-t)));return a*a*(3-2*a)},sn=(t,e,n)=>{const a=$(t),o=$(e);let s=0;for(let r=0;r<n;r++)s+=(a[r]??0)*(o[r]??0);return s},gl={sin:[1,t=>W(t,Math.sin)],cos:[1,t=>W(t,Math.cos)],tan:[1,t=>W(t,Math.tan)],frac:[1,t=>W(t,e=>e-Math.floor(e))],floor:[1,t=>W(t,Math.floor)],ceil:[1,t=>W(t,Math.ceil)],saturate:[1,t=>W(t,e=>Math.min(1,Math.max(0,e)))],clamp:[3,(t,e,n)=>on(t,e,n,(a,o,s)=>Math.min(s,Math.max(o,a)))],lerp:[3,(t,e,n)=>on(t,e,n,(a,o,s)=>a+(o-a)*s)],dot4:[2,(t,e)=>sn(t,e,4)],dot3:[2,(t,e)=>sn(t,e,3)],dot2:[2,(t,e)=>sn(t,e,2)],log:[1,t=>W(t,Math.log)],log2:[1,t=>W(t,Math.log2)],log10:[1,t=>W(t,Math.log10)],exp:[1,t=>W(t,Math.exp)],exp2:[1,t=>W(t,e=>2**e)],sqrt:[1,t=>W(t,Math.sqrt)],rsqrt:[1,t=>W(t,e=>1/Math.sqrt(e))],sign:[1,t=>W(t,Math.sign)],abs:[1,t=>W(t,Math.abs)],pow:[2,(t,e)=>Te(t,e,Math.pow)],step:[2,(t,e)=>Te(t,e,(n,a)=>a>=n?1:0)],smoothstep:[3,(t,e,n)=>on(t,e,n,pl)],float4:[4,(...t)=>t.flatMap($).slice(0,4)],float3:[3,(...t)=>t.flatMap($).slice(0,3)],float2:[2,(...t)=>t.flatMap($).slice(0,2)],time:[0,()=>0],min:[2,(t,e)=>Te(t,e,Math.min)],max:[2,(t,e)=>Te(t,e,Math.max)],SrgbLinearToGamma:[1,t=>W(t,hl)],SrgbGammaToLinear:[1,t=>W(t,dl)],random:[2,(t,e)=>Te(t,e,n=>n)],normalize:[1,t=>{const e=$(t),n=Math.hypot(...e)||1;return e.map(a=>a/n)}],length:[1,t=>Math.hypot(...$(t))],sqr:[1,t=>W(t,e=>e*e)]},vl=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];function J(t,e){const n=new Array(16).fill(0);for(let a=0;a<4;a++)for(let o=0;o<4;o++)for(let s=0;s<4;s++)n[a*4+o]+=t[a*4+s]*e[s*4+o];return n}const oe=(()=>{const t=[.283422,.954162,.096163],e=Math.hypot(...t);return t.map(n=>n/e)})(),Rt=t=>[0,4,8,12,1,5,9,13,2,6,10,14,3,7,11,15].map(e=>t[e]),Tt=(t,e,n)=>[1,0,0,0,0,1,0,0,0,0,1,0,t,e,n,1],pe=(t,e,n)=>[t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1];function jo(){const[t,e,n]=oe,a=[e*1-n*0,n*0-t*1,0],o=Math.hypot(...a),s=Math.atan2(o,n),[r,i,l]=a.map(m=>m/o),f=Math.cos(s),c=Math.sin(s),u=1-f;return[u*r*r+f,u*r*i+c*l,u*r*l-c*i,0,u*r*i-c*l,u*i*i+f,u*i*l+c*r,0,u*r*l+c*i,u*i*l-c*r,u*l*l+f,0,0,0,0,1]}const _l=(t,e)=>[0,1,2].map(n=>t[0]*e[n]+t[1]*e[4+n]+t[2]*e[8+n]+e[12+n]);function xl(t,e){const n=$(t).slice(0,3),a=$(e)[0]??1;for(;n.length<3;)n.push(1);const o=Math.max(...n),s=Math.min(...n),r=o===0?0:(o-s)/o,i=jo(),l=pe(oe[0],oe[1],oe[2]),f=J(l,i),c=_l(n,f),u=1-r,m=1-r*r*a;let d=f;return d=J(d,Tt(-c[0],-c[1],0)),d=J(d,pe(u,u,m)),d=J(d,Tt(c[0],c[1],(1-m)*c[2])),d=J(d,Rt(i)),d=J(d,pe(1/oe[0],1/oe[1],1/oe[2])),Rt(d)}function yl(t,e){const[n=1,a=1,o=1]=$(t),s=$(e),r=jo();let i=Tt(-(s[0]??.5),-(s[1]??.5),-(s[2]??.5));return i=J(i,pe(n,n,n)),i=J(i,Tt(s[0]??.5,s[1]??.5,s[2]??.5)),i=J(i,pe(o,o,o)),i=J(i,pe(oe[0],oe[1],oe[2])),i=J(i,r),i=J(i,pe(a,a,1)),i=J(i,Rt(r)),i=J(i,pe(1/oe[0],1/oe[1],1/oe[2])),Rt(i)}function wl(t,e){const n=new Map(t.map((r,i)=>[r[0],i])),a=[],o=[],s=()=>a.pop()??0;for(let r=0,i=0;r<t.length&&i<1e4;i++){const[,l,f,c]=t[r];switch(r++,l){case"END":return a.pop()??0;case"PUSH":a.push(f);break;case"PARAM":a.push(e.param(f));break;case"EXT":a.push(e.ext(f));break;case"FEATURE":a.push(e.feature(f));break;case"ASSIGN":o[f]=s();break;case"LOAD":a.push(o[f]??0);break;case"NEG":a.push(W(s(),u=>-u));break;case"NOT":a.push(W(s(),u=>u?0:1));break;case"SWIZZLE":{const u=$(s()),m=[0,1,2,3].map(d=>f>>2*d&3);a.push(m.every(d=>d===m[0])?u[m[0]]??0:m.map(d=>u[d]??0));break}case"BIN":{const u=s(),m=s(),d={"+":(h,p)=>h+p,"-":(h,p)=>h-p,"*":(h,p)=>h*p,"/":(h,p)=>h/p,"%":(h,p)=>h%p,"==":(h,p)=>+(h===p),"!=":(h,p)=>+(h!==p),">":(h,p)=>+(h>p),">=":(h,p)=>+(h>=p),"<":(h,p)=>+(h<p),"<=":(h,p)=>+(h<=p)};a.push(Te(m,u,d[f]));break}case"FUNC":{const u=f;if(u==="TextureAverageColor"){const h=a.pop();a.push(typeof h=="string"&&e.textureAverage?e.textureAverage(h):[.5,.5,.5,1]);break}if(u==="MatrixIdentity"){a.push(vl());break}if(u==="MatrixMultiply"){const h=$(s()),p=$(s());a.push(J(p,h));break}if(u==="MatrixColorTint2"||u==="MatrixColorTint"){const h=s(),p=s();a.push(xl(p,h));break}if(u==="MatrixColorCorrect2"||u==="MatrixColorCorrect"){const h=s(),p=s();a.push(yl(p,h));break}if(u==="RemapValClamped"||u==="RemapVal"){const[h,p,v,g,_]=[s(),s(),s(),s(),s()].map(P=>$(P)[0]),x=(_-g)/(v-g||1);a.push(p+(h-p)*(u==="RemapValClamped"?Math.min(1,Math.max(0,x)):x));break}if(u==="radians"){a.push(W(s(),h=>h*Math.PI/180));break}if(u==="degrees"){a.push(W(s(),h=>h*180/Math.PI));break}if(u==="normalize_safe"){const h=$(s()),p=Math.hypot(...h);a.push(p>1e-8?h.map(v=>v/p):h);break}const m=gl[u];if(!m)throw new Error("VFX function not supported: "+f);const d=a.splice(a.length-m[0],m[0]);a.push(m[1](...d));break}case"BRANCH":r=n.get($(s())[0]?f:c)??t.length;break;case"JUMP":r=n.get(f)??t.length;break;default:throw new Error("VFX op not supported: "+l)}}return a.pop()??0}const Dt="extracted/viewer/shaders/",za=2048;let bn=null,Ba=null;function Wo(t){return Ba??=fetch(t+"extracted/viewer/texture_channels.json").then(e=>e.ok?e.json():{}).catch(()=>({})),Ba}const Na=new Map;function bl(t){$o(t).catch(()=>{bn=null}),Wo(t)}function $o(t){return bn??=fetch(t+Dt+"customweapon.json").then(e=>{if(!e.ok)throw new Error("customweapon.json: HTTP "+e.status);return e.json()}),bn}function kl(t,e){const n={S_PAINT_STYLE:9};let a=0,o=1;for(const s of t.static)a+=(e["F_"+s.slice(2)]??0)*o,o*=n[s]??2;return a}class At{constructor(e,n,a,o,s,r){this.table=n,this.combo=a,this.inputs=s;const i={};for(const[l]of a.uniforms)i[l]={value:null};for(const l of a.textures)i[l]={value:r[l]};for(const l of kn)i[l]={value:null};this.material=new Ie({glslVersion:Fe,vertexShader:Sl(a.inputs),fragmentShader:o,uniforms:i,depthTest:!1,depthWrite:!1}),this.quad=new F(new _e(2,2),this.material),this.quad.frustumCulled=!1,this.target=new ze(za,za,{type:Nt,generateMipmaps:!0,minFilter:Ne,wrapS:ee,wrapT:ee,depthBuffer:!1}),this.target.texture.anisotropy=e.capabilities.getMaxAnisotropy()}table;combo;inputs;target;material;quad;static async create(e,n,a,o,s){const r=Object.fromEntries(Object.entries(o.params).filter(([m])=>m.startsWith("F_")).map(([m,d])=>[m,Number(d)])),i=String(kl(a,r)),l=a.combos[i];if(!l)throw new Error(`Composite combo ${i} not exported (run port_weapon_shader.py)`);let f=Na.get(i);f||(f=fetch(n+Dt+`cw_${i}.frag.glsl`).then(m=>m.text()),Na.set(i,f));const c={};await Promise.all(l.textures.map(async m=>{const d=o.textures[m],h=Number(o.params.F_PAINT_STYLE??0),p=m==="g_tPattern"?h>=6:a.ps[m]?.srgb??!1;c[m]=d?await s(d,p):Xo(m)}));for(const m of["g_tCaseHardeningColorRamp","g_tPatinaAgeColorRamp"]){const d=c[m];d&&o.textures[m]&&(d.wrapS=d.wrapT=Oe,d.needsUpdate=!0)}const u=c.g_tPattern;return u&&o.textures.g_tPattern&&(u.wrapS=Oa(o.params.g_nPatternTextureHorizontalSampling),u.wrapT=Oa(o.params.g_nPatternTextureVerticalSampling),u.needsUpdate=!0),new At(e,a,l,await f,o,c)}render(e,n,a,o){const s=this.material.uniforms,r=this.context(a);for(const[i,l]of this.combo.uniforms)s[i].value=Et(this.table.ps[i],i,l,r);for(const i of kn)s[i].value=Et(this.table.vs[i],i,$n[i],r);s.bRoughnessMode&&(s.bRoughnessMode.value=o),e.setRenderTarget(this.target),e.render(this.quad,n)}dispose(){this.material.dispose(),this.quad.geometry.dispose(),this.target.dispose()}context(e){const n=this.inputs.params,a=o=>{if(o in e)return e[o];const s=n[o];if(typeof s=="number")return s;if(typeof s=="boolean")return+s;if(Array.isArray(s))return s;const r=this.table.ps[o]?.default??this.table.vs[o]?.default,i=this.table.ps[o]?.elements??this.table.vs[o]?.elements??1;return r?i>1?r.slice(0,i):r[0]:0};return{param:a,ext:o=>a(o),feature:o=>Number(n[this.table.features[o]]??0)}}}function Et(t,e,n,a){const o=t?.expr?wl(t.expr,a):a.param(e),s=$(o);switch(n){case"int":case"bool":return Math.round(s[0]??0);case"float":return s[0]??0;case"vec2":return new H(s[0]??0,s[1]??0);case"vec3":return new k(s[0]??0,s[1]??0,s[2]??0);case"vec4":return new B(s[0]??0,s[1]??0,s[2]??0,s[3]??0);case"mat4":return new N().fromArray(s.length===16?s:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);default:return s[0]??0}}class Wn{constructor(e,n,a){this.renderer=e,this.colorPass=n,this.roughPass=a}renderer;colorPass;roughPass;camera=new Bt;static async create(e,n,a,o){const[s,r]=await Promise.all([$o(n),Wo(n)]),i=async(c,u)=>await o(c,u),[l,f]=await Promise.all([At.create(e,n,s,a.passes.color,i),At.create(e,n,s,a.passes.rough,i)]);return new Wn(e,l,f)}get color(){return this.colorPass.target}get rough(){return this.roughPass.target}update(e){const n=this.renderer.getRenderTarget();this.colorPass.render(this.renderer,this.camera,e,0),this.roughPass.render(this.renderer,this.camera,e,1),this.renderer.setRenderTarget(n)}dispose(){this.colorPass.dispose(),this.roughPass.dispose()}}const $n={g_vPatternTexCoordXform0:"vec4",g_vPatternTexCoordXform1:"vec4",g_vWearTexCoordXform0:"vec4",g_vWearTexCoordXform1:"vec4",g_vGrungeTexCoordXform0:"vec4",g_vGrungeTexCoordXform1:"vec4",g_vOverlayTexCoordXform0:"vec4",g_vOverlayTexCoordXform1:"vec4",g_bOverlayUsesUniqueUVs:"int",g_bOverlayUsesPatternUVs:"int"},kn=Object.keys($n);function Sl(t){const e={0:["vec4","vec4(1.0)"],1:["vec4","vec4(uv, xf(uv, g_vPatternTexCoordXform0, g_vPatternTexCoordXform1))"],2:["vec4","vec4(xf(uv, g_vWearTexCoordXform0, g_vWearTexCoordXform1), xf(uv, g_vGrungeTexCoordXform0, g_vGrungeTexCoordXform1))"],3:["vec2",`g_bOverlayUsesPatternUVs != 0
      ? (g_bOverlayUsesUniqueUVs != 0 ? xf(uv, g_vOverlayTexCoordXform0, g_vOverlayTexCoordXform1) : xf(uv, g_vPatternTexCoordXform0, g_vPatternTexCoordXform1))
      : uv`]},n=Object.entries(t).map(([o,s])=>`out ${e[+o][0]} ${s};`).join(`
`),a=Object.entries(t).map(([o,s])=>`  ${s} = ${e[+o][1]};`).join(`
`);return`precision highp float;
precision highp int;
in vec3 position;
in vec2 uv;
${kn.map(o=>`uniform ${$n[o]} ${o};`).join(`
`)}
${n}
vec2 xf(vec2 p, vec4 x0, vec4 x1) { return vec2(dot(p, x0.xy) + x0.w, dot(p, x1.xy) + x1.w); }
void main() {
${a}
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`}function Oa(t){switch(Number(t??0)){case 1:case 4:return qs;case 2:case 3:return Oe;default:return ee}}function Xo(t){const e=/Normal/.test(t)?[128,128,255,255]:/Mask|Overlay|Pearlescence|PaintMetalness/.test(t)?[0,0,0,0]:[255,255,255,255],n=new Ft(new Uint8Array(e),1,1);return n.needsUpdate=!0,n}const Pl=`
  float compositeValue(float l) { return l <= 0.0031308 ? l * 12.92 : 1.055 * pow(l, 1.0 / 2.4) - 0.055; }`;function at(t){const r=1+Math.trunc(671088639375e-4),i=1/2147483647,l=1-12e-8;let f=t<0?t:-t,c=0;const u=new Array(32).fill(0),m=()=>{let h;if(f<=0||!c){f=-f<1?1:-f;for(let v=39;v>=0;v--)h=Math.trunc(f/127773),f=16807*(f-h*127773)-2836*h,f<0&&(f+=2147483647),v<32&&(u[v]=f);c=u[0]}h=Math.trunc(f/127773),f=16807*(f-h*127773)-2836*h,f<0&&(f+=2147483647);let p=Math.trunc(c/r);return(p>=32||p<0)&&(p=p%32&2147483647),c=u[p],u[p]=f,c},d=Math.fround;return(h,p)=>d(d(Math.min(d(i*m()),l)*d(d(p)-d(h)))+d(h))}function Ml(t){const e=at(t),n=e(0,1),a=e(0,1),o=e(0,360),s={scale:e(1.6,1.8),offset:[e(0,1),e(0,1)],rot:e(0,360)},r={scale:e(1.6,1.8),offset:[e(0,1),e(0,1)],rot:e(0,360)};return{patternX:n,patternY:a,patternRot:o,wear:s,grunge:r}}function Vo(t,e){const n=at(t),a={};for(const o of e.rolls){const s=e.fixed[o.var]??[0],r=o.min?.length??(/^g_v/.test(o.var)?2:1);a[o.var]=Array.from({length:r},(i,l)=>{const f=n(o.min?.[l]??0,o.max?.[l]??1);return o.fixed||!o.min?s[l]??0:f})}return a}function Cl(t,e){const n=Vo(t,e),a=(s,r,i)=>n[s]?.[r]??e.fixed[s]?.[r]??i,o=s=>({scale:a(`g_fl${s}TexCoordScale`,0,1.6),offset:[a(`g_v${s}TexCoordOffset`,0,0),a(`g_v${s}TexCoordOffset`,1,0)],rot:a(`g_fl${s}TexCoordRotation`,0,0)});return{patternX:a("g_vPatternTexCoordOffset",0,0),patternY:a("g_vPatternTexCoordOffset",1,0),patternRot:a("g_flPatternTexCoordRotation",0,0),wear:o("Wear"),grunge:o("Grunge")}}const Rl={1:"kept",2:"tough",3:"wearTex",4:"painted",5:"aoIn.r",6:"aoIn.g",7:"aoIn.b",21:"aoIn.a"},Tl={8:"posIn.y",9:"posIn.z",10:"topW",11:"frontW",12:"abs(nrm.x)",13:"abs(nrm.y)",14:"abs(nrm.z)",15:"posIn.x",16:"step(0.5, fract(posIn.y * 10.0)) * 0.6 + posIn.y * 0.4",17:"step(0.5, fract(posIn.z * 10.0)) * 0.6 + posIn.z * 0.4"},Dl=`
  vec3 paintCol = vec3(0.0);
  float painted = 0.0, kept = 0.0, tough = 0.0, metallicPaint = 0.0, paintRough = 0.5;`,Al=`
  vec4 paint = xfTex(uPaint, vPaintUv, uPatX0, uPatX1);
  float pa = paint.a;
  float k = smoothstep(0.0, 0.5, pa);
  float soft = uWearSoftness * k;
  float X = ((aoIn.a + wearTex * aoIn.r) * (uWearAmount * 6.0 + 1.0) + smoothstep(0.5, 0.6, pa) * smoothstep(1.0, 0.9, pa)) * k;
  float worn = smoothstep(0.58 - soft, 0.68 + soft, X);
  vec3 pcol = clamp(paint.rgb * uBrightness, 0.0, 1.0);
  vec3 c = pcol * mix(vec3(1.0), grunge.rgb, pow(1.0 - aoIn.r, 4.0) * 0.25 + 0.75 * uWearAmount);
  vec3 L = mix(vec3(0.045, 1.321928, 1.0), vec3(0.08, 1.321928, 1.0), uPaintMetalness);
  vec3 cn = normalize(max(vec3(0.0003), c));
  float lvl = mix(min(L.x, dot(pcol, vec3(0.2125, 0.7154, 0.0721))), L.z, clamp(pow(max(c.r, max(c.g, c.b)), L.y), 0.0, 1.0));
  vec3 paintCol = mix(c, cn * lvl / max(cn.r, max(cn.g, cn.b)), uWearAmount);
  float painted = 1.0;
  float kept = 1.0 - worn;
  float tough = 1.0 - k;
  float metallicPaint = uPaintMetalness;
  float paintRough = min(1.0, uPaintRough + (1.0 - grunge.a) * uWearAmount * uWearAmount * 0.5);`,qo=`
  float b = mix(uBrightness, 1.0, chrome);
  vec3 c0 = clamp(clamp(mix(mix(baseCol.rgb, pc, m.r), vec3(0.38, 0.37, 0.35), chrome) * b, 0.0, 1.0) * b, 0.0, 1.0);
  vec3 gm = mix(vec3(1.0), grunge.rgb, pow(1.0 - aoIn.r, 4.0) * 0.25 + 0.75 * uWearAmount);
  vec3 c = c0 * mix(gm, vec3(1.0), chrome);
  vec3 cn = normalize(max(vec3(0.0003), c));
  float lvl = mix(min(0.08, dot(c0, vec3(0.2125, 0.7154, 0.0721))), 1.0, clamp(pow(max(c.r, max(c.g, c.b)), 1.321928), 0.0, 1.0));
  vec3 paintCol = mix(c, cn * lvl / max(cn.r, max(cn.g, cn.b)), uWearAmount);
  float painted = 1.0;
  float kept = 1.0 - bare;
  float tough = 1.0 - dur;
  float metallicPaint = m.r;
  float paintRough = min(1.0, mix(mix(baseRoughPaint, uPaintRough, max(max(m.g, m.b), bare)), 0.35, chrome)
    + (1.0 - dot(gm, vec3(0.2125, 0.7154, 0.0721))) * 0.2);`,El=`
  vec3 posIn = texture2D(uPos, cuv).xyz;
  vec3 p = posIn * 2.0;
  vec3 nrm = normalize(texture2D(uSurface, cuv).xyz * 2.0 - 1.0);
  vec2 uvSide = xf(p.yz, uPatX0, uPatX1), uvFront = xf(p.xz, uPatX0, uPatX1), uvTop = xf(p.yx, uPatX0, uPatX1);
  uvSide.x = clamp(uvSide.x, 0.002, 0.998); uvTop.x = clamp(uvTop.x, 0.002, 0.998);
  float frontW = uSprayBias.y * pow(abs(nrm.y), 7.0), topW = uSprayBias.z * pow(abs(nrm.z), 7.0);
  vec4 pat = mix(mix(texture2D(uPaint, uvSide), texture2D(uPaint, uvFront), frontW), texture2D(uPaint, uvTop), topW);
  vec4 m = texture2D(uMasks, cuv);
  float dur = mix(mix(mix(mix(mix(uDurability.x, uDurability.y, pat.r), uDurability.z, pat.g), uDurability.w, pat.b), uDurability.z, m.g), uDurability.w, m.b);
  float soft = uWearSoftness * dur;
  float worn = smoothstep(0.58 - soft, 0.68 + soft, (aoIn.a + wearTex * aoIn.r) * (uWearAmount * 6.0 + 1.0) * dur);
  float bare = max(1.0 - m.r, worn);
  float chrome = smoothstep(0.0, 0.01, worn) * (1.0 - smoothstep(0.5, 0.6, pat.a) * smoothstep(1.0, 0.9, pat.a)) * m.r;
  vec3 pc = mix(mix(mix(mix(mix(uColors[0], uColors[1], pat.r), uColors[2], pat.g), uColors[3], pat.b), uColors[2], m.g), uColors[3], m.b);
  float baseRoughPaint = uPaintRough;
  ${qo}`,Ll=`
  vec4 pat = xfTex(uPaint, vPaintUv, uPatX0, uPatX1);
  vec4 m = texture2D(uMasks, cuv);
  float band = smoothstep(0.5, 0.6, pat.a) * smoothstep(1.0, 0.9, pat.a);
  float dur = mix(mix(mix(mix(mix(uDurability.x, uDurability.y, pat.r), uDurability.z, pat.g), uDurability.w, pat.b), uDurability.z, m.g), uDurability.w, m.b);
  float soft = uWearSoftness * dur;
  float worn = smoothstep(0.58 - soft, 0.68 + soft, ((aoIn.a + wearTex * aoIn.r) * (uWearAmount * 6.0 + 1.0) + band) * dur);
  float bare = max(1.0 - m.r, worn);
  float chrome = smoothstep(0.0, 0.01, worn) * (1.0 - band) * m.r;
  vec3 pc = mix(mix(mix(mix(mix(uColors[0], uColors[1], pat.r * m.r), uColors[2], pat.g * m.r), uColors[3], pat.b * m.r), uColors[2], m.g), uColors[3], m.b);
  float q = 1.0 - min(1.0, pat.a * 2.0);
  float baseRoughPaint = pat.a >= 0.5 ? uPaintRough : q * q * 0.85 + 0.15;
  ${qo}`,Il=`
  const vec3 PAINT_LEVELS = vec3(0.045, 1.3219327, 1.0);
  const vec3 METAL_LEVELS = vec3(0.08, 1.3219327, 1.0);
  float luma(vec3 c) { return dot(c, vec3(0.2125, 0.7154, 0.0721)); }
  float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }
  vec3 albedoLevels(vec3 c, vec3 lumaOf, vec3 L) {
    vec3 cn = normalize(max(vec3(0.0003), c));
    float lvl = mix(min(L.x, luma(lumaOf)), L.z, clamp(pow(maxc(c), L.y), 0.0, 1.0));
    return mix(c, cn * lvl / maxc(cn), uWearAmount);
  }
  float bandOf(float a) { return smoothstep(0.5, 0.6, a) * smoothstep(1.0, 0.9, a); }
  float mix4(vec4 v, vec3 w) { return mix(mix(mix(v.x, v.y, w.x), v.z, w.y), v.w, w.z); }
  vec3 mixColors(vec3 w) { return mix(mix(mix(uColors[0], uColors[1], w.x), uColors[2], w.y), uColors[3], w.z); }
  vec3 layeredWear(vec3 rgb, float X, float s) {
    float t1 = 0.56 - 0.06 * uWearAmount, t2 = 0.54 - 0.12 * uWearAmount, t3 = 0.52 - 0.18 * uWearAmount;
    return rgb * vec3(smoothstep(0.58 + s, t1 - s, X), smoothstep(t1 + s, t2 - s, X), smoothstep(t2 + s, t3 - s, X));
  }
  // Patina / gunsmith: exposed highlights (edges rubbed through) and cavities (dirt, darker).
  float rubbed(vec4 ao, float wearTex) { return smoothstep(0.1, 0.2, wearTex * ao.g * ao.r * ao.r * uWearAmount); }
  float cavityOf(vec4 ao, vec4 grunge) {
    return smoothstep(0.0, 0.15, clamp(ao.r * ao.g - uWearAmount * 0.1, 0.0, 1.0) - clamp(grunge.r * grunge.g * grunge.b, 0.0, 1.0) * 0.23 + 0.08);
  }
  // Spray paint: the position input is blurred with 17 taps.
  const vec2 SPRAY_TAPS[17] = vec2[](vec2(-0.00107234, -0.00400203), vec2(0.00195312, -0.00338291), vec2(0.00400203, -0.00107234),
    vec2(-0.000714896, -0.00266802), vec2(0.000976565, -0.00169146), vec2(0.00266802, -0.000714896), vec2(-0.00338291, -0.00195312),
    vec2(-0.00169146, -0.000976565), vec2(0.0), vec2(0.00169146, 0.000976565), vec2(0.00338291, 0.00195312), vec2(-0.00266802, 0.000714896),
    vec2(-0.000976565, 0.00169146), vec2(0.000714896, 0.00266802), vec2(-0.00400203, 0.00107234), vec2(-0.00195312, 0.00338291),
    vec2(0.00107234, 0.00400202));`,Ot="(aoIn.a + wearTex * aoIn.r) * (uWearAmount * 6.0 + 1.0)",je="vec4 gm = mix(vec4(1.0), grunge, pow(1.0 - aoIn.r, 4.0) * 0.25 + 0.75 * uWearAmount);",Fl=`
  vec4 m = texture2D(uMasks, cuv);
  float dur = mix4(uDurability, m.rgb);
  float soft = uWearSoftness * dur;
  float worn = smoothstep(0.58 - soft, 0.68 + soft, ${Ot} * dur);
  ${je}
  float metallicPaint = mix4(uMetal4, m.rgb);
  vec3 col = mixColors(m.rgb);
  vec3 paintCol = albedoLevels(col * gm.rgb, col, mix(PAINT_LEVELS, METAL_LEVELS, metallicPaint));
  float R = uRoughPerColor > 0.5 ? mix4(uRough4, m.rgb) : uPaintRough;
  float paintRough = min(1.0, R + (1.0 - gm.a) * uWearAmount * uWearAmount * 0.5);
  float painted = 1.0, kept = 1.0 - worn, tough = 1.0 - dur;`,zl=`
  vec4 pat = xfTex(uPaint, vPaintUv, uPatX0, uPatX1);
  vec4 m = texture2D(uMasks, cuv);
  float band = bandOf(pat.a);
  float dur = mix(mix(mix4(uDurability, pat.rgb), uDurability.z, m.g), uDurability.w, m.b);
  float X = (${Ot} + band) * max(clamp(m.g + m.b, 0.0, 1.0), smoothstep(0.0, 0.5, pat.a)) * dur;
  float soft = uWearSoftness * dur;
  vec3 ch = layeredWear(pat.rgb, X, soft);
  float worn = smoothstep(0.58 - soft, 0.68 + soft, X);
  ${je}
  float metallicPaint = mix(mix(mix4(uMetal4, ch), uMetal4.z, m.g), uMetal4.w, m.b);
  float R = uRoughPerColor > 0.5 ? mix(mix(mix4(uRough4, ch), uRough4.z, m.g), uRough4.w, m.b) : uPaintRough;
  vec3 col = clamp(mix(mix(mixColors(ch), uColors[2], m.g), uColors[3], m.b) * mix(uBrightness, 1.0, smoothstep(0.0, 0.01, worn) * (1.0 - band)), 0.0, 1.0);
  vec3 paintCol = albedoLevels(col * gm.rgb, col, mix(PAINT_LEVELS, METAL_LEVELS, metallicPaint));
  float paintRough = min(1.0, R + (1.0 - gm.a) * uWearAmount * uWearAmount * 0.5);
  float painted = 1.0, kept = 1.0 - worn, tough = 1.0 - dur;`,Bl=`
  vec3 posIn = vec3(0.0);
  for (int i = 0; i < 17; i++) posIn += texture2D(uPos, cuv + SPRAY_TAPS[i] * 0.2).xyz * 0.05882353;
  vec3 p = posIn * 2.0;
  vec3 nrm = normalize(texture2D(uSurface, cuv).xyz * 2.0 - 1.0);
  float frontW = uSprayBias.y * pow(abs(nrm.y), 7.0), topW = uSprayBias.z * pow(abs(nrm.z), 7.0);
  vec4 pat = mix(mix(texture2D(uPaint, xf(p.yz, uPatX0, uPatX1)), texture2D(uPaint, xf(p.xz, uPatX0, uPatX1)), frontW),
                 texture2D(uPaint, xf(p.yx, uPatX0, uPatX1)), topW);
  float dur = mix4(uDurability, pat.rgb);
  float X = ${Ot} * dur;
  float soft = uWearSoftness * dur;
  vec3 ch = layeredWear(pat.rgb, X, soft);
  float worn = smoothstep(0.58 - soft, 0.68 + soft, X);
  ${je}
  float metallicPaint = mix4(uMetal4, ch);
  float R = uRoughPerColor > 0.5 ? mix4(uRough4, ch) : uPaintRough;
  vec3 col = clamp(mixColors(ch) * mix(uBrightness, 1.0, smoothstep(0.0, 0.01, worn) * (1.0 - bandOf(pat.a))), 0.0, 1.0);
  vec3 paintCol = albedoLevels(col * gm.rgb, col, mix(PAINT_LEVELS, METAL_LEVELS, metallicPaint));
  float paintRough = min(1.0, R + (1.0 - gm.a) * uWearAmount * uWearAmount * 0.5);
  float painted = 1.0, kept = 1.0 - worn, tough = 1.0 - dur;`,Nl=`
  vec4 m = texture2D(uMasks, cuv);
  float worn = smoothstep(0.58 - uWearSoftness, 0.68 + uWearSoftness, ${Ot});
  float bare = max(1.0 - m.r, worn);
  float chrome = smoothstep(0.0, 0.01, worn) * m.r;
  ${je}
  float b = mix(uBrightness, 1.0, chrome);
  vec3 c0 = clamp(clamp(mix(mix(baseCol.rgb, uColors[0], m.r), vec3(0.38, 0.37, 0.35), chrome) * b, 0.0, 1.0) * b, 0.0, 1.0);
  vec3 paintCol = albedoLevels(c0 * mix(gm.rgb, vec3(1.0), chrome), c0, METAL_LEVELS);
  float metallicPaint = m.r;
  float paintRough = min(1.0, mix(uPaintRough, 0.35, chrome) + (1.0 - luma(gm.rgb)) * 0.2);
  float painted = 1.0, kept = 1.0 - bare, tough = 0.0;`,Ol=`
  vec4 pat = xfTex(uPaint, vPaintUv, uPatX0, uPatX1);
  vec4 m = texture2D(uMasks, cuv);
  ${je}
  float hi = rubbed(aoIn, wearTex), cav = cavityOf(aoIn, grunge);
  vec3 P = mix(pat.rgb, pat.rgb * uBrightness, max(m.r, uColorAdj));
  vec3 col = mix(mix(mix(uColors[1], uColors[3], vec3(sqrt(uWearAmount))), mix(uColors[1], uColors[2], vec3(uWearAmount)), cav) * P,
                 uColors[0] * luma(P), hi) * gm.rgb;
  vec3 paintCol = albedoLevels(col, P * uColors[1], METAL_LEVELS);
  float lg = luma(gm.rgb), w1 = (1.0 - gm.a) * uWearAmount;
  float paintRough = clamp(uPaintRough * mix(1.0, 0.9, hi) + (1.0 - lg) * uWearAmount * 0.05 + (1.0 - cav) * 0.15 * uWearAmount + w1 * 0.15, 0.0, 1.0);
  float metallicPaint = mix(mix(1.0, sqrt(cav * gm.a * lg), uWearAmount), 1.0, hi);
  float painted = 1.0, kept = m.r, tough = 0.0;
  gRoughOv = mix(baseRough, mix(min(1.0, paintRough + w1 * uWearAmount * 0.5), paintRough, m.r), step(aoIn.a, 0.996) * m.r);`,Ul=`
  vec4 pat = xfTex(uPaint, vPaintUv, uPatX0, uPatX1);
  vec4 m = texture2D(uMasks, cuv);
  float mr = m.r;
  float k = smoothstep(0.0, 0.5, pat.a);
  float X = ((min(aoIn.a, 1.0 - mr) + wearTex * aoIn.r) * (uWearAmount * 6.0 + 1.0) + bandOf(pat.a)) * k;
  float soft = uWearSoftness * k;
  bool metalArea = mr > 0.99;
  float worn = metalArea ? X : smoothstep(0.58 - soft, 0.68 + soft, X);
  ${je}
  float hi = rubbed(aoIn, wearTex), cav = cavityOf(aoIn, grunge);
  vec3 P = mix(pat.rgb, pat.rgb * uBrightness, max(mr, uColorAdj));
  vec3 metalCol = mix(mix(mix(uColors[1], uColors[3], vec3(sqrt(uWearAmount))), mix(uColors[1], uColors[2], vec3(uWearAmount)), cav) * P,
                      uColors[0] * luma(P), hi);
  vec3 paintCol = albedoLevels(mix(P, metalCol, mr) * gm.rgb, mix(P, P * uColors[1], mr), mix(PAINT_LEVELS, METAL_LEVELS, mix(uPaintMetalness, 1.0, mr)));
  float lg = luma(gm.rgb), w1 = (1.0 - gm.a) * uWearAmount, q = 1.0 - min(1.0, pat.a * 2.0);
  float paintRough = clamp(mix(uPaintRough, pat.a >= 0.5 ? uPaintRough : q * q * 0.85 + 0.15, mr) * mix(1.0, 0.9, hi)
    + (1.0 - lg) * uWearAmount * 0.05 + (1.0 - cav) * 0.15 * uWearAmount + w1 * 0.15, 0.0, 1.0);
  float metallicPaint = mix(mix(1.0, sqrt(cav * gm.a * lg), uWearAmount), 1.0, hi);
  float painted = 1.0, kept = 1.0 - clamp(worn, 0.0, 1.0) * (1.0 - mr), tough = 1.0 - k;
  gRoughOv = mix(baseRough, mix(min(1.0, paintRough + w1 * uWearAmount * 0.5), paintRough, mr), metalArea ? 1.0 : max(0.0, 1.0 - worn));
  gMetalOv = mix(mix(uPaintMetalness, baseMetal, clamp(worn, 0.0, 1.0)), metallicPaint, mr);`,Gl=`
  vec4 compC = texture2D(uCompColor, vMapUv);
  vec4 compR = texture2D(uCompRough, vMapUv);
  // NaN by its bits, not isnan(): the D3D compiler (ANGLE on Windows) may assume there are none and drop the test.
  compC = clamp(mix(compC, vec4(0.0), vec4(greaterThan(floatBitsToUint(compC) & uvec4(0x7fffffffu), uvec4(0x7f800000u)))), 0.0, 1.0);
  compR = clamp(mix(compR, vec4(0.0), vec4(greaterThan(floatBitsToUint(compR) & uvec4(0x7fffffffu), uvec4(0x7f800000u)))), 0.0, 1.0);
  vec3 paintCol = compC.rgb;
  float painted = 1.0, kept = 1.0, tough = 0.0;
  float metallicPaint = compositeValue(compR.y);
  gPearlMask = compositeValue(compR.z);
  float paintRough = compositeValue(compR.x);`,jl={composite:Gl,custom:Al,airbrush:El,multi:Ll,bare:Dl,solid:Fl,hydro:zl,spray:Bl,anodized:Nl,patina:Ol,gunsmith:Ul};function Ke(t,e,n,a,o){const s=r=>Math.floor((r+.005)*100)/100;return Ye(s(t*(o?1:a)),s(e),[s(n[0]),s(n[1])])}function Ye(t,e,n){const a=e*3.14159/180,o=Math.cos(a),s=Math.sin(a),r=.5/(t!==0?t:1),i=Math.cos(-a),l=Math.sin(-a),f=r*i-r*l,c=f*l+r*i;return[new B(o*t,-s*t,0,t*o*f+t*-s*c+n[0]-.5),new B(s*t,o*t,0,t*s*f+t*o*c+n[1]-.5)]}const Ua=(t,e,n)=>Ke(t.scale,t.rot,t.offset,e,n),Qe={uRainWet:{value:0},uRainTime:{value:0},uDroplets:{value:null}},Wl=`
          if (uRainWet > 0.0) {
            vec2 rdu = dFdx(vMapUv), rdv = dFdy(vMapUv);
            vec3 rpx = dFdx(vViewPosition), rpy = dFdy(vViewPosition);
            float rDensity = abs(rdu.x * rdv.y - rdu.y * rdv.x) / max(length(cross(rpx, rpy)) * 1550.0, 1e-20);
            vec2 ruv = vMapUv * 2.5 * (rDensity < 0.002 ? 3.0 : 1.0);
            vec4 rD = texture2D(uDroplets, ruv);
            gRainN = rD.xy * 2.0 - 1.0;
            gRainN.y = -gRainN.y;
            gRainMask = rD.w;
            gRainPhase = rD.z + vRainObjX * 0.01;
            vec3 rUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
            gRainAct = clamp((uRainWet * 0.25 - fract(gRainPhase + uRainTime * 0.1)) * 5.0 / (uRainWet + 0.001), 0.0, 1.0)
              * clamp((dot(normalize(vNormal), rUp) + 0.75) * 4.0, 0.0, 1.0);
            gRainOff = gRainN * -0.02 * gRainAct * gRainMask;
          }
          vec2 gRainMapUv = vMapUv + gRainOff;
          #define vMapUv gRainMapUv
          vec2 gRainPaintUv = vPaintUv + gRainOff;
          #define vPaintUv gRainPaintUv
          #ifdef USE_NORMALMAP
            vec2 gRainNormalUv = vNormalMapUv + gRainOff;
            #define vNormalMapUv gRainNormalUv
          #endif
          #ifdef USE_ROUGHNESSMAP
            vec2 gRainRoughUv = vRoughnessMapUv + gRainOff;
            #define vRoughnessMapUv gRainRoughUv
          #endif
          #ifdef USE_METALNESSMAP
            vec2 gRainMetalUv = vMetalnessMapUv + gRainOff;
            #define vMetalnessMapUv gRainMetalUv
          #endif
          #ifdef USE_AOMAP
            vec2 gRainAoUv = vAoMapUv + gRainOff;
            #define vAoMapUv gRainAoUv
          #endif`,$l=`
          if (uRainWet > 0.0) {
            float rT1 = clamp(uRainWet, 0.0, 1.0);
            float rMetal = clamp((metalnessFactor - 0.75) * 4.0, 0.0, 1.0);
            float rDarken = clamp(gRainAct * gRainMask + rT1 * 0.5, 0.0, 1.0) * (rMetal * 0.75 + 0.25) * rT1;
            float rDrop = gRainAct * (1.0 - rMetal);
            float rD2 = rDrop * gRainMask;
            diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.6)) * 0.6, rDarken);
            float rGloss = clamp(rD2 * 4.0 + (cos((gRainPhase + uRainTime * 0.2) * 6.28318) * 0.5 + 0.5) * rT1 * 0.2 + uRainWet * 0.4, 0.0, 1.0);
            roughnessFactor = mix(roughnessFactor, 0.1, aoIn.r * rGloss);
            vec3 rDropN = nonPerturbedNormal;
            #ifdef USE_NORMALMAP_TANGENTSPACE
              rDropN = normalize(tbn * vec3(gRainN, sqrt(1.0 - clamp(dot(gRainN, gRainN), 0.0, 1.0))));
            #endif
            normal = normalize(mix(normalize(mix(nonPerturbedNormal, normal, 1.0 + rDarken * 1.5)), rDropN, rDrop));
          }`,Xl=t=>new fe().setRGB(...t,ue);class Lt{constructor(e,n,a={},o=null,s=null){this.item=e,this.opts=a,this.composite=s;const r=e.style,i=r==="airbrush"||r==="multi"?e:null,l=e.pp,f="colors"in e?e.colors:void 0,c=r==="composite"?e.composite.material:{},u=(_,x)=>{const P=c[_];return typeof P=="number"?P:typeof P=="boolean"?+P:x},m=!!n.rough,d=a.debug??0,h=[0,0,0];this.u={uPaint:{value:n.paint},uWear:{value:n.wear},uGrunge:{value:n.grunge},uAo:{value:n.ao},uMasks:{value:n.masks},uPos:{value:n.pos},uWearAmount:{value:.15},uColors:{value:(f??[h,h,h,h]).map(Xl)},uBrightness:{value:l?.brightness??i?.brightness??1},uSprayBias:{value:new k(..."sprayBias"in e&&e.sprayBias?e.sprayBias:[0,0,1])},uDurability:{value:new B(...l?.durability??[1,1,1,1])},uRough4:{value:new B(...l?.roughness4??[.6,.6,.6,.6])},uMetal4:{value:new B(...l?.metalness4??[0,0,0,0])},uRoughPerColor:{value:l?.roughPerColor?1:0},uColorAdj:{value:l?.colorAdjust??1},uSurface:{value:n.surface},uPaintRough:{value:l?.paintRoughness??i?.paintRoughness??(r==="custom"?e.paintRoughness??.38:.38)},uWearSoftness:{value:l?.wearSoftness??(r==="custom"?e.wearSoftness??0:0)},uPaintMetalness:{value:l?.paintMetalness??(r==="custom"?e.paintMetalness??0:0)},uPatX0:{value:new B(1,0,0,0)},uPatX1:{value:new B(0,1,0,0)},uWearX0:{value:new B(1,0,0,0)},uWearX1:{value:new B(0,1,0,0)},uGrungeX0:{value:new B(1,0,0,0)},uGrungeX1:{value:new B(0,1,0,0)},uStickerMask:{value:null},uStickerXf:{value:Array.from({length:Pt},()=>new B(0,0,1,0))},...Gn(),uCompColor:{value:s?.color.texture??null},uCompRough:{value:s?.rough.texture??null},uPearl:{value:u("g_flPearlescentScale",0)},uIrid:{value:u("F_IRIDESCENCE",0)},uIridScale:{value:u("g_flIridescentScale",2)},uIridStrength:{value:u("g_flIridescentStrength",.75)},uIridHue:{value:u("g_flIridescentHueShift",.5)},uGlitter:{value:u("F_GLITTER",0)?u("g_fGlitterIntensity",0):0},uGlitterScale:{value:u("g_fGlitterScale",10)*u("g_flUvScale1",1)},uGlitterSpread:{value:u("g_fGlitterRainbowSpread",0)},uGlitterBalance:{value:u("g_fGlitterRainbowBalance",.25)},uGlitterNormal:{value:o}},this.material=new Ue({specularIntensity:.5,map:n.base,normalMap:n.normal,aoMap:m?null:n.orm,roughnessMap:m?n.rough:n.orm,roughness:1,metalness:1});const p=a.flipInputs??("flipInputs"in e?e.flipInputs:!1),v=jl[r],g=Rl[d]??(r==="airbrush"?Tl[d]:void 0)??"0.0";this.material.onBeforeCompile=_=>{Object.assign(_.uniforms,this.u,Qe),_.vertexShader=_.vertexShader.replace("#include <common>",`#include <common>
          attribute vec2 uvPaint;
          attribute vec2 uvSticker;
          varying vec2 vPaintUv;
          varying vec2 vStickerUv;
          varying vec3 vObjN;
          varying float vRainObjX;`).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
          vObjN = normal; // the mesh's own (bind pose) axes, before skinning
          vRainObjX = position.z / 0.0254;`).replace("#include <uv_vertex>",`#include <uv_vertex>
          vPaintUv = uvPaint;
          vStickerUv = uvSticker;`),_.fragmentShader=_.fragmentShader.replace("void main() {","void main() {"+Wl).replace("#include <common>",`#include <common>
          uniform sampler2D uPaint; uniform sampler2D uWear; uniform sampler2D uGrunge; uniform sampler2D uAo;
          uniform sampler2D uMasks; uniform sampler2D uPos;
          uniform float uWearAmount; uniform vec4 uWearX0; uniform vec4 uWearX1; uniform vec4 uGrungeX0; uniform vec4 uGrungeX1;
          uniform vec3 uColors[4]; uniform float uBrightness; uniform vec3 uSprayBias; uniform vec4 uDurability;
          uniform sampler2D uSurface; uniform float uPaintRough; uniform float uWearSoftness; uniform float uPaintMetalness; uniform vec4 uPatX0; uniform vec4 uPatX1;
          uniform vec4 uRough4; uniform vec4 uMetal4; uniform float uRoughPerColor; uniform float uColorAdj;
          uniform sampler2D uCompColor; uniform sampler2D uCompRough;
          uniform float uPearl; uniform float uIrid; uniform float uIridScale; uniform float uIridStrength; uniform float uIridHue;
          uniform float uGlitter; uniform float uGlitterScale; uniform float uGlitterSpread; uniform float uGlitterBalance;
          uniform sampler2D uGlitterNormal;
          uniform float uRainWet; uniform float uRainTime; uniform sampler2D uDroplets;
          varying float vRainObjX;
          vec2 gRainN = vec2(0.0); vec2 gRainOff = vec2(0.0); float gRainMask = 0.0; float gRainPhase = 0.0; float gRainAct = 0.0;
          vec3 gGlitter = vec3(0.0);
          float gPearlMask = 0.0;
          ${Pl}
          // Styles that weight the roughness / metalness their own way set these (≥ 0) instead of the paint mix.
          float gRoughOv = -1.0; float gMetalOv = -1.0;
          ${Il}
          uniform int uStCount; uniform sampler2D uStickerMask; uniform vec4 uStickerXf[5];
          float gStickerRough = 0.5; float gStickerMetal = 0.0; vec3 gStickerEmissive = vec3(0.0);
          ${Un}
          varying vec2 vPaintUv;
          varying vec2 vStickerUv;
          varying vec3 vObjN;
          float gSticker = 0.0;
          float gPaint; float gDbg; float gMetalPaint; float gPaintRough; vec3 gDbgRgb;
          // A texture placement: the shader's g_v*TexCoordXform0/1 rows (patternXform), as its vertex shader applies them.
          vec2 xf(vec2 uv, vec4 x0, vec4 x1) { return vec2(dot(uv, x0.xy) + x0.w, dot(uv, x1.xy) + x1.w); }
          // The game composites into a 0–1 texture that the model then samples with wrapping, so a placement
          // is evaluated at fract(uv) (the AK's UVs reach u 1.4). Gradients from the unwrapped uv: no mip seams.
          vec4 xfTex(sampler2D t, vec2 uv, vec4 x0, vec4 x1) {
            vec2 g = xf(uv, x0, x1);
            return textureGrad(t, xf(fract(uv), x0, x1), dFdx(g), dFdy(g));
          }`).replace("#include <map_fragment>",`
          vec4 baseCol = texture2D(map, vMapUv);             // the bare weapon
          // Its metalness: Source "rough" texture G, or the glTF ORM's B.
          float baseMetal = texture2D(roughnessMap, vRoughnessMapUv).${m?"g":"b"};
          float baseRough = texture2D(roughnessMap, vRoughnessMapUv).${m?"r":"g"};
          float wearTex = xfTex(uWear, vPaintUv, uWearX0, uWearX1).r;
          vec4 grunge = xfTex(uGrunge, vPaintUv, uGrungeX0, uGrungeX1);
          vec2 cuv = ${p?"vec2(vMapUv.x, 1.0 - vMapUv.y)":"vMapUv"}; // composite inputs' UVs
          // The weapon's composite input g_tAmbientOcclusion: R = occlusion, A = extra wear per area.
          vec4 aoIn = texture2D(uAo, cuv);
          // Each style sets: paintCol, painted (coverage before wear), kept (after wear), tough,
          // metallicPaint, paintRough.
          ${v}
          gPaint = painted * kept;
          gMetalPaint = metallicPaint;
          gPaintRough = paintRough;
          diffuseColor.rgb = mix(baseCol.rgb, paintCol, gPaint);
          gDbgRgb = vec3(-1.0);
          ${d===18?"gDbgRgb = baseCol.rgb;":""}
          ${d===22?"gDbgRgb = paintCol;":""}
          ${d===23?"gDbgRgb = texture2D(uMasks, cuv).rgb;":""}
          ${d===26?"gDbgRgb = xfTex(uPaint, vPaintUv, uPatX0, uPatX1).rgb;":""}
          ${d===27?"gDbgRgb = vec3(xfTex(uPaint, vPaintUv, uPatX0, uPatX1).a);":""}
          ${d?`gDbg = ${g}; diffuseColor.rgb = vec3(0.0);`:""}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          ${d?"totalEmissiveRadiance = gDbgRgb.x >= 0.0 ? gDbgRgb : vec3(gDbg);":""}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          // The stickers, in order (later ones on top; each one's sparkles add up). The screen derivatives are taken
          // here, in uniform control flow, and carried through each sticker's (affine) placement.
          vec2 stUvDx = dFdx(vStickerUv), stUvDy = dFdy(vStickerUv);
          vec3 stPDx = dFdx(-vViewPosition), stPDy = dFdy(-vViewPosition);
          for (int si = 0; si < STICKER_MAX; si++) {
            if (si >= uStCount) break;
            vec4 xf = uStickerXf[si];
            vec2 so = (vStickerUv - 0.5 - xf.xy) * max(abs(xf.z), 1e-4);
            float sa = xf.w * 6.28318, sc = cos(sa), ss = sin(sa);
            vec2 sk = vec2(so.x * sc - so.y * ss, so.x * ss + so.y * sc) + 0.5;
            if (all(greaterThanEqual(sk, vec2(0.0))) && all(lessThanEqual(sk, vec2(1.0)))) {
              vec4 sm = texture2D(uStickerMask, vMapUv);
              // A sticker is a decal over the surface: its frame is the geometry's normal, not the weapon's normal map
              // (the slide's serrations would streak the glitter).
              mat2 rot = mat2(sc, ss, -ss, sc);
              float scale = max(abs(xf.z), 1e-4);
              vec2 skDx = rot * (stUvDx * scale), skDy = rot * (stUvDy * scale);
              StickerOut so2 = stickerEval(si, sk, skDx, skDy, sm.r, sm.g, normalize(vViewPosition), nonPerturbedNormal, stTbnD(stPDx, stPDy, skDx, skDy, nonPerturbedNormal));
              float a = so2.alpha;
              normal = normalize(mix(normal, so2.normal, a));
              gStickerRough = gSticker > 0.0 ? mix(gStickerRough, so2.rough, a) : so2.rough;
              gStickerMetal = gSticker > 0.0 ? mix(gStickerMetal, so2.metal, a) : so2.metal;
              gStickerEmissive += so2.emissive * a;
              gSticker = 1.0 - (1.0 - gSticker) * (1.0 - a);
              diffuseColor.rgb = mix(diffuseColor.rgb, so2.color, a);
            }
          }
          if (uPearl != 0.0) {
            float pa = uPearl * (1.0 - dot(normalize(vViewPosition), normal)) * gPearlMask;
            vec3 a = diffuseColor.rgb, k = vec3(0.57735);
            float mx = max(a.r, max(a.g, a.b));
            float sat = mx == 0.0 ? 0.0 : (mx - min(a.r, min(a.g, a.b))) / mx;
            vec3 rot = a * cos(pa) + cross(k, a) * sin(pa) + k * dot(k, a) * (1.0 - cos(pa));
            diffuseColor.rgb = mix(vec3(dot(a, vec3(0.2125, 0.7154, 0.0721))), rot, pow(sat, 0.125));
          }
          // csgo_weapon's glitter (S_GLITTER): glitter normals (point-sampled, tiled by g_fGlitterScale) tilt the normal;
          // sin(reflect(V, N') · k) makes rainbow sparkles, added to the color; the albedo brightens, the roughness drops.
          float gAmt = gPearlMask * min(1.0, uGlitter);
          if (gAmt > 0.0) {
            vec3 V = normalize(vViewPosition);
            vec2 guv = vMapUv * 1.75 * uGlitterScale;
            vec4 gs = texelFetch(uGlitterNormal, ivec2(fract(guv) * vec2(textureSize(uGlitterNormal, 0))), 0);
            vec3 gn = normalize(gs.xyz * 2.0 - 1.0);
            vec3 tilt = gn * gn.z;
            vec3 np = normal;
            #ifdef USE_NORMALMAP_TANGENTSPACE
              np = normalize(normal + tbn * vec3(tilt.xy, 0.0));
            #endif
            vec3 sp = sin(reflect(V, np) * mix(12.0, 5.6, uGlitterSpread));
            float th = mix(0.99, 0.8, uGlitterSpread), inv = 1.0 / (1.0 - th);
            vec3 hi = max(vec3(0.0), sp - th) * inv;
            vec3 lo = max(vec3(0.0), -sp - th) * inv;
            vec3 Lw = vec3(0.2125, 0.7154, 0.0721);
            vec3 c = vec3(pow(dot(clamp(-sp, 0.0, 1.0), Lw), 4.0)) + vec3(dot(clamp(0.15 - sp, 0.0, 1.0), Lw) * max(0.0, uGlitterBalance))
              + (hi + pow(hi.yzx + lo * max(0.0, -uGlitterBalance), vec3(4.0 - 3.5 * max(0.0, uGlitterSpread)))) * 4.0 * max(0.0, 1.0 - uGlitterBalance);
            gGlitter = (c * 0.05 + c * normalize(max(vec3(0.0003), diffuseColor.rgb)) * 1.06 * 0.95) * gs.a * max(0.0, dot(V, normal)) * uGlitter * gPearlMask;
            float k = gAmt * gs.a * abs(1.0 - tilt.z);
            diffuseColor.rgb *= mix(1.0 + k * 2.5, 1.0, smoothstep(0.0, 0.8, dot(diffuseColor.rgb, Lw)));
            roughnessFactor *= 1.0 - k * 0.25;
            metalnessFactor = max(metalnessFactor, k * 0.5 * gAmt);
          }
          ${$l}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          // (the game scales the sparkles by the diffuse lighting there; roughly the scene's here)
          totalEmissiveRadiance += gGlitter * 0.8 + gStickerEmissive * 2.5;`).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
          if (uIrid > 0.5) {
            vec3 V = normalize(vViewPosition);
            // (the second term uses a per-view vector of the game's; the camera's forward axis here)
            float h = fract((dot(V, normalize(vNormal)) + dot(V, vec3(0.0, 0.0, -1.0))) * uIridScale + uIridHue) * 6.0;
            float sec = floor(h), f = h - sec, g = 1.0 - f;
            vec3 hue = sec == 0.0 ? vec3(1.0, f, 0.0) : sec == 1.0 ? vec3(g, 1.0, 0.0) : sec == 2.0 ? vec3(0.0, 1.0, f)
              : sec == 3.0 ? vec3(0.0, g, 1.0) : sec == 4.0 ? vec3(f, 0.0, 1.0) : vec3(1.0, 0.0, g);
            vec3 s0 = material.specularColor;
            float l = dot(s0, vec3(0.2125, 0.7154, 0.0721));
            vec3 hn = normalize(max(hue, vec3(0.001)));
            vec3 irid = hn * min(l / dot(hn, vec3(0.2125, 0.7154, 0.0721)), 3.0 * l * max(hue.r, max(hue.g, hue.b)));
            material.specularColor = clamp(mix(s0, irid, uIridStrength * gPearlMask), 0.0, 1.0);
          }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          ${m?"roughnessFactor = texture2D(roughnessMap, vRoughnessMapUv).r;":""}
          roughnessFactor = gRoughOv >= 0.0 ? gRoughOv : mix(roughnessFactor, gPaintRough, gPaint);
          roughnessFactor = mix(roughnessFactor, gStickerRough, gSticker);`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          #ifdef USE_ROUGHNESSMAP
            metalnessFactor = texture2D(roughnessMap, vRoughnessMapUv).${m?"g":"b"};
          #endif
          metalnessFactor = gMetalOv >= 0.0 ? gMetalOv : mix(metalnessFactor, gMetalPaint, gPaint);
          metalnessFactor = mix(metalnessFactor, gStickerMetal, gSticker);
          ${d===19||d===20?`gDbgRgb = vec3(texture2D(${d===19?"roughnessMap, vRoughnessMapUv).r":"roughnessMap, vRoughnessMapUv).g"});`:""}
          ${d===24?"gDbgRgb = vec3(metalnessFactor);":d===25?"gDbgRgb = vec3(roughnessFactor);":""}
          ${d?"metalnessFactor = 0.0; roughnessFactor = 1.0;":""}`)}}item;opts;composite;material;u;wearAmount=.15;seed=0;static preparePaintUv(e,n=!1){const a=e.getAttribute("uv1");e.setAttribute("uvPaint",n&&a?a:e.getAttribute("uv")),e.setAttribute("uvSticker",a??e.getAttribute("uv"))}setStickers(e){const n=e?.list.slice(0,Pt)??[];this.u.uStCount.value=n.length,e&&(this.u.uStickerMask.value=e.mask,n.forEach((a,o)=>{jn(this.u,o,a.def,e.textures,a.wear),this.u.uStickerXf.value[o].set(a.offset[0],a.offset[1],a.scale,a.rotation)}))}setFloat(e){this.u.uWearAmount.value=e,this.wearAmount=e,this.recomposite()}recomposite(){const e=this.item;if(!this.composite||!e.rollPlan)return;const n={g_flWearAmount:this.wearAmount,g_nRandomSeed:this.seed};for(const[a,o]of Object.entries(Vo(this.seed,e.rollPlan)))n[a]=o.length===1?o[0]:o;this.composite.update(n)}setSeedNumber(e){this.seed=e,this.recomposite()}setSeed(e){const n=this.item,a=n.uvScale??1,o=n.ignoreWeaponSizeScale??!0;[this.u.uWearX0.value,this.u.uWearX1.value]=Ua(e.wear,a,o),[this.u.uGrungeX0.value,this.u.uGrungeX1.value]=Ua(e.grunge,a,o);const[s,r]=n.rollPlan?Ke(n.patternScale??1,e.patternRot,[e.patternX,e.patternY],a,o):n.style==="airbrush"?Ke(this.opts.patternScale??n.patternScale,0,[this.opts.patternOffsetX??n.patternOffsetX,e.patternY],a,o):n.style==="multi"?Ke(n.patternScale,e.patternRot,[e.patternX,e.patternY],a,o):Ke(1,0,[0,0],a,o);this.u.uPatX0.value=s,this.u.uPatX1.value=r}dispose(){this.material.dispose(),this.composite?.dispose()}}const Vl=[[/^shoot_empty$|^dryfire$/,()=>"Dry fire"],[/^shoot_alt(\d*)$/,()=>"Alt fire"],[/^shoot_left(last|\d+)$/,t=>t[1]==="last"?"Fire left (last)":"Fire left"],[/^shoot_right(last|\d+)$/,t=>t[1]==="last"?"Fire right (last)":"Fire right"],[/^shoot\d*$/,()=>"Fire"],[/^light_hit(\d*)$/,t=>`Slash ${t[1]||1}`],[/^light_miss(\d*)$/,t=>`Slash miss ${t[1]||1}`],[/^light_backstab(\d*)$/,t=>t[1]&&t[1]!=="1"?`Backstab slash ${t[1]}`:"Backstab slash"],[/^heavy_hit(\d*)$/,()=>"Stab"],[/^heavy_miss(\d*)$/,()=>"Stab miss"],[/^heavy_backstab(\d*)$/,()=>"Backstab stab"]];function ql(t){for(const[e,n]of Vl){const a=e.exec(t);if(a)return n(a)}return t}const Ga=[/^shoot\d*$/,/^shoot_alt/,/^shoot_left\d/,/^shoot_leftlast/,/^shoot_right\d/,/^shoot_rightlast/,/^shoot_empty$|^dryfire$/,/^light_hit/,/^light_miss/,/^heavy_hit/,/^heavy_miss/,/^light_backstab/,/^heavy_backstab/];function Hl(t){const e=n=>{const a=Ga.findIndex(o=>o.test(n));return a<0?Ga.length:a};return[...t].sort((n,a)=>e(n.name)-e(a.name)||n.name.localeCompare(a.name))}function Kl(t){const e=t.filter(o=>/^shoot\d*$/.test(o.name));if(e.length)return e.slice(0,1);const n=["shoot_left1","shoot_right1"].map(o=>t.find(s=>s.name===o)).filter(o=>!!o);if(n.length===2)return n;const a=t.filter(o=>/^light_hit\d*$/.test(o.name));return a.length?a:t.slice(0,1)}function Yl(t){return t.find(e=>/^shoot_alt/.test(e.name))??t.find(e=>/^heavy_hit/.test(e.name))}const Ql={weapon_ak47:.1,weapon_m4a1:.0909,weapon_m4a1_silencer:.0909,weapon_aug:.0909,weapon_sg556:.0909,weapon_famas:.09,weapon_galilar:.09,weapon_mac10:.075,weapon_mp9:.07,weapon_mp7:.08,weapon_mp5sd:.0769,weapon_ump45:.0909,weapon_p90:.07,weapon_bizon:.08,weapon_m249:.08,weapon_negev:.0592,weapon_cz75a:.1},Xn=8,Zl=4,Ho={value:Array.from({length:Xn},()=>new B(0,1,0,0))},Jl=`
uniform vec4 uBarnDepth[ ${Xn} ];
float barnDepthFade( float z, vec4 b ) {
  float far = b.x + b.y;
  if ( z <= b.x || z >= far ) return 0.0;
  float ndc = far / b.y * ( 1.0 - b.x / z );
  float fade = 1.0;
  if ( b.w > 0.0 ) fade *= smoothstep( 0.0, 1.0, ndc * ( b.x + b.w * b.y ) / ( far * b.w ) );
  if ( b.z > 0.0 ) fade *= smoothstep( 0.0, 1.0, ( 1.0 - ndc ) * ( b.x + ( 1.0 - b.z ) * b.y ) / ( b.x * b.z ) );
  return fade;
}
`,Ko="light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );",ec=`if ( spotLight.decay < 0.0 ) light.color *= barnDepthFade( lightDistance * angleCos, uBarnDepth[ int( - spotLight.decay - 0.5 ) ] ) / max( lightDistance * lightDistance, 0.0001 );
			else ${Ko}`;function tc(){return Jl+Dn.lights_pars_begin.replace(Ko,ec)}const ge=t=>{const e=Math.min(Math.max(t,0),1);return e*e*(3-2*e)};function Sn(t,e,n,a){const o=Math.abs(t),s=Math.abs(e);if(o>=1||s>=1)return 0;const r=1-n[0],i=1-n[1];if(a===0)return(r>=1?1:ge((1-o)/(1-r)))*(i>=1?1:ge((1-s)/(1-i)));const l=2/a,f=-.5*a,c=r*i*Math.pow(Math.max(Math.pow(i*o,l)+Math.pow(r*s,l),1e-38),f),u=Math.pow(Math.max(Math.pow(o,l)+Math.pow(s,l),1e-38),f);return c<u?ge((1-u)/(c-u)):u>1?1:0}function nc(t,e,n,a,o){const s=e+n;if(t<=e||t>=s)return 0;const r=s/n*(1-e/t);let i=1;return o>0&&(i*=ge(r*(e+o*n)/(s*o))),a>0&&(i*=ge((1-r)*(e+(1-a)*n)/(e*a))),i}const de=256,ja=new Map;function ac(t,e){const n=t.tan,a=t.center??[0,0],o=t.soft??[0,0],s=t.roundness??0,r=[n,a,o,s,e].join();let i=ja.get(r);if(i)return i;const l=new Uint8Array(de*de*4);for(let f=0;f<de;f++)for(let c=0;c<de;c++){const u=(c+.5)/de*2-1,m=(f+.5)/de*2-1,d=Math.round(Sn(-u*e/n[0]-a[0],m*e/n[1]-a[1],o,s)*255);l.set([d,d,d,255],(f*de+c)*4)}return i=new Ft(l,de,de,Hs),i.minFilter=i.magFilter=Le,i.needsUpdate=!0,ja.set(r,i),i}const Ve=t=>new k(t[0],t[1],t[2]);function oc(t,e,n,a,o=!0){const s=new fe().setRGB(e.color[0],e.color[1],e.color[2]),r=Ve(e.position),i=Ve(e.forward),l=n.clone().sub(r);let f;if(e.type==="barn"){const c=e.tan,u=e.center??[0,0],m=e.near,d=Math.atan(Math.hypot(c[0]*(1+Math.abs(u[0])),c[1]*(1+Math.abs(u[1])))*1.06),h=Math.tan(d),p=new yt(s,e.intensity*Math.PI,0,d,.02,2);if(a>=0)p.decay=-(a+1),o?p.map=ac(e,h):(p.angle=Math.atan(Math.max(c[0],c[1])),p.penumbra=Math.min(Math.max(((e.soft??[0,0])[0]+(e.soft??[0,0])[1])/2,.02),1)),p.shadow.camera.near=.01,p.shadow.camera.far=m+e.range,p.userData.barnUp=Ve(e.up),Ho.value[a].set(m,e.range,e.skirt,e.skirtNear??0);else{const v=Ve(e.up),g=v.clone().cross(i),_=l.dot(i),x=_>0?Sn(m*l.dot(g)/_/(c[0]*m)-u[0],m*l.dot(v)/_/(c[1]*m)-u[1],e.soft??[0,0],e.roundness??0):0;p.intensity*=x*nc(_,m,e.range,e.skirt,e.skirtNear??0)}p.position.copy(r),p.target.position.copy(r).add(i),t.add(p.target),f=p}else if(e.type==="ortho"){const c=Ve(e.up),u=c.clone().cross(i),m=l.dot(i),d=m/e.range,h=e.half,p=e.shear??[0,0],v=e.skirtNear??0,g=m>0&&m<e.range,_=g?Sn((l.dot(u)-p[0]*d)/h[0],(l.dot(c)-p[1]*d)/h[1],e.soft??[0,0],e.roundness??0):0,x=g?(v>0?ge(d/v):1)*(e.skirt>0?ge((1-d)/e.skirt):1):0,P=new tt(s,e.brightness*Math.PI*_*x);P.position.copy(i).negate(),P.target.position.set(0,0,0),t.add(P.target),f=P}else{const c=l.length(),u=c<e.range?ge((e.range-c)/Math.max(e.skirt*e.range,1e-6)):0;let m=1;const d=e.outer??180;if(d<180&&c>0){const p=Math.cos(G.degToRad(d)),v=(e.inner??0)>0?Math.cos(G.degToRad(Math.min(e.inner,d-.001))):1;m=Math.min(Math.max((l.dot(i)/c-p)/Math.max(v-p,1e-7),0),1)}const h=new So(s,e.intensity*Math.PI*u*m,0,2);h.position.copy(r),f=h}f.userData.lightKind=e.kind,f.userData.baseIntensity=f.intensity,t.add(f)}const sc={weapon_awp:"7",weapon_aug:"3",weapon_sg556:"4",weapon_ssg08:"6",weapon_ak47:"4",weapon_m4a1_silencer:"6",weapon_famas:"4",weapon_g3sg1:"5",weapon_galilar:"3",weapon_m4a1:"4",weapon_scar20:"5",weapon_mp5sd:"3",weapon_xm1014:"4",weapon_m249:"6",weapon_ump45:"3",weapon_bizon:"3",weapon_mag7:"3",weapon_nova:"5",weapon_sawedoff:"3",weapon_negev:"5",weapon_usp_silencer:"2",weapon_elite:"2",weapon_tec9:"2",weapon_revolver:"2",weapon_c4:"3",weapon_taser:"0"},rc=/^weapon_(glock|hkp2000|p250|fiveseven|cz75a|deagle)$/,ic=/^weapon_(mac10|mp9|mp7|p90)$/;function lc(t){return sc[t]??(rc.test(t)?"0":ic.test(t)?"2":"3")}function lt(t,e,n=Math.PI){const a=new O().setFromAxisAngle(new k(0,1,0),G.degToRad(e)),o=[];for(let f=0;f<400;f++){const c=1-2*(f+.5)/400,u=Math.sqrt(1-c*c),m=f*2.399963;o.push(new k(Math.cos(m)*u,c,Math.sin(m)*u))}const s=f=>{const c=f.clone().applyQuaternion(a);return[0,1,2].map(m=>c.x*c.x*t[c.x>=0?0:1][m]+c.y*c.y*t[c.y>=0?2:3][m]+c.z*c.z*t[c.z>=0?4:5][m]).map(m=>m*Math.PI*n)},r=Array.from({length:9},(f,c)=>{const u=new vn;return u.coefficients[c].set(1,1,1),o.map(m=>u.getIrradianceAt(m,new k).x)}),i=new vn,l=o.map(s);for(let f=0;f<3;f++){const c=r.map(u=>[...r.map(m=>u.reduce((d,h,p)=>d+h*m[p],0)),u.reduce((m,d,h)=>m+d*l[h][f],0)]);for(let u=0;u<9;u++){let m=u;for(let d=u+1;d<9;d++)Math.abs(c[d][u])>Math.abs(c[m][u])&&(m=d);[c[u],c[m]]=[c[m],c[u]];for(let d=0;d<9;d++){if(d===u||c[u][u]===0)continue;const h=c[d][u]/c[u][u];for(let p=u;p<10;p++)c[d][p]-=h*c[u][p]}}for(let u=0;u<9;u++)i.coefficients[u].setComponent(f,c[u][u]===0?0:c[u][9]/c[u][u])}return i}const Pn={value:new B(0,0,0,0)};function cc(t){const{data:e,width:n,height:a}=t.image,o=e instanceof Uint16Array,s=h=>o?Qs.fromHalfFloat(e[h]):e[h],r=e.length/(n*a),i=Math.max(1,Math.floor(n/512));let l=0;const f=new k,c=new k;for(let h=0;h<a;h+=i){const p=(.5-(h+.5)/a)*Math.PI,v=Math.cos(p)*(Math.PI/a)*(2*Math.PI/n)*i*i;for(let g=0;g<n;g+=i){const _=((g+.5)/n-.5)*2*Math.PI,x=(h*n+g)*r,P=(s(x)*.2125+s(x+1)*.7154+s(x+2)*.0721)*v;c.set(Math.cos(p)*Math.cos(_),Math.sin(p),Math.cos(p)*Math.sin(_)),l+=P*.282095,f.addScaledVector(c,P*.488603)}}const u=l*.282095;if(u<=0)return new B(0,0,0,0);const m=f.multiplyScalar(.325735),d=Math.hypot(m.x,m.y,m.z,u);return m.multiplyScalar(Math.min(u*.99/d,1)),new B(m.x,m.y,m.z,u)}const uc=`
#ifdef USE_ENVMAP
uniform vec4 uEnvNormSH;
float envNormalization( vec3 normal ) {
  if ( uEnvDiffuse > 0.5 || uEnvNormSH.w <= 0.0 ) return 1.0;
  float baked = dot( vec4( envMapRotation * inverseTransformDirection( normal, viewMatrix ), 1.0 ), uEnvNormSH );
  if ( baked <= 0.0 ) return 1.0;
  float ambient = dot( getLightProbeIrradiance( lightProbe, normal ) / PI, vec3( 0.2125, 0.7154, 0.0721 ) );
  return min( ambient / baked, 1.0 );
}
#endif
`;function rn(t,e){t.traverse(n=>{if(n instanceof F){n.castShadow=n.receiveShadow=!0;for(const a of Array.isArray(n.material)?n.material:[n.material]){if(!(a instanceof le)||a.userData.envDiffusePatched)continue;a.userData.envDiffusePatched=!0;const o=a.onBeforeCompile,s=a.customProgramCacheKey();a.onBeforeCompile=(r,i)=>{o.call(a,r,i),r.uniforms.uEnvDiffuse=e,r.uniforms.uBarnDepth=Ho,r.uniforms.uEnvNormSH=Pn,r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform float uEnvDiffuse;`).replace("#include <lights_pars_begin>",tc()+uc).replace("#include <lights_fragment_maps>",Dn.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );","iblIrradiance += getIBLIrradiance( geometryNormal ) * uEnvDiffuse;").replace("radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );","radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * envNormalization( geometryNormal );"))},a.customProgramCacheKey=()=>s+"gameLight2",a.needsUpdate=!0}}})}function fc(t){return new Promise(e=>{const n=document.createElement("video");Object.assign(n,{muted:!0,loop:!0,playsInline:!0,autoplay:!0,preload:"auto"}),Object.assign(n.style,{position:"absolute",inset:"0",width:"100%",height:"100%",objectFit:"cover",pointerEvents:"none",zIndex:"0"});const a=s=>{clearTimeout(o),e(s)},o=setTimeout(()=>a(null),8e3);n.addEventListener("loadeddata",()=>a(n),{once:!0}),n.addEventListener("error",()=>a(null),{once:!0}),n.src=t})}const mc=.35,dc=1.6,hc=G.radToDeg(.004),Wa=t=>((t+180)%360+360)%360-180;class pc{constructor(e,n,a){this.camera=e,this.holder=n,a.addEventListener("pointerdown",s=>{this.drag&&(this.drag.dragging=!0,this.drag.last=[s.clientX,s.clientY],a.setPointerCapture(s.pointerId))}),a.addEventListener("pointermove",s=>{const r=this.drag;r?.dragging&&(r.yaw=Wa(r.yaw+(s.clientX-r.last[0])*.4),r.pitch=G.clamp(r.pitch+(s.clientY-r.last[1])*.4,-45,45),r.last=[s.clientX,s.clientY])});const o=()=>{this.drag&&(this.drag.dragging=!1)};a.addEventListener("pointerup",o),a.addEventListener("pointercancel",o),a.addEventListener("wheel",s=>{this.drag&&(s.preventDefault(),this.dolly=G.clamp(this.dolly*Math.exp(s.deltaY*.001),mc,dc),this.placeCamera())},{passive:!1})}camera;holder;probe=new Ks(new vn,0);envDiffuse={value:1};ambientScale=1;probeOn=!1;drag=null;fov=35;base=new k;dolly=1;faceYaw=0;setProbe(e){this.probeOn=e,this.probe.intensity=e?this.ambientScale:0}get ambientOn(){return this.probeOn}setAmbientScale(e){this.ambientScale=e,this.setProbe(this.probeOn)}sunOnly=!1;get active(){return this.drag!==null}enter(e,n,a,o="weapon"){this.drag||(this.drag={yaw:0,pitch:0,dragging:!1,last:[0,0]},this.dolly=1);const s=e.data.weapon,r=s.rigs?.[o]??s.rigs?.weapon??null,i=r?.camera??s.cameras[lc(n)]??s.cameras[3]??Object.values(s.cameras)[0];e.setGameCamera(i.position,i.forward),this.sunOnly=!r&&!!a?.sunOnly,r?e.useRig(r,s.anchor.position,new Be().setFromObject(this.holder).getBoundingSphere(new Ys).radius):a?.sunOnly?e.useLights([],[],s.sun??null):e.useLights(s.lights??[],s.sceneLights??[],s.sun??null),rn(this.holder,this.envDiffuse);const l=r?r.ambientCube:s.ambientCube;l?(this.probe.sh.copy(r?lt(l,r.yaw,1):lt(l,s.anchor.yaw)),this.setProbe(!0),this.envDiffuse.value=0):(this.setProbe(!1),this.envDiffuse.value=1),this.fov=i.fov;const f=new O().setFromAxisAngle(new k(0,1,0),-G.degToRad(s.anchor.yaw)),c=new k(...i.position).sub(new k(...s.anchor.position)).applyQuaternion(f),u=new k(...i.forward).applyQuaternion(f);if(a&&c.copy(u).negate().multiplyScalar(c.length()),this.faceYaw=a?.face?G.radToDeg(Math.atan2(c.x,c.z))+(a.turn??0):0,a?.studio){const m=Math.tan(G.degToRad(i.fov/2))*Math.min(1,1.7777777777777777/this.camera.aspect);c.setLength(a.studio.distance*Math.tan(G.degToRad(a.studio.fov/2))/m)}else a&&c.setLength(a.radius/Math.sin(G.degToRad(i.fov/2))*1.25);this.base.copy(c),this.camera.position.copy(c),this.camera.up.set(0,1,0),this.camera.lookAt(c.clone().add(u)),this.placeCamera(),this.fitFov(),this.camera.updateMatrixWorld()}fpLit=!1;get gameLit(){return this.active||this.fpLit}lightFirstPerson(e){const n=e?.data.weapon;if(this.fpLit=!!e&&!!n,!e||!n){this.setProbe(!1),this.envDiffuse.value=1;return}const a=n.rigs?.character??null;a?e.useRig({...a,lights:[]},n.anchor.position):e.useLights([],[],n.sun??null),rn(this.holder,this.envDiffuse);const o=a?a.ambientCube:n.ambientCube;if(o){const[s,,r]=e.data.camera.forward,i=G.radToDeg(Math.atan2(s,r));this.probe.sh.copy(a?lt(o,i,1):lt(o,i)),this.setProbe(!0),this.envDiffuse.value=0}}patchAdded(){this.gameLit&&rn(this.holder,this.envDiffuse)}exit(e){return this.drag?(this.drag=null,this.setProbe(!1),this.envDiffuse.value=1,e&&(e.setGameCamera(e.data.camera.position,e.data.camera.forward),e.useLights(e.data.lights,e.data.sceneLights??[])),this.holder.quaternion.identity(),!0):!1}fitFov(){if(!this.drag)return;const e=Math.tan(G.degToRad(this.fov/2))*Math.min(1,16/9/this.camera.aspect);this.camera.fov=G.radToDeg(2*Math.atan(e)),this.camera.updateProjectionMatrix()}flip(){this.drag&&(this.reset(),this.drag.yaw=180)}reset(){this.drag&&(this.drag.yaw=0,this.drag.pitch=0,this.dolly=1,this.placeCamera())}placeCamera(){this.camera.position.copy(this.base).multiplyScalar(this.dolly),this.camera.updateMatrixWorld()}step(e=!1){if(!this.drag)return;e&&!this.drag.dragging&&(this.drag.yaw=Wa(this.drag.yaw+hc));const{yaw:n,pitch:a}=this.drag,o=new k(1,0,0).applyQuaternion(this.camera.quaternion);this.holder.quaternion.setFromAxisAngle(o,G.degToRad(a)).multiply(new O().setFromAxisAngle(new k(0,1,0),G.degToRad(n+this.faceYaw)))}}let $a=null;function gc(t){return $a??=fetch(t+"scenes.json").then(e=>e.json()).then(e=>new Map(e.map(n=>[n.id,n]))).catch(()=>new Map),$a}function vc(t){const e=t.getAttribute("uv1");if(!e)return!1;for(let n=0;n<e.count;n++)if(e.getX(n)!==0||e.getY(n)!==0)return!0;return!1}function _c(t,e){const n=t.userData.layer2,a=t.sheenColorMap,o=n.modulated?t.clearcoatMap:null;if(t.sheen=0,t.sheenColorMap=null,t.clearcoat=0,t.clearcoatMap=null,!a||!t.map||!e.getAttribute("_texcoord_4"))return;const s={layer2Map:{value:a},layer2Mod:{value:o},layer2Params:{value:new k(Math.max(n.softness,.01),n.scale[0]??1,n.scale[1]??1)}},r=t.onBeforeCompile,i=t.customProgramCacheKey();t.onBeforeCompile=(l,f)=>{r.call(t,l,f),Object.assign(l.uniforms,s),l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 _texcoord_4;
varying float vLayerBlend;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vLayerBlend = _texcoord_4.x;`),l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
varying float vLayerBlend;
uniform sampler2D layer2Map;
uniform sampler2D layer2Mod;
uniform vec3 layer2Params;`).replace("#include <map_fragment>",`#include <map_fragment>
{
  float w = clamp(vLayerBlend, 0.0, 1.0);
  ${o?`float m = texture2D(layer2Mod, vMapUv).g;
  w = smoothstep(m - layer2Params.x, m + layer2Params.x, w);`:""}
  vec4 c2 = texture2D(layer2Map, vMapUv * layer2Params.yz);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * c2.rgb, w);
}`)},t.customProgramCacheKey=()=>i+"layer2"+(o?"m":"")}function Xa(t,e,n=1,a="item"){const o=new fe().setRGB(e.color[0],e.color[1],e.color[2],ue),s=e.lumens/(4*Math.PI)*wc*n,r=e.type==="spot"?new yt(o,s,e.range*1.5,Math.PI/3,.7,2):new So(o,s,e.range*1.5,2);r.position.set(e.position[0],e.position[1],e.position[2]),r instanceof yt&&(r.target.position.copy(r.position).add(new k(e.direction[0],e.direction[1],e.direction[2])),t.add(r.target)),r.userData.lightKind=a,r.userData.baseIntensity=r.intensity,t.add(r)}const xc=.4,yc=.25,wc=2.5;class Vn{constructor(e){this.data=e;const n=e.camera,a=new k(...n.position),o=a.clone().add(new k(...n.forward)),s=new N().lookAt(a,o,new k(0,1,0));s.setPosition(a),this.cameraInverse=s.invert(),this.root.matrixAutoUpdate=!1,this.lights.matrixAutoUpdate=!1,this.sceneLights.matrixAutoUpdate=!1}data;root=new Q;lights=new Q;sceneLights=new Q;cameraInverse;disposables=[];fogUniforms={fogEnv:{value:null},fogInverse:{value:new Zs},fogParams:{value:new B(0,1,1,0)},fogLod:{value:0}};static async load(e,n,a,o=!1){const s=new Vn(a);if(o)return s.useLights(a.lights,a.sceneLights??[]),s;const[r,i]=await Promise.all([e.loadAsync(n+a.glb),a.lightmap?new Po().loadAsync(n+a.lightmap).catch(()=>null):Promise.resolve(null)]);i&&(i.channel=1,i.flipY=!1,s.disposables.push(()=>i.dispose()));const l=a.exposure??1,f=[];r.scene.traverse(u=>{u instanceof rt&&f.push(u)});for(const u of f)u.removeFromParent();r.scene.traverse(u=>{if(!(u instanceof F))return;const m=u.material;m.userData?.layer2&&_c(m,u.geometry);const d=m.userData?.vmat;if((d?.ShaderName==="csgo_foliage.vfx"||d?.IntParams?.F_VERTEX_ANIMATION)&&(m.vertexColors=!1),d?.ShaderName==="csgo_effects.vfx"){const h=d.VectorParams?.g_vColorTint??[1,1,1],p=(d.FloatParams?.g_flColorBoost??1)*(d.FloatParams?.g_flOpacityScale??1)*yc;u.material=new Js({map:m.map,color:new fe().setRGB(h[0]*p,h[1]*p,h[2]*p,ue),blending:Mo,transparent:!0,depthWrite:!1,side:zt,name:m.name}),u.renderOrder=1,s.effectFade(u.material,d.FloatParams??{}),m.dispose()}else if(d?.IntParams?.F_SELF_ILLUM&&m.emissiveMap){const h=d.VectorParams?.g_vSelfIllumTint??[1,1,1],p=(d.FloatParams?.g_flSelfIllumBrightness??1)*(d.FloatParams?.g_flSelfIllumScale??1);m.emissive.setRGB(h[0],h[1],h[2],ue),m.emissiveIntensity=Math.max(p,1)}else if(i&&vc(u.geometry)){d?.IntParams?.F_METALNESS_TEXTURE||(m.metalnessMap=null,m.metalness=d?.FloatParams?.g_flMetalness??0),m.lightMap=i,m.lightMapIntensity=l*Math.PI,m.envMapIntensity=l;const h=m.onBeforeCompile,p=m.customProgramCacheKey();m.onBeforeCompile=(v,g)=>{h.call(m,v,g),v.fragmentShader=v.fragmentShader.replace("#include <lights_fragment_maps>",Dn.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""))},m.customProgramCacheKey=()=>p+"inspect-lightmapped"}else"envMapIntensity"in m&&(m.envMapIntensity=l);s.disposables.push(()=>{u.geometry.dispose(),u.material.dispose()})});const c=a.fog?.cubemap;if(c&&c.opacity>0){s.fogUniforms.fogParams.value.set(c.start,Math.max(c.end,c.start+1),c.falloff,c.opacity),s.fogUniforms.fogLod.value=c.lodBias;const u=new Set;r.scene.traverse(m=>{m instanceof F&&u.add(m.material)});for(const m of u)s.addFog(m)}return s.root.add(r.scene),s.useLights(a.lights,a.sceneLights??[]),s}effectFade(e,n){const a={value:new k((n.g_flFadeDistance??0)*.0254,n.g_flFadeFalloff??1,n.g_flFresnelExponent??0)},o=e.onBeforeCompile;e.onBeforeCompile=(s,r)=>{o.call(e,s,r),s.uniforms.effectFade=a,s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vEffectWorld;
varying vec3 vEffectNormal;`).replace("#include <project_vertex>",`#include <project_vertex>
vEffectWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vEffectNormal = normalize(mat3(modelMatrix) * normal);`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vEffectWorld;
varying vec3 vEffectNormal;
uniform vec3 effectFade;`).replace("#include <opaque_fragment>",`{
  vec3 toCamera = cameraPosition - vEffectWorld;
  float near = effectFade.x > 0.0 ? pow(clamp(length(toCamera) / effectFade.x, 0.0, 1.0), effectFade.y) : 1.0;
  float facing = effectFade.z > 0.01 ? pow(abs(dot(normalize(vEffectNormal), normalize(toCamera))), effectFade.z) : 1.0;
  outgoingLight *= near * facing;
}
#include <opaque_fragment>`)},e.customProgramCacheKey=()=>"inspect-effect"}useLights(e,n,a=null){this.clearLights();for(const o of e)Xa(this.lights,o,1,"item");for(const o of n)Xa(this.sceneLights,o,xc,"scene");if(a&&a.brightness>0){const o=new tt(new fe().setRGB(a.color[0],a.color[1],a.color[2],ue),a.brightness*Math.PI);o.position.set(-a.direction[0],-a.direction[1],-a.direction[2]),o.target.position.set(0,0,0),o.userData.lightKind="sun",o.userData.baseIntensity=o.intensity,this.sceneLights.add(o,o.target)}this.applyLightScales()}useRig(e,n,a=0){this.clearLights();const o=new k(n[0],n[1]+.3048,n[2]),s=e.lights.filter(i=>i.type==="barn").sort((i,l)=>(l.atItem??0)-(i.atItem??0)).slice(0,Xn);for(const i of e.lights)oc(i.kind==="item"?this.lights:this.sceneLights,i,o,s.indexOf(i),s.indexOf(i)<Zl);const r=e.sun;if(r&&r.brightness>0){const i=new tt(new fe().setRGB(r.color[0],r.color[1],r.color[2]),r.brightness*(r.visibility??1)*Math.PI);if(i.position.set(-r.direction[0],-r.direction[1],-r.direction[2]),i.target.position.set(0,0,0),a>0){const l=new k(n[0],n[1],n[2]),f=a*1.15;i.target.position.copy(l),i.position.copy(l).addScaledVector(new k(r.direction[0],r.direction[1],r.direction[2]),-f*3),i.castShadow=!0;const c=i.shadow.camera;c.left=c.bottom=-f,c.right=c.top=f,c.near=f,c.far=f*5,i.shadow.mapSize.set(2048,2048),i.shadow.bias=-2e-4,i.shadow.normalBias=a*.004,i.shadow.radius=2}i.userData.lightKind="sun",i.userData.baseIntensity=i.intensity,this.sceneLights.add(i,i.target)}this.aimBarnLights(),this.applyLightScales()}clearLights(){for(const e of[this.lights,this.sceneLights])for(const n of[...e.children])e.remove(n),n instanceof rt&&n.dispose()}aimBarnLights(){for(const e of[this.lights,this.sceneLights])for(const n of e.children){const a=n.userData.barnUp;a&&n instanceof yt&&n.shadow.camera.up.copy(a).transformDirection(this.root.matrix)}}lightScales={sun:1,item:1,scene:1};setLightScales(e){this.lightScales={...e},this.applyLightScales()}lightKinds(){const e=new Set;for(const n of[this.lights,this.sceneLights])for(const a of n.children){const o=a.userData.lightKind;o&&a instanceof rt&&a.userData.baseIntensity>0&&e.add(o)}return e}applyLightScales(){for(const e of[this.lights,this.sceneLights])for(const n of e.children){const a=n.userData.lightKind;a&&n instanceof rt&&(n.intensity=n.userData.baseIntensity*this.lightScales[a])}}setGameCamera(e,n){const a=new k(...e),o=new N().lookAt(a,a.clone().add(new k(...n)),new k(0,1,0));o.setPosition(a),this.cameraInverse=o.invert()}setFogEnvironment(e){this.fogUniforms.fogEnv.value=e}addFog(e){const n=this.fogUniforms,a=e.onBeforeCompile,o=e.customProgramCacheKey();e.onBeforeCompile=(s,r)=>{a.call(e,s,r),Object.assign(s.uniforms,n),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFogWorld;`).replace("#include <project_vertex>",`#include <project_vertex>
vFogWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFogWorld;
uniform sampler2D fogEnv;
uniform mat3 fogInverse;
uniform vec4 fogParams;
uniform float fogLod;`).replace("#include <tonemapping_fragment>",`{
  vec3 ray = vFogWorld - cameraPosition;
  float f = pow(clamp((length(ray) - fogParams.x) / (fogParams.y - fogParams.x), 0.0, 1.0), fogParams.z) * fogParams.w;
  vec3 d = normalize(fogInverse * ray);
  vec2 uv = vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
  vec3 fogColor = textureLod(fogEnv, uv, fogLod * 4.0 + (1.0 - f) * 3.0).rgb;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, f);
}
#include <tonemapping_fragment>`)},e.customProgramCacheKey=()=>o+"inspect-fog",e.needsUpdate=!0}place(e){return this.root.matrix.multiplyMatrices(e,this.cameraInverse),this.root.matrixWorldNeedsUpdate=!0,this.lights.matrix.copy(this.root.matrix),this.lights.matrixWorldNeedsUpdate=!0,this.sceneLights.matrix.copy(this.root.matrix),this.sceneLights.matrixWorldNeedsUpdate=!0,this.aimBarnLights(),this.fogUniforms.fogInverse.value.setFromMatrix4(this.root.matrix).invert(),new O().setFromRotationMatrix(this.root.matrix)}dispose(){this.root.removeFromParent(),this.lights.removeFromParent(),this.sceneLights.removeFromParent();for(const e of this.disposables)e()}}const ln=280,bc=650,kc=1400,Sc=t=>new Promise(e=>setTimeout(e,t));class Pc{el=document.createElement("div");constructor(e){Object.assign(this.el.style,{position:"absolute",inset:"0",zIndex:"1",pointerEvents:"none",opacity:"0",visibility:"hidden",background:"radial-gradient(ellipse at 50% 60%, rgb(25 25 24 / 0.55), rgb(8 8 8 / 0.92) 75%)",backdropFilter:"blur(18px) saturate(1.2)",transition:`opacity ${ln}ms ease-out`}),this.el.addEventListener("transitionend",()=>{this.el.style.opacity==="0"&&(this.el.style.visibility="hidden")}),e.appendChild(this.el)}async cover(){this.el.style.opacity!=="1"&&(this.el.style.visibility="visible",this.el.style.transition=`opacity ${ln}ms ease-out`,this.el.offsetWidth,this.el.style.opacity="1",await Sc(ln))}reveal(e){e&&(e.style.transform="scale(1.06)",e.style.transition="none",e.offsetWidth,e.style.transition=`transform ${kc}ms cubic-bezier(0.22, 1, 0.36, 1)`,e.style.transform="scale(1)"),requestAnimationFrame(()=>{this.el.style.transition=`opacity ${bc}ms cubic-bezier(0.4, 0, 0.2, 1)`,this.el.style.opacity="0"})}dispose(){this.el.remove()}}class Mc extends An{constructor(e){super(),this.draw=e,this.needsSwap=!1}draw;render(e,n,a){e.setRenderTarget(a),e.clear(),this.draw()}}const Yo="varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",Cc=`
uniform sampler2D tDiffuse;
uniform float exposure;
uniform float toneMapScalar;
uniform vec2 thresholdParams;
uniform float bloomScale;
float max3(vec3 c) { return max(c.r, max(c.g, c.b)); }
vec3 fetchEncoded(ivec2 coord) {
  ivec2 c = clamp(coord, ivec2(0), textureSize(tDiffuse, 0) - 1);
  vec3 color = clamp(texelFetch(tDiffuse, c, 0).rgb, 0.0, 65504.0) * exposure;
  return color / (1.0 + max3(color));
}
vec3 threshold(vec3 color) {
  float lum = dot(color, vec3(0.3, 0.59, 0.11));
  return color * clamp(toneMapScalar * lum * thresholdParams.y + thresholdParams.x, 0.0, 1.0);
}
void main() {
  ivec2 base = ivec2(gl_FragCoord.xy) * 4 - 1;
  vec3 encoded[36];
  for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) encoded[y * 6 + x] = fetchEncoded(base + ivec2(x, y));
  vec3 taps[25];
  for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) {
    vec3 a = (encoded[y * 6 + x] + encoded[y * 6 + x + 1] + encoded[(y + 1) * 6 + x] + encoded[(y + 1) * 6 + x + 1]) * 0.25;
    taps[y * 5 + x] = threshold(a / (1.0 - max3(a)));
  }
  vec3 center = (taps[6] + taps[8] + taps[16] + taps[18]) * 0.25;
  vec3 tl = (taps[0] + taps[2] + taps[10] + taps[12]) * 0.25;
  vec3 tr = (taps[2] + taps[4] + taps[12] + taps[14]) * 0.25;
  vec3 bl = (taps[10] + taps[12] + taps[20] + taps[22]) * 0.25;
  vec3 br = (taps[12] + taps[14] + taps[22] + taps[24]) * 0.25;
  gl_FragColor = vec4((center * 0.5 + (tl + tr + bl + br) * 0.125) * bloomScale, 1.0);
}
`,Rc=`
uniform sampler2D tSource;
uniform vec2 sourceTexel;
void main() { gl_FragColor = vec4(clamp(texture2D(tSource, gl_FragCoord.xy * 2.0 * sourceTexel).rgb, 0.0, 65504.0), 1.0); }
`,Tc=`
uniform sampler2D tSource;
uniform vec4 texelSize;
uniform vec2 direction;
void main() {
  float offsets[4] = float[4](-2.196197, -0.430063, 1.0, 2.196197);
  float weights[4] = float[4](0.121596, 0.529213, 0.227595, 0.121596);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 p = min(gl_FragCoord.xy + direction * offsets[i], texelSize.zw);
    sum += texture2D(tSource, p * texelSize.xy).rgb * weights[i];
  }
  gl_FragColor = vec4(sum, 1.0);
}
`,Dc=`
uniform sampler2D tSource;
uniform sampler2D tCurrent;
uniform vec4 scaleClamp;
uniform vec3 prevTint;
uniform vec3 currTint;
uniform float radius;
void main() {
  vec2 lo = min(scaleClamp.xy * (gl_FragCoord.xy - radius), scaleClamp.zw);
  vec2 hi = min(scaleClamp.xy * (gl_FragCoord.xy + radius), scaleClamp.zw);
  vec2 c = min(scaleClamp.xy * gl_FragCoord.xy, scaleClamp.zw);
  vec3 up = texture2D(tSource, c).rgb * 0.25
    + (texture2D(tSource, lo).rgb + texture2D(tSource, vec2(lo.x, hi.y)).rgb + texture2D(tSource, hi).rgb + texture2D(tSource, vec2(hi.x, lo.y)).rgb) * 0.0625
    + (texture2D(tSource, vec2(c.x, lo.y)).rgb + texture2D(tSource, vec2(c.x, hi.y)).rgb + texture2D(tSource, vec2(lo.x, c.y)).rgb + texture2D(tSource, vec2(hi.x, c.y)).rgb) * 0.125;
  gl_FragColor = vec4(up * prevTint + texture2D(tCurrent, gl_FragCoord.xy * scaleClamp.xy).rgb * currTint, 1.0);
}
`,ie=4,Ac=3.1,ct=(t,e)=>new Co({uniforms:e,vertexShader:Yo,fragmentShader:t,depthTest:!1,depthWrite:!1}),qe=()=>new ze(1,1,{type:Nt,minFilter:Le,magFilter:Le,depthBuffer:!1});class Ec extends An{constructor(e,n){super(),this.scale=n,this.needsSwap=!1;const a=Math.max(e.width??1,1e-4);this.thresholdMaterial=ct(Cc,{tDiffuse:{value:null},exposure:{value:1},toneMapScalar:{value:1},thresholdParams:{value:new H(-e.threshold/a,1/a)},bloomScale:{value:n}});const o=e.weights??[.2,.2,.2,.2,.2],s=e.tints??o.map(()=>[1,1,1]);this.tints=o.map((r,i)=>new k(...s[i]??[1,1,1]).multiplyScalar(r))}scale;output=qe();blurred=Array.from({length:ie},qe);scratch=Array.from({length:ie},qe);horizontal=Array.from({length:ie},qe);summed=Array.from({length:ie-1},qe);thresholdMaterial;downsample=ct(Rc,{tSource:{value:null},sourceTexel:{value:new H}});blur=ct(Tc,{tSource:{value:null},texelSize:{value:new B},direction:{value:new H}});upsample=ct(Dc,{tSource:{value:null},tCurrent:{value:null},scaleClamp:{value:new B},prevTint:{value:new k},currTint:{value:new k},radius:{value:Ac}});quad=new Ro;tints;width=0;height=0;setExposure(e,n){this.thresholdMaterial.uniforms.exposure.value=e,this.thresholdMaterial.uniforms.toneMapScalar.value=n}resize(e,n){if(e===this.width&&n===this.height)return;this.width=e,this.height=n;for(let o=0;o<ie;o++){const s=this.mipSize(o);this.blurred[o].setSize(s.x,s.y),this.scratch[o].setSize(s.x,s.y),this.horizontal[o].setSize(s.x,s.y),o<ie-1&&this.summed[o].setSize(s.x,s.y)}const a=this.mipSize(0);this.output.setSize(a.x,a.y)}mipSize(e){return new H(Math.max(1,Math.floor(this.width/4)>>e),Math.max(1,Math.floor(this.height/4)>>e))}draw(e,n,a){this.quad.material=n,e.setRenderTarget(a),this.quad.render(e)}render(e,n,a){if(this.resize(a.width,a.height),this.width<64||this.height<64)return;this.thresholdMaterial.uniforms.tDiffuse.value=a.texture,this.draw(e,this.thresholdMaterial,this.scratch[0]);for(let r=0;r<ie;r++){const i=this.mipSize(r);let l=this.scratch[0];if(r>0){const c=this.mipSize(r-1);this.downsample.uniforms.tSource.value=this.blurred[r-1].texture,this.downsample.uniforms.sourceTexel.value.set(1/c.x,1/c.y),this.draw(e,this.downsample,this.scratch[r]),l=this.scratch[r]}const f=this.blur.uniforms;f.texelSize.value.set(1/i.x,1/i.y,i.x-.5,i.y-.5),f.tSource.value=l.texture,f.direction.value.set(1,0),this.draw(e,this.blur,this.horizontal[r]),f.tSource.value=this.horizontal[r].texture,f.direction.value.set(0,1),this.draw(e,this.blur,this.blurred[r])}const o=new k(1,1,1);let s=this.blurred[ie-1];for(let r=ie-2;r>=0;r--){const i=this.mipSize(r),l=this.mipSize(r+1),f=this.upsample.uniforms;f.tSource.value=s.texture,f.tCurrent.value=this.blurred[r].texture,f.scaleClamp.value.set(1/i.x,1/i.y,(l.x-.5)/l.x,(l.y-.5)/l.y),f.prevTint.value.copy(r===ie-2?this.tints[ie]:o),f.currTint.value.copy(r===0?this.tints[0].clone().add(this.tints[1]):this.tints[r+1]);const c=r===0?this.output:this.summed[r];this.draw(e,this.upsample,c),s=c}}dispose(){for(const e of[this.output,...this.blurred,...this.scratch,...this.horizontal,...this.summed])e.dispose();for(const e of[this.thresholdMaterial,this.downsample,this.blur,this.upsample])e.dispose();this.quad.dispose()}}const Lc=`
precision highp sampler3D;
uniform sampler2D tDiffuse;
uniform sampler2D tBloom;
uniform float useBloom;
uniform vec3 bloomStrengths;
uniform float blurUnnormalized;
uniform sampler3D lut;
uniform float lutSize;
uniform float useLut;
uniform float exposure;
uniform vec4 curveA;
uniform vec3 curveB;
varying vec2 vUv;

vec3 hable(vec3 x) {
  float A = curveA.x, B = curveA.y, C = curveA.z, D = curveA.w, E = curveB.x, F = curveB.y;
  return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F;
}

vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec4 src = texture2D(tDiffuse, vUv);
  // (premultiplied where the frame is see-through, over a background video: graded unpremultiplied)
  float alpha = clamp(src.a, 0.0, 1.0);
  vec3 x = max(src.rgb / max(alpha, 1e-4) * exposure, 0.0);
  vec3 bloom = useBloom > 0.5 ? texture2D(tBloom, vUv).rgb : vec3(0.0);
  x = x * (1.0 - blurUnnormalized) + bloom * bloomStrengths.z + bloom * bloomStrengths.x;
  vec3 c = clamp(hable(x) / hable(vec3(curveB.z)), 0.0, 1.0);
  c = toSrgb(c);
  if (useBloom > 0.5) {
    vec3 screen = bloom * exposure;
    vec3 blend = clamp(screen / (screen + 0.187) * 1.035, 0.0, 1.0) * bloomStrengths.y;
    c = c + blend - c * blend;
  }
  if (useLut > 0.5) c = texture(lut, c * ((lutSize - 1.0) / lutSize) + 0.5 / lutSize).rgb;
  gl_FragColor = vec4(c * alpha, alpha);
}
`;class Ic{constructor(e,n,a){this.renderer=e,this.data=n;const o=e.getSize(new H),s=new ze(o.x,o.y,{type:Nt,samples:4});this.composer=new er(e,s),this.composer.setPixelRatio(e.getPixelRatio()),this.composer.addPass(new Mc(a));const r=n.bloom,i=r?new k(r.add??(r.screen===void 0?r.strength:0),r.screen??0,r.blur??0):new k,l=Math.max(i.x,i.y,i.z);this.bloom=r&&l>1e-5?new Ec(r,l):null,this.bloom&&this.composer.addPass(this.bloom);const f=n.tonemap??{exposureBias:0,shoulder:.15,linear:.5,linearAngle:.1,toe:.2,toeNum:.02,toeDenom:.3,whitePoint:4},c=new Co({uniforms:{tDiffuse:{value:null},tBloom:{value:this.bloom?.output.texture??null},useBloom:{value:this.bloom?1:0},bloomStrengths:{value:l>1e-5?i.clone().divideScalar(l):new k},blurUnnormalized:{value:this.bloom?i.z:0},lut:{value:null},lutSize:{value:32},useLut:{value:0},exposure:{value:1},curveA:{value:new B(f.shoulder,f.linear,f.linearAngle,f.toe)},curveB:{value:new k(f.toeNum,f.toeDenom,f.whitePoint)}},vertexShader:Yo,fragmentShader:Lc}),u=new Ro(c),m=new class extends An{material=c;render(d,h,p){c.uniforms.tDiffuse.value=p.texture,d.setRenderTarget(this.renderToScreen?null:h),u.render(d)}};this.grade=m,this.composer.addPass(m),this.mapExposure=n.exposure,this.bias=Math.pow(2,f.exposureBias),this.setExposure(1)}renderer;data;composer;bloom;grade;lutTexture=null;mapExposure;bias;async loadLut(e){const n=this.data.lut;if(!n)return;const a=new Uint8Array(await(await fetch(e+n.file)).arrayBuffer());if(a.length!==n.size**3*4)return;const o=new tr(a,n.size,n.size,n.size);o.minFilter=o.magFilter=Le,o.wrapS=o.wrapT=o.wrapR=Oe,o.needsUpdate=!0,this.lutTexture=o;const s=this.grade.material.uniforms;s.lut.value=o,s.lutSize.value=n.size,s.useLut.value=1}setExposure(e){const n=e*this.mapExposure;this.grade.material.uniforms.exposure.value=n*this.bias,this.bloom?.setExposure(n*this.bias,n)}setSize(e,n){this.composer.setPixelRatio(this.renderer.getPixelRatio()),this.composer.setSize(e,n)}render(){this.composer.render()}dispose(){this.composer.dispose(),this.bloom?.dispose(),this.grade.material.dispose(),this.lutTexture?.dispose()}}class Fc{constructor(e,n){this.host=e,this.veil=new Pc(e.container),this.studioBackground=n===null?null:new fe(n),this.studioEnvironment=new Jn(e.renderer).fromScene(new nr,.04).texture,e.scene.background=this.studioBackground,e.scene.environment=this.studioEnvironment}host;studioBackground;studioEnvironment;post=null;postEnabled=!0;map=null;token=0;veil;get id(){return this.map?.id??null}get scene3d(){return this.map?.scene3d??null}get video(){return this.map?.video??null}blur=0;setBlur(e){this.blur=e,this.applyBlur()}applyBlur(){const e=this.map?.video;e&&(e.style.filter=this.blur>0?`blur(${this.blur}px)`:"",e.style.scale=this.blur>0?String(1+this.blur*.012):"")}async load(e){const{scene:n,renderer:a,container:o}=this.host,s=++this.token,r=this.map!==null||e!==null;if(!e){if(r&&await this.veil.cover(),s!==this.token)return;this.disposeMap(),n.background=this.studioBackground,n.environment=this.studioEnvironment,Pn.value.set(0,0,0,0),n.backgroundIntensity=1,this.host.onChange(),this.veil.reveal();return}const i=this.host.dataBase,[,l,f,c]=await Promise.all([this.veil.cover(),new Po().loadAsync(i+"maps/"+e+".hdr").catch(()=>null),fc(i+"backgrounds/"+e+".mp4"),gc(i)]),u=c.get(e),m=l&&f&&u?await Vn.load(this.host.gltf,i,u,!0).catch(()=>null):null;if(!l||!f||s!==this.token){l?.dispose(),m?.dispose(),f?.remove(),s===this.token&&this.veil.reveal();return}Pn.value.copy(cc(l)),l.mapping=ar,l.generateMipmaps=!0,l.minFilter=Ne,m?.setFogEnvironment(l);const d=new Jn(a),h=d.fromEquirectangular(l).texture;d.dispose(),this.disposeMap(),this.map={id:e,background:l,environment:h,scene3d:m,video:f},n.environment=h,n.background=null;const p=a.domElement;getComputedStyle(o).position==="static"&&(o.style.position="relative"),p.style.position="relative",o.insertBefore(f,p),this.applyBlur(),f.play().catch(()=>{}),m&&n.add(m.lights,m.sceneLights),m?.data.post&&(this.post=new Ic(a,m.data.post,()=>this.draw()),this.post.setExposure(this.host.exposure()),this.post.loadLut(i)),n.backgroundIntensity=m?.data.exposure??1,this.place(),this.host.onChange(),this.veil.reveal(f)}place(){const{scene:e,camera:n}=this.host,a=this.map?.scene3d;if(a){n.updateMatrixWorld();const r=new ea().setFromQuaternion(a.place(n.matrixWorld));e.backgroundRotation.copy(r),e.environmentRotation.copy(r);return}const o=new ea().setFromQuaternion(this.host.firstPerson()?new O:n.quaternion,"YXZ"),s=G.degToRad(this.host.lightYaw());e.backgroundRotation.set(o.x,o.y+s,0,"YXZ"),e.environmentRotation.copy(e.backgroundRotation)}render(){this.post&&this.postEnabled?this.post.render():this.draw()}setPostEnabled(e){this.postEnabled=e}draw(){const{renderer:e,scene:n,camera:a,holder:o,studioLights:s}=this.host,r=this.map?.scene3d;if(!r){e.render(n,a);return}const i=n.background;r.lights.visible=!1,o.visible=!1;for(const l of s)l.visible=!1;e.render(n,a),o.visible=!0,r.lights.visible=!this.host.firstPerson(),r.root.visible=!1;for(const l of s)l.visible=!this.host.fixedInspect();n.background=null,e.autoClear=!1,e.render(n,a),e.autoClear=!0,n.background=i,r.root.visible=!0}setExposure(e){this.post?.setExposure(e)}setSize(e,n){this.post?.setSize(e,n)}disposeMap(){this.post?.dispose(),this.post=null,this.map&&(this.map.background.dispose(),this.map.environment.dispose(),this.map.scene3d?.dispose(),this.map.video?.remove(),this.map=null)}dispose(){this.disposeMap(),this.veil.dispose()}}function zc(t,e,n){return/bullet/i.test(n.material)?!0:/^weapon_(revolver|xm1014)\|/.test(t.id)&&e==="body_legacy"&&/\/weapon_[a-z0-9_]+\.vmat$/.test(n.material)}const Bc=/^weapon_(xm1014|nova|sawedoff|mag7|revolver)\|/;function Nc(t){const e=t.index,n=t.getAttribute("position");if(!e||t.userData.islandsRemoved)return;t.userData.islandsRemoved=!0;const a=new Map,o=new Int32Array(n.count),s=[],r=h=>{for(;s[h]!==h;)s[h]=s[s[h]],h=s[h];return h};for(let h=0;h<n.count;h++){const p=`${n.getX(h).toFixed(5)},${n.getY(h).toFixed(5)},${n.getZ(h).toFixed(5)}`;let v=a.get(p);v===void 0&&(v=s.length,s.push(v),a.set(p,v)),o[h]=v}const i=e.count/3;for(let h=0;h<i;h++){const p=r(o[e.getX(h*3)]);s[r(o[e.getX(h*3+1)])]=p,s[r(o[e.getX(h*3+2)])]=r(p)}const l=new Map,f=new k,c=new Int32Array(i);for(let h=0;h<i;h++){const p=r(o[e.getX(h*3)]);c[h]=p;let v=l.get(p);v||l.set(p,v={n:0,box:new Be}),v.n++;for(let g=0;g<3;g++)v.box.expandByPoint(f.fromBufferAttribute(n,e.getX(h*3+g)))}let u=null;for(const h of l.values())(!u||h.n>u.n)&&(u=h);if(!u||l.size<2)return;const m=u.box.clone().expandByScalar(u.box.getSize(f).length()*.02),d=[];for(let h=0;h<i;h++)m.intersectsBox(l.get(c[h]).box)&&d.push(e.getX(h*3),e.getX(h*3+1),e.getX(h*3+2));d.length<e.count&&t.setIndex(d)}function Mn(t,e,n,a,o){const s=new k,r=new k,i=o??[];if(!o)for(let m=2;i.length<24&&m<64;m*=2){i.length=0;for(let d=0;d<t&&i.length<400;d++)n(d,s),s.distanceTo(e)<m&&i.push(d)}const l=new Array(16).fill(0),f=[new Array(4).fill(0),new Array(4).fill(0),new Array(4).fill(0)];for(const m of i){n(m,s),a(m,r);const d=[s.x,s.y,s.z,1],h=[r.x,r.y,r.z];for(let p=0;p<4;p++){for(let v=0;v<4;v++)l[p*4+v]+=d[p]*d[v];for(let v=0;v<3;v++)f[v][p]+=d[p]*h[v]}}const c=new N().set(...l).invert(),u=f.map(m=>new B(...m).applyMatrix4(c));return new N().set(u[0].x,u[0].y,u[0].z,u[0].w,u[1].x,u[1].y,u[1].z,u[1].w,u[2].x,u[2].y,u[2].z,u[2].w,0,0,0,1)}function Oc(t,e){const n=t.geometry.getAttribute("position");return Mn(n.count,e,(a,o)=>{o.fromBufferAttribute(n,a)},(a,o)=>{t.getVertexPosition(a,o)})}function Uc(t,e,n){let a=null;const o=new sr,s=new k;for(const[i,l,f,c]of t)for(const[u,m,d]of[[i,l,f],[l,c,f]]){o.set(u,m,d),o.closestPointToPoint(e,s);const h=s.distanceToSquared(e);(!a||h<a.d)&&(a={point:s.clone(),normal:o.getNormal(new k),d:h})}const r=a;return r.normal.dot(r.point.clone().sub(n))<0&&r.normal.negate(),r}function Va(t,e){const n=a=>Object.keys(e).find(o=>a.endsWith(o));t.traverse(a=>{if(!(a instanceof F))return;const o=n(a.name),s=o?null:a.parent,r=o??(s?n(s.name):void 0);if(!r)return;const i=s?s.children.filter(f=>f instanceof F).indexOf(a):0,l=e[r][i];a.userData.drawCall={mesh:r,call:l},l&&(a.material=new le({name:l.material.split("/").pop().replace(/\.vmat$/,"")}))})}function qa(t,e){const n=t.getAttribute("position"),a=[];for(let s=0;s<n.count;s+=3)(n.getX(s)+n.getX(s+1)+n.getX(s+2))*e>0&&a.push(s);if(!a.length)return null;const o=new or;for(const[s,r]of Object.entries(t.attributes)){const i=r,l=new i.array.constructor(a.length*3*i.itemSize);a.forEach((f,c)=>{for(let u=0;u<3;u++)for(let m=0;m<i.itemSize;m++)l[(c*3+u)*i.itemSize+m]=i.getComponent(f+u,m)}),o.setAttribute(s,new _n(l,i.itemSize,i.normalized))}return o}const cn=.0254,Qo=new N().set(0,cn,0,0,0,0,cn,0,cn,0,0,0,0,0,0,1),Gc=Qo.clone().invert(),Ut=t=>Qo.clone().multiply(t).multiply(Gc);function jc(t,e,n,a){const o=t.bones.indexOf(e);if(o<0)return null;const s=r=>{const i=ve(t.pos[r],t.rot[r]);return t.parents[r]<0?i:s(t.parents[r]).multiply(i)};return Ut(s(o).multiply(ve(a,n)))}const ve=(t,e)=>new N().compose(new k(...t),new O(...e),new k(1,1,1));function ot(t){const e=[];return t.pose.forEach(([n,a],o)=>{const s=ve(n,a);e.push(t.parents[o]<0?s:e[t.parents[o]].clone().multiply(s))}),e}function Wc(t,e){const n=t.getAttribute("skinIndex"),a=t.getAttribute("skinWeight"),o=t.getAttribute("position"),s=[e.bones.indexOf("arm_upper_L"),e.bones.indexOf("arm_upper_R")];if(!n||!a||s.some(c=>c<0))return;const r=e.bones.map((c,u)=>{for(let m=u;m>=0;m=e.parents[m]){const d=s.indexOf(m);if(d>=0)return d}return-1});if(!r.includes(-1))return;const i=[];e.bones.forEach((c,u)=>{const m=ve(e.pos[u],e.rot[u]);i.push(e.parents[u]<0?m:i[e.parents[u]].clone().multiply(m))});const l=s.map(c=>new k().setFromMatrixPosition(Ut(i[c]))),f=new k;for(let c=0;c<n.count;c++){const u=[0,0];for(let d=0;d<4;d++){const h=r[n.getComponent(c,d)];h>=0&&(u[h]+=a.getComponent(c,d))}let m=u[0]===u[1]?-1:u[0]>u[1]?0:1;for(let d=0;d<4;d++)a.getComponent(c,d)===0||r[n.getComponent(c,d)]>=0||(m<0&&(f.fromBufferAttribute(o,c),m=f.distanceToSquared(l[0])<=f.distanceToSquared(l[1])?0:1),n.setComponent(c,d,s[m]))}n.needsUpdate=!0}function Zo(t,e){const n={...t,bones:[...t.bones],parents:[...t.parents],pos:t.pos.map(i=>[...i]),rot:t.rot.map(i=>[...i])},a=new Map(e.bones.map((i,l)=>[i,l])),o=[];e.bones.forEach((i,l)=>{const f=ve(e.pos[l],e.rot[l]);o.push(e.parents[l]<0?f:o[e.parents[l]].clone().multiply(f))});const s=[];t.bones.forEach((i,l)=>{const f=ve(t.pos[l],t.rot[l]);s.push(t.parents[l]<0?f:s[t.parents[l]].clone().multiply(f))});const r=i=>{const l=e.bones[i],f=n.bones.indexOf(l);if(f>=0)return f;const c=e.parents[i]<0?-1:r(e.parents[i]);return n.bones.push(l),n.parents.push(c),n.pos.push([...e.pos[i]]),n.rot.push([...e.rot[i]]),n.bones.length-1};return t.bones.forEach((i,l)=>{const f=a.get(i);if(t.parents[l]>=0||f===void 0||e.parents[f]<0)return;const c=e.parents[f];n.parents[l]=r(c);const u=new k,m=new O;o[c].clone().invert().multiply(s[l]).decompose(u,m,new k),n.pos[l]=u.toArray(),n.rot[l]=m.toArray()}),n}const $c=Object.fromEntries(Object.entries({arm_lower_L_TWIST:[.685,-.003,.036,.728],arm_lower_L_TWIST1:[.685,-.003,.036,.728],arm_lower_R_TWIST:[.685,-.003,.036,.728],arm_lower_R_TWIST1:[.685,-.003,.036,.728],arm_upper_L_TWIST:[.039,-.063,.344,.936],arm_upper_L_TWIST1:[.039,-.063,.344,.936],arm_upper_R_TWIST:[.039,-.063,.344,.936],arm_upper_R_TWIST1:[.141,-.307,.164,.927]}).map(([t,e])=>[t,new O(...e).normalize()])),ut=[new k(1,0,0),new k(0,1,0),new k(0,0,1)];function un(t,e){const n=e.x*t.x+e.y*t.y+e.z*t.z;return 2*Math.atan2(n,t.w)}function Cn(t,e){const n=[],a=c=>{if(!n[c]){const u=ve(t.pos[c],t.rot[c]);n[c]=t.parents[c]<0?u:a(t.parents[c]).clone().multiply(u)}return n[c]};t.bones.forEach((c,u)=>a(u));const o=ot(e.viewmodel),s=new Map(t.bones.map((c,u)=>[c,u])),r=new Map((t.twists??[]).map(c=>[c.bone,c])),i=[],l=c=>f(c).clone().multiply(n[c].clone().invert()),f=c=>{const u=i[c];if(u)return u;const m=t.bones[c],d=e.viewmodel.bones.indexOf(m),h=t.parents[c];let p;d>=0?p=o[d].clone():p=h<0?n[c].clone():l(h).multiply(n[c]);const v=d<0?r.get(m):void 0,g=v&&s.get(v.target);if(v&&g!==void 0){const P=t.parents[g],S=$c[m];let w;if(S&&P>=0){const E=C=>new O().setFromRotationMatrix(C),L=E(f(P).clone().invert().multiply(f(g))),T=E(n[P].clone().invert().multiply(n[g])),D=S.clone().invert();w=un(D.clone().multiply(L),ut[v.targetAxis])-un(D.multiply(T),ut[v.targetAxis]),w=Math.atan2(Math.sin(w),Math.cos(w))}else{const E=P<0?l(g):l(P).invert().multiply(l(g)),L=n[g].clone().invert().multiply(E).multiply(n[g]);w=un(new O().setFromRotationMatrix(L),ut[v.targetAxis])}p.multiply(new N().makeRotationAxis(ut[v.axis],w*v.weight))}const _=d<0?/^scapula_([LR])$/.exec(m)?.[1]:void 0,x=_!==void 0?s.get(`scap_${_}_AIMAT`):void 0;if(x!==void 0){const P=T=>new k().setFromMatrixPosition(T),S=P(n[x]).sub(P(n[c])).transformDirection(p.clone().multiply(n[c].clone().invert())),w=P(f(x)).sub(P(p)).normalize(),E=new N().makeRotationFromQuaternion(new O().setFromUnitVectors(S,w)),L=P(p);p=E.multiply(p.setPosition(0,0,0)).setPosition(L)}return i[c]=p,p};return t.bones.map((c,u)=>Ut(f(u).clone().multiply(n[u].clone().invert())))}function Xc(t,e){const a=ot(t.viewmodel)[t.viewmodel.bones.indexOf("wpn")].clone();if(t.weapon){const o=ot(t.weapon),s=t.weapon.bones.indexOf("weapon_offset");a.multiply(o[s>=0?s:0])}return e&&a.multiply(ve(e[0],e[1]).invert()),Ut(a)}class De{constructor(e){this.geometry=e;const n=e,a=(i,l)=>{const f=n.getAttribute(i);if(!f)return null;const c=new Float32Array(f.count*l);for(let u=0;u<f.count;u++)for(let m=0;m<l;m++)c[u*l+m]=f.getComponent(u,m);return c};this.pos=a("position",3),this.nor=a("normal",3),this.tan=a("tangent",4);const o=n.getAttribute("skinIndex"),s=n.getAttribute("skinWeight"),r=this.pos.length/3;if(this.joints=new Uint16Array(r*4),this.weights=new Float32Array(r*4),o&&s)for(let i=0;i<r;i++)for(let l=0;l<4;l++)this.joints[i*4+l]=o.getComponent(i,l),this.weights[i*4+l]=s.getComponent(i,l)}geometry;pos;nor;tan;joints;weights;fitAround(e){const n=this.geometry.getAttribute("position"),a=(r,i)=>{i.fromArray(this.pos,r*3)},o=e.toArray().join();let s=this.fitPicks.get(o);if(!s){const r=[];Mn(this.pos.length/3,e,a,i=>{r.push(i)}),s=r,this.fitPicks.set(o,s)}return Mn(this.pos.length/3,e,a,(r,i)=>{i.fromBufferAttribute(n,r)},s)}fitPicks=new Map;pose(e){const n=this.geometry,a=n.getAttribute("position"),o=n.getAttribute("normal"),s=n.getAttribute("tangent"),r=new Float32Array(16),i=a.array,l=o?.array,f=s?.array,c=s?.itemSize??4;for(let u=0,m=this.pos.length/3;u<m;u++){r.fill(0);let d=0;for(let _=0;_<4;_++){const x=this.weights[u*4+_];if(x<=0)continue;const P=e[this.joints[u*4+_]].elements;for(let S=0;S<16;S++)r[S]+=P[S]*x;d+=x}const h=this.pos[u*3],p=this.pos[u*3+1],v=this.pos[u*3+2];if(d<=0){i[u*3]=h,i[u*3+1]=p,i[u*3+2]=v;continue}i[u*3]=r[0]*h+r[4]*p+r[8]*v+r[12],i[u*3+1]=r[1]*h+r[5]*p+r[9]*v+r[13],i[u*3+2]=r[2]*h+r[6]*p+r[10]*v+r[14];const g=(_,x,P,S)=>{const w=_[u*x],E=_[u*x+1],L=_[u*x+2];let T=r[0]*w+r[4]*E+r[8]*L,D=r[1]*w+r[5]*E+r[9]*L,C=r[2]*w+r[6]*E+r[10]*L;const A=Math.hypot(T,D,C)||1;T/=A,D/=A,C/=A,P[u*S]=T,P[u*S+1]=D,P[u*S+2]=C};l&&this.nor&&g(this.nor,3,l,3),f&&this.tan&&g(this.tan,4,f,c)}a.needsUpdate=!0,o&&(o.needsUpdate=!0),s&&(s.needsUpdate=!0),n.computeBoundingSphere()}}function Ha(t,e,n){const a=Math.min(n-1,Math.floor(e)),o=Math.min(n-1,a+1),s=e-a,r=new O,i=new O;return{bones:t.bones,parents:t.parents,pose:t.tracks.map(([l,f])=>{const c=l.length===3?l:[0,1,2].map(m=>l[a*3+m]*(1-s)+l[o*3+m]*s);let u=f;return f.length!==4&&(r.fromArray(f,a*4),i.fromArray(f,o*4),u=r.slerp(i,s).toArray()),[c,u,1]})}}function Vc(t,e){const n=new Map(e.bones.map((s,r)=>[s,r])),a=new O,o=new O;return{...t,pose:t.pose.map(([s,r,i],l)=>{const f=n.get(t.bones[l]);if(f===void 0)return[s,r,i];const[c,u]=e.pose[f];return a.set(r[0],r[1],r[2],r[3]).multiply(o.set(u[0],u[1],u[2],u[3])),[[s[0]+c[0],s[1]+c[1],s[2]+c[2]],a.toArray(),i]})}}function ke(t,e){const n=Math.max(0,Math.min(1,e/t.duration))*(t.frames-1),a={clip:t.clip,viewmodel:Ha(t.viewmodel,n,t.frames)};return t.weapon&&(a.weapon={...Ha(t.weapon,n,t.frames),skeleton:t.weapon.skeleton}),a}function It(t){const e=t.viewmodel,n={...e,pose:e.pose.map(([a,o,s])=>[a,[...o],s])};for(const a of["R","L"]){const o=e.bones.indexOf(`hand_${a}`),s=e.bones.indexOf(`wpnHand_${a}`);if(o<0||s<0)continue;const r=n.parents[o],i=n.parents[r];if(r<0||i<0)continue;const l=ot(n),f=ae=>new k().setFromMatrixPosition(l[ae]),c=ae=>new O().setFromRotationMatrix(l[ae]),u=f(i),m=f(r),d=f(o),h=f(s),p=u.distanceTo(m),v=m.distanceTo(d),g=G.clamp(u.distanceTo(h),Math.abs(p-v)+1e-4,p+v-1e-4),_=(ae,xe)=>Math.acos(G.clamp(ae.clone().normalize().dot(xe.clone().normalize()),-1,1)),x=d.clone().sub(u),P=m.clone().sub(u),S=u.clone().sub(m),w=d.clone().sub(m),E=x.clone().cross(P);E.lengthSq()<1e-12&&E.set(0,0,1).cross(x),E.normalize();const L=(p*p+g*g-v*v)/(2*p*g),T=(p*p+v*v-g*g)/(2*p*v),D=new O().setFromAxisAngle(E,Math.acos(G.clamp(L,-1,1))-_(x,P)),C=new O().setFromAxisAngle(E,Math.acos(G.clamp(T,-1,1))-_(S,w)),A=c(i),I=c(r),M=c(o),R=C.clone().multiply(I),z=u.clone().add(P.clone().applyQuaternion(D)),X=D.clone().multiply(A),U=D.clone().multiply(R),te=z.clone().add(w.clone().applyQuaternion(C).applyQuaternion(D)),ne=new O().setFromUnitVectors(te.sub(u).normalize(),h.clone().sub(u).normalize());X.premultiply(ne),U.premultiply(ne);const me=n.parents[i]<0?new O:c(n.parents[i]);n.pose[i][1]=me.invert().multiply(X).toArray(),n.pose[r][1]=X.clone().invert().multiply(U).toArray(),n.pose[o][1]=U.clone().invert().multiply(M).toArray()}return{...t,viewmodel:n}}const qc=(t,e)=>{const n=/([^/]+)\.vnmskel$/.exec(e)?.[1];return!!n&&new RegExp(`_${n}\\.glb$`).test(t.model)};function Se(t,e,n,a){for(const s of t){const r=Cn(s.skeleton,e);for(const i of s.geometries)i.pose(r)}if(!n)return;const o=n.userData.rig;if(o&&e.weapon&&qc(o,e.weapon.skeleton)){const s=ot(e.viewmodel)[e.viewmodel.bones.indexOf("wpn")],r=new k,i=new O;s.decompose(r,i,new k);const l={bones:["__wpn",...e.weapon.bones],parents:[-1,...e.weapon.parents.map(c=>c+1)],pose:[[r.toArray(),i.toArray(),1],...e.weapon.pose]},f=Cn(o.skeleton,{clip:e.clip,viewmodel:l});for(const c of o.geometries)c.pose(f);n.matrix.identity();for(const c of n.userData.posedHooks?.values()??[])c();return}n.matrix.copy(Xc(e,a))}const Ka={wear:"extracted/skin/materials/models/weapons/customization/shared/paint_wear_psd_a2abffd8.png",grunge:"extracted/skin/materials/models/weapons/customization/shared/gun_grunge_psd_f3419fed.png"},Jo=`// Generated by steam-tools/cs2-3d-pipeline/port_glove_shader.py from the game's csgo_customglove composite\r
// (decompiled from csgo_core/shaders_vulkan_dir.vpk). Local only — derived from Valve's shader.\r
precision highp float;\r
precision highp int;\r
#define SPIRV_CROSS_BRANCH\r
#define SPIRV_CROSS_FLATTEN\r
uniform int g_bPattern;\r
uniform float g_flSheenScale;\r
uniform int g_nOutputMode;\r
uniform vec3 g_vTextileAlbedoLevels;\r
uniform vec3 g_vMetallicTextileAlbedoLevels;\r
uniform vec4 g_vGrungeTexCoordXform0;\r
uniform vec4 g_vGrungeTexCoordXform1;\r
uniform vec4 g_vGrungeTexRotationXform0;\r
uniform vec4 g_vGrungeTexRotationXform1;\r
uniform float g_fWearProgress;\r
uniform float g_fDetailBlackPoint1;\r
uniform float g_fDetailBlackPointCompensation1;\r
uniform float g_fDetailScale1;\r
uniform float g_fDetailRoughnessContrast1;\r
uniform float g_fDetailRoughnessBrightness1;\r
uniform float g_fDetailMetalness1;\r
uniform float g_fDetailCloth1;\r
uniform float g_fDetailNormalContrast1;\r
uniform vec2 g_vDamageLevels1;\r
uniform float g_fDamageRoughnessContrast1;\r
uniform float g_fDamageRoughnessBrightness1;\r
uniform float g_fDamageSaturation1;\r
uniform float g_fDamageBrightness1;\r
uniform float g_fDamageMetalness1;\r
uniform float g_fDamageCloth1;\r
uniform float g_fDamageBleaching1;\r
uniform float g_fCurvaturePower1;\r
uniform float g_fCurvatureWearBoost1;\r
uniform float g_fDamageNormalEdgeWidth1;\r
uniform float g_fDamageEdgeRoughness1;\r
uniform float g_fDamageEdgeMetalness1;\r
uniform float g_fDetailGrunge1;\r
uniform float g_fGrungeMax1;\r
uniform float g_fGrungeRoughnessBrightness1;\r
uniform float g_fWearBleaching1;\r
uniform float g_fGrimeSaturation1;\r
uniform float g_fGrimeBrightness1;\r
uniform float g_fColorMaskBlur;\r
uniform float g_fFlipFixup;\r
uniform vec4 g_vPatternTexCoordXform0;\r
uniform vec4 g_vPatternTexCoordXform1;\r
uniform vec4 g_vPatternTexRotationXform0;\r
uniform vec4 g_vPatternTexRotationXform1;\r
uniform float g_fPatternRoughnessBrightness;\r
uniform float g_fPatternMetalness;\r
uniform float g_fPaintThickness;\r
uniform float g_fPaintDurability;\r
uniform float g_fPaintShadowPower;\r
uniform float g_fPatternDetailInfluence;\r
uniform int g_nPatternReplaceIndex;\r
uniform int g_nPatternMode;\r
uniform vec3 g_vColorTint1;\r
uniform vec3 g_vColorTint2;\r
uniform vec3 g_vColorTint3;\r
uniform vec3 g_vColorTint4;\r
uniform vec3 g_vColorTint5;\r
uniform vec3 g_vColorTint6;\r
uniform vec3 g_vColorTint7;\r
uniform vec3 g_vColorTint8;\r
uniform ivec4 g_vPatternPaletteIndices;\r
uniform float g_fDetailBlackPoint2;\r
uniform float g_fDetailBlackPointCompensation2;\r
uniform float g_fDetailScale2;\r
uniform float g_fDetailRoughnessContrast2;\r
uniform float g_fDetailRoughnessBrightness2;\r
uniform float g_fDetailMetalness2;\r
uniform float g_fDetailCloth2;\r
uniform float g_fDetailNormalContrast2;\r
uniform vec2 g_vDamageLevels2;\r
uniform float g_fDamageRoughnessContrast2;\r
uniform float g_fDamageRoughnessBrightness2;\r
uniform float g_fDamageSaturation2;\r
uniform float g_fDamageBrightness2;\r
uniform float g_fDamageMetalness2;\r
uniform float g_fDamageCloth2;\r
uniform float g_fDamageBleaching2;\r
uniform float g_fCurvaturePower2;\r
uniform float g_fCurvatureWearBoost2;\r
uniform float g_fDamageNormalEdgeWidth2;\r
uniform float g_fDamageEdgeRoughness2;\r
uniform float g_fDamageEdgeMetalness2;\r
uniform float g_fDetailGrunge2;\r
uniform float g_fGrungeMax2;\r
uniform float g_fGrungeRoughnessBrightness2;\r
uniform float g_fWearBleaching2;\r
uniform float g_fGrimeSaturation2;\r
uniform float g_fGrimeBrightness2;\r
uniform float g_fDetailBlackPoint3;\r
uniform float g_fDetailBlackPointCompensation3;\r
uniform float g_fDetailScale3;\r
uniform float g_fDetailRoughnessContrast3;\r
uniform float g_fDetailRoughnessBrightness3;\r
uniform float g_fDetailMetalness3;\r
uniform float g_fDetailCloth3;\r
uniform float g_fDetailNormalContrast3;\r
uniform vec2 g_vDamageLevels3;\r
uniform float g_fDamageRoughnessContrast3;\r
uniform float g_fDamageRoughnessBrightness3;\r
uniform float g_fDamageSaturation3;\r
uniform float g_fDamageBrightness3;\r
uniform float g_fDamageMetalness3;\r
uniform float g_fDamageCloth3;\r
uniform float g_fDamageBleaching3;\r
uniform float g_fCurvaturePower3;\r
uniform float g_fCurvatureWearBoost3;\r
uniform float g_fDamageNormalEdgeWidth3;\r
uniform float g_fDamageEdgeRoughness3;\r
uniform float g_fDamageEdgeMetalness3;\r
uniform float g_fDetailGrunge3;\r
uniform float g_fGrungeMax3;\r
uniform float g_fGrungeRoughnessBrightness3;\r
uniform float g_fWearBleaching3;\r
uniform float g_fGrimeSaturation3;\r
uniform float g_fGrimeBrightness3;\r
uniform float g_fDetailBlackPoint4;\r
uniform float g_fDetailBlackPointCompensation4;\r
uniform float g_fDetailScale4;\r
uniform float g_fDetailRoughnessContrast4;\r
uniform float g_fDetailRoughnessBrightness4;\r
uniform float g_fDetailMetalness4;\r
uniform float g_fDetailCloth4;\r
uniform float g_fDetailNormalContrast4;\r
uniform vec2 g_vDamageLevels4;\r
uniform float g_fDamageRoughnessContrast4;\r
uniform float g_fDamageRoughnessBrightness4;\r
uniform float g_fDamageSaturation4;\r
uniform float g_fDamageBrightness4;\r
uniform float g_fDamageMetalness4;\r
uniform float g_fDamageCloth4;\r
uniform float g_fDamageBleaching4;\r
uniform float g_fCurvaturePower4;\r
uniform float g_fCurvatureWearBoost4;\r
uniform float g_fDamageNormalEdgeWidth4;\r
uniform float g_fDamageEdgeRoughness4;\r
uniform float g_fDamageEdgeMetalness4;\r
uniform float g_fDetailGrunge4;\r
uniform float g_fGrungeMax4;\r
uniform float g_fGrungeRoughnessBrightness4;\r
uniform float g_fWearBleaching4;\r
uniform float g_fGrimeSaturation4;\r
uniform float g_fGrimeBrightness4;\r
uniform sampler2D g_tLayerMask;\r
uniform sampler2D g_tSurface;\r
uniform sampler2D g_tNoise;\r
uniform sampler2D g_tNormal;\r
uniform sampler2D g_tPattern;\r
uniform highp sampler2DArray g_tDetailNormal;\r
uniform highp sampler2DArray g_tDamageNormal;\r
uniform highp sampler2DArray g_tDetail;\r
uniform highp sampler2DArray g_tGrunge;\r
const vec3 _1329[9] = vec3[](vec3(0.0, 0.0, 0.31972789764404296875), vec3(-1.0, -1.0, 0.051020406186580657958984375), vec3(-1.0, 0.0, 0.119047619402408599853515625), vec3(-1.0, 1.0, 0.051020406186580657958984375), vec3(0.0, -1.0, 0.119047619402408599853515625), vec3(0.0, 1.0, 0.119047619402408599853515625), vec3(1.0, -1.0, 0.051020406186580657958984375), vec3(1.0, 0.0, 0.119047619402408599853515625), vec3(1.0, 1.0, 0.051020406186580657958984375));\r
const vec2 _592[4] = vec2[](vec2(-1.0), vec2(-1.0, 1.0), vec2(1.0), vec2(1.0, -1.0));\r
in vec2 vUv;\r
layout(location = 0) out vec4 oAlbedo;\r
layout(location = 1) out vec4 oNormal;\r
layout(location = 2) out vec4 oOrm;\r
layout(location = 3) out vec4 oCloth;\r
\r
// The CLI exported the normal maps as regular RGB; the game's shader reads hemi-octahedral .xy.\r
vec4 octEncode(vec3 rgb) {\r
  vec3 n = rgb * 2.0 - 1.0;\r
  n.z = max(n.z, 0.0);\r
  vec2 p = n.xy / max(abs(n.x) + abs(n.y) + n.z, 1e-5);\r
  return vec4((p.x + p.y) * 0.5 + 0.5 + 0.00196, (p.x - p.y) * 0.5 + 0.5, 0.0, 1.0);\r
}\r
vec4 octTex(sampler2D t, vec2 uv) { return octEncode(texture(t, uv).xyz); }\r
vec4 octTexA(highp sampler2DArray t, vec3 uvl) { return octEncode(texture(t, uvl).xyz); }\r
\r
void main()\r
{\r
    vec4 _3033 = vec4(vUv, 0.0, 0.0);\r
\r
    vec2 _13810 = _3033.xy;\r
    vec4 _21836 = texture(g_tLayerMask, _3033.xy);\r
    float _13915 = _21836.x;\r
    float _21941 = _21836.y;\r
    float _24699 = _21836.z;\r
    float _22165 = mix(mix(mix(g_fDetailMetalness1, g_fDetailMetalness2, _13915), g_fDetailMetalness3, _21941), g_fDetailMetalness4, _24699);\r
    vec2 _8506 = vec2(_13915);\r
    vec2 _14169 = vec2(_21941);\r
    vec2 _13884 = vec2(_24699);\r
    vec2 _7502 = mix(mix(mix(g_vDamageLevels1, g_vDamageLevels2, _8506), g_vDamageLevels3, _14169), g_vDamageLevels4, _13884);\r
    float _22168 = mix(mix(mix(g_fDamageSaturation1, g_fDamageSaturation2, _13915), g_fDamageSaturation3, _21941), g_fDamageSaturation4, _24699);\r
    float _22171 = mix(mix(mix(g_fDamageNormalEdgeWidth1, g_fDamageNormalEdgeWidth2, _13915), g_fDamageNormalEdgeWidth3, _21941), g_fDamageNormalEdgeWidth4, _24699);\r
    float _22174 = mix(mix(mix(g_fDetailGrunge1, g_fDetailGrunge2, _13915), g_fDetailGrunge3, _21941), g_fDetailGrunge4, _24699);\r
    float _22177 = mix(mix(mix(g_fGrimeSaturation1, g_fGrimeSaturation2, _13915), g_fGrimeSaturation3, _21941), g_fGrimeSaturation4, _24699);\r
    vec2 _22248 = _13810;\r
    _22248.x = _3033.x * g_fFlipFixup;\r
    vec4 _18992 = texture(g_tSurface, _3033.xy);\r
    float _18168 = _18992.x;\r
    float _14997 = pow(_18168, mix(mix(mix(g_fCurvaturePower1, g_fCurvaturePower2, _13915), g_fCurvaturePower3, _21941), g_fCurvaturePower4, _24699));\r
    float _20235 = _18992.y;\r
    float _24805 = _18992.z;\r
    float _22201 = _18992.w;\r
    vec2 _22630 = (_13810 * mix(mix(mix(g_fDetailScale1, g_fDetailScale2, _13915), g_fDetailScale3, _21941), g_fDetailScale4, _24699)).xy;\r
    vec4 _19414 = texture(g_tDetail, vec3(_22630, 0.0));\r
    vec2 _14800 = vec2(g_fDetailBlackPoint1);\r
    vec2 _7443 = _14800 + (_19414.xy * g_fDetailBlackPointCompensation1);\r
    vec4 _20488 = _19414;\r
    _20488.x = _7443.x;\r
    _20488.y = _7443.y;\r
    vec4 _19415 = texture(g_tDetail, vec3(_22630, 1.0));\r
    vec2 _7444 = vec2(g_fDetailBlackPoint2) + (_19415.xy * g_fDetailBlackPointCompensation2);\r
    vec4 _20489 = _19415;\r
    _20489.x = _7444.x;\r
    _20489.y = _7444.y;\r
    vec4 _19416 = texture(g_tDetail, vec3(_22630, 2.0));\r
    vec2 _7445 = vec2(g_fDetailBlackPoint3) + (_19416.xy * g_fDetailBlackPointCompensation3);\r
    vec4 _20490 = _19416;\r
    _20490.x = _7445.x;\r
    _20490.y = _7445.y;\r
    vec4 _19417 = texture(g_tDetail, vec3(_22630, 3.0));\r
    vec2 _7446 = vec2(g_fDetailBlackPoint4) + (_19417.xy * g_fDetailBlackPointCompensation4);\r
    vec4 _20491 = _19417;\r
    _20491.x = _7446.x;\r
    _20491.y = _7446.y;\r
    vec4 _21174 = vec4(_13915);\r
    vec4 _14170 = vec4(_21941);\r
    vec4 _14150 = vec4(_24699);\r
    vec4 _6543 = mix(mix(mix(_20488.xyzw, _20489.xyzw, _21174), _20490.xyzw, _14170), _20491.xyzw, _14150);\r
    vec2 _24074 = _14800 + (_6543.xy * g_fDetailBlackPointCompensation1);\r
    float _10152 = _24074.x;\r
    float _10579 = _24074.y;\r
    float _14189 = _6543.z;\r
    vec2 _23217 = vec2(dot(_22248.xy, g_vPatternTexCoordXform0.xy) + g_vPatternTexCoordXform0.w, dot(_22248.xy, g_vPatternTexCoordXform1.xy) + g_vPatternTexCoordXform1.w) + vec2((((_10579 * 2.0) - 1.0) * 0.0009765625) * g_fPatternDetailInfluence);\r
    _23217.x = _23217.x * ((_3033.x < 0.0) ? (-1.0) : 1.0);\r
    float _21717 = 1.0 - _6543.w;\r
    float _7730 = clamp(((mix(mix(mix(g_fDetailRoughnessContrast1, g_fDetailRoughnessContrast2, _13915), g_fDetailRoughnessContrast3, _21941), g_fDetailRoughnessContrast4, _24699) * (((_21717 * _21717) * 0.85000002384185791015625) + (-0.3499999940395355224609375))) + 0.5) * mix(mix(mix(g_fDetailRoughnessBrightness1, g_fDetailRoughnessBrightness2, _13915), g_fDetailRoughnessBrightness3, _21941), g_fDetailRoughnessBrightness4, _24699), 0.0, 1.0);\r
    float _17411 = 1.0 - _10152;\r
    vec2 _15902 = vec2(dot(_13810, g_vGrungeTexCoordXform0.xy) + g_vGrungeTexCoordXform0.w, dot(_13810, g_vGrungeTexCoordXform1.xy) + g_vGrungeTexCoordXform1.w).xy;\r
    vec4 _19338 = texture(g_tGrunge, vec3(_15902, 0.0));\r
    vec4 _19339 = texture(g_tGrunge, vec3(_15902, 1.0));\r
    vec4 _19340 = texture(g_tGrunge, vec3(_15902, 2.0));\r
    vec4 _18453 = texture(g_tGrunge, vec3(_15902, 3.0));\r
    vec4 _19739 = mix(mix(mix(_19338.xyzw, _19339.xyzw, _21174), _19340.xyzw, _14170), _18453.xyzw, _14150);\r
    vec3 _12690 = _19739.xyz;\r
    float _17907 = dot(_12690, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125));\r
    vec4 _22452 = texture(g_tNoise, (_13810 * 2.0).xy);\r
    vec4 _19372 = octTex(g_tNormal, _3033.xy);\r
    float _16000 = _19372.x;\r
    float _19720 = _19372.y;\r
    float _16783 = (_16000 + _19720) - 1.00392162799835205078125;\r
    float _11176 = _16000 - _19720;\r
    vec3 _17934 = normalize(vec3(vec2(_16783, _11176), (1.0 - abs(_16783)) - abs(_11176)));\r
    vec4 _19341 = octTexA(g_tDetailNormal, vec3(_22630, 0.0));\r
    vec4 _19342 = octTexA(g_tDetailNormal, vec3(_22630, 1.0));\r
    vec4 _19343 = octTexA(g_tDetailNormal, vec3(_22630, 2.0));\r
    vec4 _18454 = octTexA(g_tDetailNormal, vec3(_22630, 3.0));\r
    vec2 _19777 = mix(mix(mix(_19341.xy, _19342.xy, _8506), _19343.xy, _14169), _18454.xy, _13884);\r
    float _22845 = _19777.x;\r
    float _18662 = _19777.y;\r
    float _16784 = (_22845 + _18662) - 1.00392162799835205078125;\r
    float _11177 = _22845 - _18662;\r
    vec3 _17935 = normalize(vec3(vec2(_16784, _11177), (1.0 - abs(_16784)) - abs(_11177)));\r
    vec4 _19344 = octTexA(g_tDamageNormal, vec3(_22630, 0.0));\r
    vec4 _19345 = octTexA(g_tDamageNormal, vec3(_22630, 1.0));\r
    vec4 _19346 = octTexA(g_tDamageNormal, vec3(_22630, 2.0));\r
    vec4 _18455 = octTexA(g_tDamageNormal, vec3(_22630, 3.0));\r
    vec2 _19778 = mix(mix(mix(_19344.xy, _19345.xy, _8506), _19346.xy, _14169), _18455.xy, _13884);\r
    float _22846 = _19778.x;\r
    float _18663 = _19778.y;\r
    float _16785 = (_22846 + _18663) - 1.00392162799835205078125;\r
    float _11178 = _22846 - _18663;\r
    float _16408[8] = float[](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);\r
    int _21567;\r
    int _13039 = 0;\r
    for (;;)\r
    {\r
        if (!(_13039 < 9))\r
        {\r
            break;\r
        }\r
        vec4 _22564 = texture(g_tLayerMask, (_13810 + ((_1329[_13039].xy * 0.0009765625) * g_fColorMaskBlur)).xy);\r
        float _8268 = _22564.w;\r
        int _23989;\r
        int _13040 = 0;\r
        for (;;)\r
        {\r
            if (!(_13040 < 8))\r
            {\r
                break;\r
            }\r
            if (float(_13040) == floor(_8268 * 8.0))\r
            {\r
                _16408[_13040] += _1329[_13039].z;\r
            }\r
            _23989 = _13040 + 1;\r
            _13040 = _23989;\r
            continue;\r
        }\r
        _21567 = _13039 + 1;\r
        _13039 = _21567;\r
        continue;\r
    }\r
    bool _14874 = g_bPattern != 0;\r
    vec3 _12724;\r
    float _13137;\r
    float _16306;\r
    float _17117;\r
    vec3 _17118;\r
    float _17119;\r
    float _17120;\r
    float _17121;\r
    float _23554;\r
    SPIRV_CROSS_BRANCH\r
    if (_14874)\r
    {\r
        bool _12885;\r
        if (g_nPatternMode == 1)\r
        {\r
            _12885 = true;\r
        }\r
        else\r
        {\r
            _12885 = g_nPatternMode == 3;\r
        }\r
        float _19287;\r
        SPIRV_CROSS_BRANCH\r
        if (_12885)\r
        {\r
            _19287 = 1.0;\r
        }\r
        else\r
        {\r
            _19287 = _16408[g_nPatternReplaceIndex];\r
        }\r
        vec4 _21760 = texture(g_tPattern, _23217.xy);\r
        vec3 _16442[8] = vec3[](g_vColorTint1, g_vColorTint2, g_vColorTint3, g_vColorTint4, g_vColorTint5, g_vColorTint6, g_vColorTint7, g_vColorTint8);\r
        float _6616;\r
        float _13136;\r
        vec3 _13694;\r
        float _16305;\r
        vec3 _17114;\r
        float _17115;\r
        float _17116;\r
        SPIRV_CROSS_BRANCH\r
        if (g_nPatternMode < 2)\r
        {\r
            float _13819 = _21760.x;\r
            float _19482 = _21760.y;\r
            float _19483 = _21760.z;\r
            float _9865 = (_13819 + _19482) + _19483;\r
            float _10776;\r
            SPIRV_CROSS_BRANCH\r
            if (g_fPaintThickness > 0.0)\r
            {\r
                vec4 _20322 = texture(g_tPattern, _23217.xy, 0.5 + (0.100000001490116119384765625 * g_fPaintThickness));\r
                _10776 = pow(mix(1.0, (mix(pow(1.0 - _20322.x, g_fPaintShadowPower), 1.0, _13819) * mix(pow(1.0 - _20322.y, g_fPaintShadowPower), 1.0, _19482)) * mix(pow(1.0 - _20322.z, g_fPaintShadowPower), 1.0, _19483), _19287), 0.20000000298023223876953125);\r
            }\r
            else\r
            {\r
                _10776 = 1.0;\r
            }\r
            float _16230 = (clamp(_9865, 0.0, 1.0) * _19287) * clamp(g_fPaintThickness - (_14189 * pow(g_fWearProgress, 4.0)), 0.0, 1.0);\r
            float _21772 = _16230 * min(1.0, g_fPaintThickness);\r
            _13136 = _22201 - (_21772 * g_fPaintDurability);\r
            _16305 = mix(_10579, 0.5, _16230);\r
            _17114 = mix(_17935, vec3(0.0, 0.0, 1.0), vec3(_21772));\r
            _17115 = _9865 * g_fPaintThickness;\r
            _17116 = _10776;\r
            _13694 = mix(mix(mix(_16442[g_vPatternPaletteIndices.x - 1], _16442[g_vPatternPaletteIndices.y - 1], vec3(_13819)), _16442[g_vPatternPaletteIndices.z - 1], vec3(_19482)), _16442[g_vPatternPaletteIndices.w - 1], vec3(_19483));\r
            _6616 = _7730 * mix(1.0, g_fPatternRoughnessBrightness, _21772);\r
        }\r
        else\r
        {\r
            _13136 = _22201;\r
            _16305 = _10579;\r
            _17114 = _17935;\r
            _17115 = 1.0;\r
            _17116 = 1.0;\r
            _13694 = _21760.xyz;\r
            _6616 = _7730;\r
        }\r
        _13137 = mix(_22165, g_fPatternMetalness, _19287);\r
        _16306 = _13136;\r
        _17117 = _16305;\r
        _17118 = _17114;\r
        _17119 = _19287;\r
        _17120 = _17115;\r
        _17121 = _17116;\r
        _12724 = _13694;\r
        _23554 = _6616;\r
    }\r
    else\r
    {\r
        _13137 = _22165;\r
        _16306 = _22201;\r
        _17117 = _10579;\r
        _17118 = _17935;\r
        _17119 = 1.0;\r
        _17120 = 1.0;\r
        _17121 = 1.0;\r
        _12724 = vec3(0.0);\r
        _23554 = _7730;\r
    }\r
    vec3 _23805 = (((((((g_vColorTint1 * _16408[0]) + (g_vColorTint2 * _16408[1])) + (g_vColorTint3 * _16408[2])) + (g_vColorTint4 * _16408[3])) + (g_vColorTint5 * _16408[4])) + (g_vColorTint6 * _16408[5])) + (g_vColorTint7 * _16408[6])) + (g_vColorTint8 * _16408[7]);\r
    vec3 _18530 = _23805.xyz;\r
    vec3 _14602 = _18530 * vec3(0.077399380505084991455078125);\r
    vec3 _7676 = pow((_18530 * vec3(0.947867333889007568359375)) + vec3(0.052132703363895416259765625), vec3(2.400000095367431640625));\r
    float _21354;\r
    if (_23805.x <= 0.040449999272823333740234375)\r
    {\r
        _21354 = _14602.x;\r
    }\r
    else\r
    {\r
        _21354 = _7676.x;\r
    }\r
    float _21355;\r
    if (_23805.y <= 0.040449999272823333740234375)\r
    {\r
        _21355 = _14602.y;\r
    }\r
    else\r
    {\r
        _21355 = _7676.y;\r
    }\r
    float _19456;\r
    if (_23805.z <= 0.040449999272823333740234375)\r
    {\r
        _19456 = _14602.z;\r
    }\r
    else\r
    {\r
        _19456 = _7676.z;\r
    }\r
    vec3 _15471 = vec3(_21354, _21355, _19456);\r
    vec3 _10597 = _12724.xyz * vec3(0.077399380505084991455078125);\r
    vec3 _7677 = pow((_12724.xyz * vec3(0.947867333889007568359375)) + vec3(0.052132703363895416259765625), vec3(2.400000095367431640625));\r
    float _21356;\r
    if (_12724.x <= 0.040449999272823333740234375)\r
    {\r
        _21356 = _10597.x;\r
    }\r
    else\r
    {\r
        _21356 = _7677.x;\r
    }\r
    float _21357;\r
    if (_12724.y <= 0.040449999272823333740234375)\r
    {\r
        _21357 = _10597.y;\r
    }\r
    else\r
    {\r
        _21357 = _7677.y;\r
    }\r
    float _20482;\r
    if (_12724.z <= 0.040449999272823333740234375)\r
    {\r
        _20482 = _10597.z;\r
    }\r
    else\r
    {\r
        _20482 = _7677.z;\r
    }\r
    float _11428 = _14997 * _16306;\r
    float _20765 = mix(mix(mix(g_fCurvatureWearBoost1, g_fCurvatureWearBoost2, _13915), g_fCurvatureWearBoost3, _21941), g_fCurvatureWearBoost4, _24699) * _14997;\r
    float _12034 = clamp((_11428 * _19739.w) + _20765, 0.0, 1.0);\r
    float _22935 = _7502.x;\r
    float _11001 = _7502.y;\r
    float _19034 = smoothstep(_22935, _11001, _12034 * g_fWearProgress);\r
    float _9410 = 1.0 - _19034;\r
    float _17292 = clamp(_19034 + ((clamp(smoothstep(_22935, _11001, _12034 * (g_fWearProgress * 4.0)), 0.0, 1.0) * _9410) * _14189), 0.0, 1.0);\r
    vec3 _20940;\r
    SPIRV_CROSS_BRANCH\r
    if (_14874)\r
    {\r
        _20940 = mix(_15471, mix(vec3(_21356, _21357, _20482), _15471, vec3(_17292)), vec3(_17119));\r
    }\r
    else\r
    {\r
        _20940 = _15471;\r
    }\r
    float _23685 = dot(_20940.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125));\r
    float _11002 = _17117 * _14997;\r
    float _11013 = dFdx(_11002);\r
    float _11026 = dFdy(_11002);\r
    float _14908 = dFdx(_11002);\r
    float _23784 = dFdy(_11002);\r
    float _16103 = _10152 * _14997;\r
    float _15058 = dFdx(_16103);\r
    float _11027 = dFdy(_16103);\r
    float _14909 = dFdx(_16103);\r
    float _23785 = dFdy(_16103);\r
    float _22514 = (_18168 + _20235) + _24805;\r
    float _17067 = dFdx(_22514);\r
    float _22105 = dFdy(_22514);\r
    vec3 _18056 = max(_20940, _20940 * (1.0 + (_14997 * 0.5)));\r
    float _19227 = min(1.0, mix(_17117, _10152, _17292) + ((mix(((1.0 - abs(_11013)) * (1.0 - abs(_11026))) * clamp(abs(_14908) + abs(_23784), 0.0, 1.0), ((1.0 - abs(_15058)) * (1.0 - abs(_11027))) * clamp(abs(_14909) + abs(_23785), 0.0, 1.0), _19034) * (1.0 - clamp(abs(_17067), 0.0, 1.0))) * (1.0 - clamp(abs(_22105), 0.0, 1.0))));\r
    float _9287 = dot(vec4(_19227).xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125));\r
    vec3 _9577 = normalize(max(_18056.xyz, vec3(0.001000000047497451305389404296875)));\r
    vec3 _10951 = clamp((_9577 * min(_9287 / dot(_9577.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125)), (3.0 * _9287) * max(_18056.x, max(_18056.y, _18056.z)))).xyz, vec3(0.0), vec3(1.0));\r
    float _15624 = mix(((g_fWearProgress * _24805) * mix(mix(mix(g_fWearBleaching1, g_fWearBleaching2, _13915), g_fWearBleaching3, _21941), g_fWearBleaching4, _24699)) * mix(_14189, 0.0, clamp(_17120 - 1.0, 0.0, 1.0)), mix(mix(mix(g_fDamageBleaching1, g_fDamageBleaching2, _13915), g_fDamageBleaching3, _21941), g_fDamageBleaching4, _24699), _19034);\r
    vec3 _10558;\r
    do\r
    {\r
        if (_22177 > 0.0)\r
        {\r
            vec3 _22572 = normalize(_12690 * _17907).xyz - vec3(0.57700002193450927734375);\r
            vec3 _7057 = clamp((normalize(_22572) * 2.0) + vec3(1.0), vec3(0.0), vec3(1.0)).xyz;\r
            vec3 _15712 = _7057 * vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125);\r
            _10558 = mix(_12690, _7057 * (_17907 / ((_15712.x + _15712.y) + _15712.z)), vec3(clamp(_22177 * pow(abs(dot(_22572, vec3(0.57700002193450927734375))), 0.20000000298023223876953125), 0.0, 1.0)));\r
            break;\r
        }\r
        else\r
        {\r
            _10558 = mix(_12690, vec3(_17907), vec3(-_22177));\r
            break;\r
        }\r
        break; // unreachable workaround\r
    } while(false);\r
    vec3 _23869 = (_10951 * _12690) * 2.0;\r
    vec3 _16559 = mix(mix(_10951, _23869, vec3((_22174 * (1.0 + (g_fWearProgress * _22174))) * _9410)), (_10558 * (1.0 + mix(mix(mix(g_fGrimeBrightness1, g_fGrimeBrightness2, _13915), g_fGrimeBrightness3, _21941), g_fGrimeBrightness4, _24699))) * _19227, vec3(_15624));\r
    vec3 _9452 = _16559.xyz;\r
    vec3 _10559;\r
    do\r
    {\r
        if (_22168 > 0.0)\r
        {\r
            vec3 _22573 = normalize(_20940.xyz * dot(_20940.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))).xyz - vec3(0.57700002193450927734375);\r
            vec3 _7058 = clamp((normalize(_22573) * 2.0) + vec3(1.0), vec3(0.0), vec3(1.0)).xyz;\r
            vec3 _15713 = _7058 * vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125);\r
            _10559 = mix(_9452, _7058 * (dot(_9452, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125)) / ((_15713.x + _15713.y) + _15713.z)), vec3(clamp(_22168 * pow(abs(dot(_22573, vec3(0.57700002193450927734375))), 0.20000000298023223876953125), 0.0, 1.0)));\r
            break;\r
        }\r
        else\r
        {\r
            _10559 = mix(_9452, vec3(dot(_16559.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))), vec3(-_22168));\r
            break;\r
        }\r
        break; // unreachable workaround\r
    } while(false);\r
    vec3 _19489 = vec3(_19034);\r
    vec3 _6932 = mix(_16559, _10559 * (1.0 + mix(mix(mix(g_fDamageBrightness1, g_fDamageBrightness2, _13915), g_fDamageBrightness3, _21941), g_fDamageBrightness4, _24699)), _19489);\r
    vec3 _12529 = mix(_6932, _12690 * _6932, vec3((smoothstep(0.449999988079071044921875, 0.75, (1.0 - ((_18168 * _20235) * _20235)) * g_fWearProgress) * (1.0 - (_23685 * 0.5))) * mix(mix(mix(g_fGrungeMax1, g_fGrungeMax2, _13915), g_fGrungeMax3, _21941), g_fGrungeMax4, _24699)));\r
    vec3 _7286 = _12529.xyz;\r
    float _15036 = dot(_7286, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125)) * 0.5;\r
    float _9533 = _12529.x;\r
    float _16877 = _12529.y;\r
    bool _12886;\r
    if (_9533 > _16877)\r
    {\r
        _12886 = _9533 > _12529.z;\r
    }\r
    else\r
    {\r
        _12886 = false;\r
    }\r
    vec3 _10970;\r
    vec3 _12555;\r
    if (_12886)\r
    {\r
        _10970 = vec3(0.60000002384185791015625, 1.0, 0.0) + _12529.zxy;\r
        _12555 = vec3(0.20000000298023223876953125, 0.60000002384185791015625, 1.0) + _12529.zyx;\r
    }\r
    else\r
    {\r
        bool _12887;\r
        if (_16877 > _9533)\r
        {\r
            _12887 = _16877 > _12529.z;\r
        }\r
        else\r
        {\r
            _12887 = false;\r
        }\r
        vec3 _13212;\r
        vec3 _15670;\r
        if (_12887)\r
        {\r
            _13212 = vec3(0.60000002384185791015625, 1.0, 0.0) + _12529.zxy;\r
            _15670 = vec3(0.20000000298023223876953125, 0.60000002384185791015625, 1.0) + _12529.yzx;\r
        }\r
        else\r
        {\r
            _13212 = vec3(0.60000002384185791015625, 1.0, 0.0);\r
            _15670 = vec3(0.20000000298023223876953125, 0.60000002384185791015625, 1.0);\r
        }\r
        _10970 = _13212;\r
        _12555 = _15670;\r
    }\r
    bool _21112;\r
    float _6982 = (pow(1.0 - _23685, 3.5) * 0.300000011920928955078125) + ((length(_12529 - vec3(_15036)) * 0.1500000059604644775390625) + 0.0500000007450580596923828125);\r
    float _22476 = pow(_20235, 8.0);\r
    vec3 _11286;\r
    do\r
    {\r
        _21112 = _6982 > 0.0;\r
        if (_21112)\r
        {\r
            vec3 _22574 = normalize(_12555.xyz * dot(_12555.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))).xyz - vec3(0.57700002193450927734375);\r
            vec3 _7059 = clamp((normalize(_22574) * 2.0) + vec3(1.0), vec3(0.0), vec3(1.0)).xyz;\r
            vec3 _15714 = _7059 * vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125);\r
            _11286 = mix(_7286, _7059 * (_15036 / ((_15714.x + _15714.y) + _15714.z)), vec3(clamp(_6982 * pow(abs(dot(_22574, vec3(0.57700002193450927734375))), 0.20000000298023223876953125), 0.0, 1.0)));\r
            break;\r
        }\r
        else\r
        {\r
            _11286 = mix(_7286, vec3(dot(_12529.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))), vec3(-_6982));\r
            break;\r
        }\r
        break; // unreachable workaround\r
    } while(false);\r
    vec3 _16611;\r
    do\r
    {\r
        if (_21112)\r
        {\r
            vec3 _22575 = normalize(_10970.xyz * dot(_10970.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))).xyz - vec3(0.57700002193450927734375);\r
            vec3 _7060 = clamp((normalize(_22575) * 2.0) + vec3(1.0), vec3(0.0), vec3(1.0)).xyz;\r
            vec3 _15715 = _7060 * vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125);\r
            _16611 = mix(_7286, _7060 * (_15036 / ((_15715.x + _15715.y) + _15715.z)), vec3(clamp(_6982 * pow(abs(dot(_22575, vec3(0.57700002193450927734375))), 0.20000000298023223876953125), 0.0, 1.0)));\r
            break;\r
        }\r
        else\r
        {\r
            _16611 = mix(_7286, vec3(dot(_12529.xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))), vec3(-_6982));\r
            break;\r
        }\r
        break; // unreachable workaround\r
    } while(false);\r
    vec3 _17278 = clamp(mix(mix(_11286, _16611, vec3(clamp(_22476 * _22452.x, 0.0, 1.0))), _12529, vec3(clamp(_22452.z * (0.5 + (_22476 * 0.5)), 0.0, 1.0))), vec3(0.0), vec3(1.0));\r
    vec2 _13138;\r
    float _16324;\r
    _13138 = vec2(0.0);\r
    _16324 = 0.0;\r
    vec2 _10648;\r
    float _14733;\r
    int _18386;\r
    int _17017 = 0;\r
    for (;;)\r
    {\r
        if (!(_17017 < 4))\r
        {\r
            break;\r
        }\r
        vec2 _10548 = (_15902 + (((_592[_17017] * 0.0009765625) * _22171) * (1.0 + _17120))).xy;\r
        float _24694 = _19034 - smoothstep(_22935, _11001, clamp((mix(mix(mix(texture(g_tGrunge, vec3(_10548, 0.0)).w, texture(g_tGrunge, vec3(_10548, 1.0)).w, _13915), texture(g_tGrunge, vec3(_10548, 2.0)).w, _21941), texture(g_tGrunge, vec3(_10548, 3.0)).w, _24699) * _11428) + _20765, 0.0, 1.0) * g_fWearProgress);\r
        _10648 = _13138.xy - (_592[_17017] * _24694);\r
        _14733 = _16324 + abs(_24694);\r
        _18386 = _17017 + 1;\r
        _13138 = _10648;\r
        _16324 = _14733;\r
        _17017 = _18386;\r
        continue;\r
    }\r
    float _7827 = _16324 * 0.25;\r
    vec2 _11392 = _13138.xy * (_22171 * 0.25);\r
    vec2 _23775;\r
    SPIRV_CROSS_BRANCH\r
    if (g_nPatternMode < 2)\r
    {\r
        float _11401 = (0.0009765625 * g_fPaintThickness) * (1.0 - _7827);\r
        vec2 _13155;\r
        _13155 = vec2(0.0);\r
        vec2 _11588;\r
        int _11797;\r
        int _16208 = 0;\r
        for (;;)\r
        {\r
            if (!(_16208 < 4))\r
            {\r
                break;\r
            }\r
            vec4 _19373 = texture(g_tPattern, (_23217.xy + ((_592[_16208] * _11401) * 2.0)).xy);\r
            float _16002 = _19373.x;\r
            float _18770 = _19373.y;\r
            float _14681 = _19373.z;\r
            _11588 = _13155.xy - ((((_592[_16208] * (_17120 - (((_16002 + _18770) + _14681) * g_fPaintThickness))).xy * (clamp(_9410, 0.0, 1.0) * _17119)).xy * (1.0 - min(min(_16002, _14681 - min(_16002, _18770)), _18770 - _16002))) * 0.5);\r
            _11797 = _16208 + 1;\r
            _13155 = _11588;\r
            _16208 = _11797;\r
            continue;\r
        }\r
        float _6962 = dot(_13155.xy, g_vPatternTexRotationXform0.xy);\r
        vec2 _8112 = vec2(_6962, dot(_13155.xy, g_vPatternTexRotationXform1.xy));\r
        float _10826 = _6962 * g_fFlipFixup;\r
        _8112.x = _10826;\r
        vec2 _12501;\r
        if (_3033.x > 0.0)\r
        {\r
            vec2 _21219 = _8112;\r
            _21219.x = _10826 * (-1.0);\r
            _12501 = _21219;\r
        }\r
        else\r
        {\r
            _12501 = _8112;\r
        }\r
        _23775 = _12501;\r
    }\r
    else\r
    {\r
        _23775 = vec2(0.0);\r
    }\r
    vec3 _24364 = mix(_17118, normalize(vec3(vec2(_16785, _11178), (1.0 - abs(_16785)) - abs(_11178))), _19489);\r
    vec2 _22606 = _24364.xy * mix(mix(mix(g_fDetailNormalContrast1, g_fDetailNormalContrast2, _13915), g_fDetailNormalContrast3, _21941), g_fDetailNormalContrast4, _24699);\r
    vec3 _8673;\r
    _8673.x = _22606.x;\r
    _8673.y = _22606.y;\r
    vec3 _10041 = normalize(vec3(((_17934.xy + _8673.xy) - vec2(-dot(_11392, g_vGrungeTexRotationXform0.xy), dot(_11392, g_vGrungeTexRotationXform1.xy)).xy) + _23775.xy, _17934.z));\r
    float _19526 = mix(mix(_13137, mix(mix(mix(g_fDamageMetalness1, g_fDamageMetalness2, _13915), g_fDamageMetalness3, _21941), g_fDamageMetalness4, _24699), _19034), mix(mix(mix(g_fDamageEdgeMetalness1, g_fDamageEdgeMetalness2, _13915), g_fDamageEdgeMetalness3, _21941), g_fDamageEdgeMetalness4, _24699), _7827);\r
    float _11543 = mix(mix(mix(mix(g_fDetailCloth1, g_fDetailCloth2, _13915), g_fDetailCloth3, _21941), g_fDetailCloth4, _24699), mix(mix(mix(g_fDamageCloth1, g_fDamageCloth2, _13915), g_fDamageCloth3, _21941), g_fDamageCloth4, _24699), max(_17292, _7827)) * (1.0 - _19526);\r
    vec2 _22792 = mix(mix(vec2(1.0) * mix(min(1.0, _23554), (1.0 - _17907) + mix(mix(mix(g_fGrungeRoughnessBrightness1, g_fGrungeRoughnessBrightness2, _13915), g_fGrungeRoughnessBrightness3, _21941), g_fGrungeRoughnessBrightness4, _24699), _15624), vec2(clamp(((mix(mix(mix(g_fDamageRoughnessContrast1, g_fDamageRoughnessContrast2, _13915), g_fDamageRoughnessContrast3, _21941), g_fDamageRoughnessContrast4, _24699) * (((_17411 * _17411) * 0.85000002384185791015625) + (-0.3499999940395355224609375))) + 0.5) * mix(mix(mix(g_fDamageRoughnessBrightness1, g_fDamageRoughnessBrightness2, _13915), g_fDamageRoughnessBrightness3, _21941), g_fDamageRoughnessBrightness4, _24699), 0.0, 1.0)), vec2(_19034)).xy, vec2(mix(mix(mix(g_fDamageEdgeRoughness1, g_fDamageEdgeRoughness2, _13915), g_fDamageEdgeRoughness3, _21941), g_fDamageEdgeRoughness4, _24699)), vec2(_7827));\r
    vec3 _7958 = normalize(max(vec3(0.0003000000142492353916168212890625), _17278.xyz));\r
    vec3 _23898 = mix(g_vTextileAlbedoLevels.xyz, g_vMetallicTextileAlbedoLevels.xyz, vec3(_19526));\r
    float _22205 = ((_20235 * pow(_24364.z, 0.20000000298023223876953125)) * (1.0 - (_16324 * 0.0500000007450580596923828125))) * mix(_17121, 1.0, _19034);\r
    _10041.y = -_10041.y;\r
    vec3 _23712 = normalize(_10041.xyz);\r
    float _21931 = _22792.x;\r
    oAlbedo = vec4(mix(_17278.xyz, ((_7958.xyz * mix(min(_23898.x, dot(mix(_10951, _23869, vec3(_22174)).xyz, vec3(0.2125000059604644775390625, 0.7153999805450439453125, 0.07209999859333038330078125))), _23898.z, clamp(pow(max(_17278.x, max(_17278.y, _17278.z)), _23898.y), 0.0, 1.0))) / vec3(max(_7958.x, max(_7958.y, _7958.z)))).xyz, vec3(g_fWearProgress)).xyz, 1.0);\r
    // The composite flips y for its normal output (before encoding it); undo that for a GL normal map.\r
    oNormal = vec4(vec3(_23712.x, -_23712.y, _23712.z) * 0.5 + 0.5, 1.0);\r
    oOrm = vec4(_22205, _22792.x, _19526, 1.0);\r
    // Cloth sheen takes the fabric's own color (csgo_character: ApplySheen(0.04, albedo, clothMask)).\r
    oCloth = vec4(oAlbedo.rgb * clamp(_11543, 0.0, 1.0), 1.0);\r
}\r
`,Hc="expression (opcode 0x1a not supported)",Kc=[.667],Yc="expression (opcode 0x1a not supported)",Qc=[.04500000178813934,1.3219327509069885,1],Zc=[.07999999821186066,1.3219327509069885,.9199999570846558],Jc="expression (opcode 0x1d not supported)",eu="expression (opcode 0x1d not supported)",tu="expression (opcode 0x1d not supported)",nu="expression (opcode 0x1d not supported)",au="expression (opcode 0x1d not supported)",ou=[.047],su="expression (opcode 0x1d not supported)",ru=[4],iu=[0],lu=[1],cu=[0],uu=[0],fu=[1],mu=[0,1],du=[0],hu=[1],pu=[0],gu=[0],vu=[0],_u=[0],xu=[0],yu=[1],wu=[0],bu=[1],ku=[.8],Su=[0],Pu=[0],Mu=[1],Cu=[.8],Ru=[.25],Tu=[0],Du=[0],Au=[2],Eu="expression (opcode 0x1d not supported)",Lu="expression (opcode 0x1d not supported)",Iu="expression (opcode 0x1d not supported)",Fu="expression (opcode 0x1d not supported)",zu="expression (opcode 0x1d not supported)",Bu=[1],Nu=[0],Ou=[1],Uu=[.5],Gu="expression (opcode 0x1d not supported)",ju=[0],Wu="expression (opcode 0x1d not supported)",$u=[0],Xu=[.15,.11,.08],Vu=[.23,.16,.26],qu=[.16,.16,.28],Hu=[.2,.3,.3],Ku=[.09,.16,.1],Yu=[.29,.26,.11],Qu=[.32,.22,.12],Zu=[.21,.12,.09],Ju=[5,6,7,8],e0=[.047],t0="expression (opcode 0x1d not supported)",n0=[4],a0=[0],o0=[1],s0=[0],r0=[0],i0=[1],l0=[0,1],c0=[0],u0=[1],f0=[0],m0=[0],d0=[0],h0=[0],p0=[0],g0=[1],v0=[0],_0=[1],x0=[.8],y0=[0],w0=[0],b0=[1],k0=[.8],S0=[.25],P0=[0],M0=[0],C0=[.047],R0="expression (opcode 0x1d not supported)",T0=[4],D0=[0],A0=[1],E0=[0],L0=[0],I0=[1],F0=[0,1],z0=[0],B0=[1],N0=[0],O0=[0],U0=[0],G0=[0],j0=[0],W0=[1],$0=[0],X0=[1],V0=[.8],q0=[0],H0=[0],K0=[1],Y0=[.8],Q0=[.25],Z0=[0],J0=[0],ef=[.047],tf="expression (opcode 0x1d not supported)",nf=[4],af=[0],of=[1],sf=[0],rf=[0],lf=[1],cf=[0,1],uf=[0],ff=[1],mf=[0],df=[0],hf=[0],pf=[0],gf=[0],vf=[1],_f=[0],xf=[1],yf=[.8],wf=[0],bf=[0],kf=[1],Sf=[.8],Pf=[.25],Mf=[0],Cf=[0],Rf=[0,0],Tf=[0],Df=[2.5],Af=[0,0],Ef=[0],Lf=[2.5],If={g_bPattern:Hc,g_flSheenScale:Kc,g_nOutputMode:Yc,g_vTextileAlbedoLevels:Qc,g_vMetallicTextileAlbedoLevels:Zc,g_vGrungeTexCoordXform0:Jc,g_vGrungeTexCoordXform1:eu,g_vGrungeTexRotationXform0:tu,g_vGrungeTexRotationXform1:nu,g_fWearProgress:au,g_fDetailBlackPoint1:ou,g_fDetailBlackPointCompensation1:su,g_fDetailScale1:ru,g_fDetailRoughnessContrast1:iu,g_fDetailRoughnessBrightness1:lu,g_fDetailMetalness1:cu,g_fDetailCloth1:uu,g_fDetailNormalContrast1:fu,g_vDamageLevels1:mu,g_fDamageRoughnessContrast1:du,g_fDamageRoughnessBrightness1:hu,g_fDamageSaturation1:pu,g_fDamageBrightness1:gu,g_fDamageMetalness1:vu,g_fDamageCloth1:_u,g_fDamageBleaching1:xu,g_fCurvaturePower1:yu,g_fCurvatureWearBoost1:wu,g_fDamageNormalEdgeWidth1:bu,g_fDamageEdgeRoughness1:ku,g_fDamageEdgeMetalness1:Su,g_fDetailGrunge1:Pu,g_fGrungeMax1:Mu,g_fGrungeRoughnessBrightness1:Cu,g_fWearBleaching1:Ru,g_fGrimeSaturation1:Tu,g_fGrimeBrightness1:Du,g_fColorMaskBlur:Au,g_fFlipFixup:Eu,g_vPatternTexCoordXform0:Lu,g_vPatternTexCoordXform1:Iu,g_vPatternTexRotationXform0:Fu,g_vPatternTexRotationXform1:zu,g_fPatternRoughnessBrightness:Bu,g_fPatternMetalness:Nu,g_fPaintThickness:Ou,g_fPaintDurability:Uu,g_fPaintShadowPower:Gu,g_fPatternDetailInfluence:ju,g_nPatternReplaceIndex:Wu,g_nPatternMode:$u,g_vColorTint1:Xu,g_vColorTint2:Vu,g_vColorTint3:qu,g_vColorTint4:Hu,g_vColorTint5:Ku,g_vColorTint6:Yu,g_vColorTint7:Qu,g_vColorTint8:Zu,g_vPatternPaletteIndices:Ju,g_fDetailBlackPoint2:e0,g_fDetailBlackPointCompensation2:t0,g_fDetailScale2:n0,g_fDetailRoughnessContrast2:a0,g_fDetailRoughnessBrightness2:o0,g_fDetailMetalness2:s0,g_fDetailCloth2:r0,g_fDetailNormalContrast2:i0,g_vDamageLevels2:l0,g_fDamageRoughnessContrast2:c0,g_fDamageRoughnessBrightness2:u0,g_fDamageSaturation2:f0,g_fDamageBrightness2:m0,g_fDamageMetalness2:d0,g_fDamageCloth2:h0,g_fDamageBleaching2:p0,g_fCurvaturePower2:g0,g_fCurvatureWearBoost2:v0,g_fDamageNormalEdgeWidth2:_0,g_fDamageEdgeRoughness2:x0,g_fDamageEdgeMetalness2:y0,g_fDetailGrunge2:w0,g_fGrungeMax2:b0,g_fGrungeRoughnessBrightness2:k0,g_fWearBleaching2:S0,g_fGrimeSaturation2:P0,g_fGrimeBrightness2:M0,g_fDetailBlackPoint3:C0,g_fDetailBlackPointCompensation3:R0,g_fDetailScale3:T0,g_fDetailRoughnessContrast3:D0,g_fDetailRoughnessBrightness3:A0,g_fDetailMetalness3:E0,g_fDetailCloth3:L0,g_fDetailNormalContrast3:I0,g_vDamageLevels3:F0,g_fDamageRoughnessContrast3:z0,g_fDamageRoughnessBrightness3:B0,g_fDamageSaturation3:N0,g_fDamageBrightness3:O0,g_fDamageMetalness3:U0,g_fDamageCloth3:G0,g_fDamageBleaching3:j0,g_fCurvaturePower3:W0,g_fCurvatureWearBoost3:$0,g_fDamageNormalEdgeWidth3:X0,g_fDamageEdgeRoughness3:V0,g_fDamageEdgeMetalness3:q0,g_fDetailGrunge3:H0,g_fGrungeMax3:K0,g_fGrungeRoughnessBrightness3:Y0,g_fWearBleaching3:Q0,g_fGrimeSaturation3:Z0,g_fGrimeBrightness3:J0,g_fDetailBlackPoint4:ef,g_fDetailBlackPointCompensation4:tf,g_fDetailScale4:nf,g_fDetailRoughnessContrast4:af,g_fDetailRoughnessBrightness4:of,g_fDetailMetalness4:sf,g_fDetailCloth4:rf,g_fDetailNormalContrast4:lf,g_vDamageLevels4:cf,g_fDamageRoughnessContrast4:uf,g_fDamageRoughnessBrightness4:ff,g_fDamageSaturation4:mf,g_fDamageBrightness4:df,g_fDamageMetalness4:hf,g_fDamageCloth4:pf,g_fDamageBleaching4:gf,g_fCurvaturePower4:vf,g_fCurvatureWearBoost4:_f,g_fDamageNormalEdgeWidth4:xf,g_fDamageEdgeRoughness4:yf,g_fDamageEdgeMetalness4:wf,g_fDetailGrunge4:bf,g_fGrungeMax4:kf,g_fGrungeRoughnessBrightness4:Sf,g_fWearBleaching4:Pf,g_fGrimeSaturation4:Mf,g_fGrimeBrightness4:Cf,g_fGrungeTexCoordOffset:Rf,g_fGrungeTexCoordRotation:Tf,g_fGrungeTexCoordScale:Df,g_fPatternTexCoordOffset:Af,g_fPatternTexCoordRotation:Ef,g_fPatternTexCoordScale:Lf},es=`
in vec3 position;
uniform vec2 uUvOffset;
out vec2 vUv;
void main() {
  vUv = uUvOffset + position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,Ff=[...Jo.matchAll(/^uniform (?:highp )?(\w+) (\w+);$/gm)].map(([,t,e])=>({type:t,name:e})),He=If,Ya=2048,zf=`
precision highp float;
uniform sampler2D uSrc;
in vec2 vUv;
out vec4 oColor;
void main() { oColor = texture(uSrc, vUv); }`,Bf=["g_tDetail","g_tDetailNormal","g_tDamageNormal","g_tGrunge"];function ts(t,e){const{width:n,height:a}=e[0].image,o=new wo(n,a,e.length,{generateMipmaps:!0,minFilter:Ne,wrapS:ee,wrapT:ee});o.texture.wrapS=o.texture.wrapT=ee;const s=new Ie({glslVersion:Fe,vertexShader:es,fragmentShader:zf,depthTest:!1,depthWrite:!1,uniforms:{uSrc:{value:null},uUvOffset:{value:new H}}}),r=new F(new _e(2,2),s),i=new Bt,l=t.getRenderTarget();return e.forEach((f,c)=>{s.uniforms.uSrc.value=f,t.setRenderTarget(o,c),t.render(r,i)}),t.setRenderTarget(l),s.dispose(),r.geometry.dispose(),{texture:o.texture,dispose:()=>o.dispose()}}class ns{constructor(e,n,a,o){this.item=e,this.vmat=n,this.side=o;const s={uUvOffset:{value:new H(o==="right"?-1:0,0)}};for(const{type:u,name:m}of Ff)s[m]={value:u.startsWith("sampler")?a[m]??null:this.paramValue(u,m)};this.composite=new Ie({glslVersion:Fe,vertexShader:es,fragmentShader:Jo,uniforms:s,depthTest:!1,depthWrite:!1}),this.quad=new F(new _e(2,2),this.composite),this.quad.frustumCulled=!1,this.target=new ze(Ya,Ya,{count:4,generateMipmaps:!0,minFilter:Ne,wrapS:ee,wrapT:ee});const[r,i,l,f]=this.target.textures;for(const u of this.target.textures)u.wrapS=u.wrapT=ee,u.colorSpace=xt;const c=n.floats.g_flSheenScale??He.g_flSheenScale[0];this.material=new Ue({map:r,normalMap:i,aoMap:l,roughnessMap:l,metalnessMap:l,roughness:1,metalness:1,sheen:1,sheenColor:new fe(1,1,1).multiplyScalar(Math.min(1,c*.5)),sheenColorMap:f,sheenRoughness:.6})}item;vmat;side;material;target;composite;quad;camera=new Bt;dirty=!0;paramValue(e,n){const a=this.vmat,o=(i,l=0)=>a.floats[i]??a.ints[i]??a.vectors[i]?.[l]??He[i]?.[l]??0,s=/^g_fDetailBlackPointCompensation(\d)$/.exec(n);if(s)return 1-o("g_fDetailBlackPoint"+s[1]);switch(n){case"g_bPattern":return a.ints.F_PATTERN?1:0;case"g_nOutputMode":return 0;case"g_fWearProgress":return 0;case"g_fFlipFixup":return this.flip?-1:1;case"g_fPaintShadowPower":return Math.max(.01,o("g_fPaintThickness")*.15);case"g_nPatternReplaceIndex":return o("g_nPatternReplaceIndex")-1}if(/TexCoordXform|TexRotationXform/.test(n))return new B;const r=a.vectors[n]??(Array.isArray(He[n])?He[n]:[o(n)]);switch(e){case"vec2":return new H(r[0],r[1]??0);case"vec3":return new k(r[0],r[1]??0,r[2]??0);case"vec4":case"ivec4":return new B(r[0],r[1]??0,r[2]??0,r[3]??0);default:return o(n)}}setFloat(e){const n=this.vmat.floats.g_fWearExponent??this.vmat.ints.g_fWearExponent??1;this.composite.uniforms.g_fWearProgress.value=Math.pow(Math.max(0,e),n),this.dirty=!0}get flip(){const e=!!this.vmat.ints.g_bFlipFixup,n=this.item.leftAttrSides;return n?n.includes(this.side)?!e:e:this.side==="right"&&e}setSeed(e){const n=e(0,1),a=e(0,1),o=e(0,360),s=e(0,1),r=e(0,1),i=e(0,360),l=this.composite.uniforms,f=_=>this.vmat.floats[_]??He[_][0],c=this.item.patternRotation??o,u=this.flip,m=this.side==="right",d=(_,[x,P])=>{l[_+"0"].value=x,l[_+"1"].value=P},[h,p]=Ye(f("g_fPatternTexCoordScale"),u?-c:c,[n,a]),v=m?u?-1:1:0,g=m?-1:1;l.g_vPatternTexCoordXform0.value=new B(g*h.x,g*h.y,0,g*(h.w+v*h.x)),l.g_vPatternTexCoordXform1.value=new B(p.x,p.y,0,p.w+v*p.x),d("g_vPatternTexRotationXform",Ye(1,u?c:-c,[0,0])),d("g_vGrungeTexCoordXform",Ye(f("g_fGrungeTexCoordScale"),i,[s,r])),d("g_vGrungeTexRotationXform",Ye(1,-i,[0,0])),this.dirty=!0}update(e){if(!this.dirty)return;this.dirty=!1;const n=e.getRenderTarget();e.setRenderTarget(this.target),e.render(this.quad,this.camera),e.setRenderTarget(n)}dispose(){this.material.dispose(),this.composite.dispose(),this.quad.geometry.dispose(),this.target.dispose()}}const ft=2048,Qa="7";let Za=null,Ja=null,eo=null;const Rn={g_vUvScale1:"vec2",g_vUvOffset1:"vec2",g_vUvScale2:"vec2",g_vUvOffset2:"vec2",g_vUvScale3:"vec2",g_vUvOffset3:"vec2",g_vUvScale4:"vec2",g_vUvOffset4:"vec2",g_vDamageTexCoordXform0:"vec4",g_vDamageTexCoordXform1:"vec4",g_vGrimeTexCoordXform0:"vec4",g_vGrimeTexCoordXform1:"vec4",g_vPatternTexCoordScale:"vec2",g_bFlipFixup:"int",g_fPatternNormalDistortion:"float",g_vPatternTexCoordXform0:"vec4",g_vPatternTexCoordXform1:"vec4"};function Nf(t){const e={0:["vec4","vec4(uv0, uv0)"],1:["vec4","vec4(xf(flipped, g_vPatternTexCoordXform0, g_vPatternTexCoordXform1), vec2(g_fPatternNormalDistortion) * g_vPatternTexCoordScale)"],2:["vec4","vec4(uv0 * g_vUvScale1 + g_vUvOffset1, uv0 * g_vUvScale2 + g_vUvOffset2)"],3:["vec4","vec4(uv0 * g_vUvScale3 + g_vUvOffset3, uv0 * g_vUvScale4 + g_vUvOffset4)"],4:["vec4","vec4(xf(uv0, g_vDamageTexCoordXform0, g_vDamageTexCoordXform1), xf(uv0, g_vGrimeTexCoordXform0, g_vGrimeTexCoordXform1))"],5:["vec3","vec3(0.0, 0.0, 1.0)"],6:["vec4","vec4(1.0, 0.0, 0.0, 1.0)"]};return`precision highp float;
precision highp int;
in vec3 position;
in vec2 uv;
uniform vec2 uUvOffset;
${Object.entries(Rn).map(([n,a])=>`uniform ${a} ${n};`).join(`
`)}
${Object.entries(t).map(([n,a])=>`out ${e[+n][0]} ${a};`).join(`
`)}
vec2 xf(vec2 p, vec4 x0, vec4 x1) { return vec2(dot(p, x0.xy) + x0.w, dot(p, x1.xy) + x1.w); }
void main() {
  vec2 uv0 = uv + uUvOffset;
  vec2 flipped = g_bFlipFixup != 0 ? vec2(-uv0.x, uv0.y) : uv0;
${Object.entries(t).map(([n,a])=>`  ${a} = ${e[+n][1]};`).join(`
`)}
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`}function Of(t){const e=t.replace(/normalize\(cross\((dFdy\(\w+\)), (dFdx\(\w+\))\)\)/g,"safeNormalize(cross($1, $2))");return e===t?t:e.replace("void main()",`vec3 safeNormalize(vec3 v) { float l = length(v); return l > 1e-12 ? v / l : vec3(0.0, 0.0, 1.0); }

void main()`)}const Uf=`precision highp float;
uniform sampler2D uAlbedo; uniform sampler2D uNormal; uniform sampler2D uMetal; uniform sampler2D uAo;
in vec2 vUv;
layout(location = 0) out vec4 oAlbedo;
layout(location = 1) out vec4 oNormal;
layout(location = 2) out vec4 oOrm;
layout(location = 3) out vec4 oCloth;
float cv(float l) { return l <= 0.0031308 ? l * 12.92 : 1.055 * pow(l, 1.0 / 2.4) - 0.055; }
void main() {
  vec3 albedo = texture(uAlbedo, vUv).rgb;
  vec4 n = texture(uNormal, vUv);
  // hemi-octahedral normal (x, y) → vector; the composite flips y for its normal output.
  float a = cv(n.x) * 2.0 - 1.0, b = cv(n.y) * 2.0 - 1.0;
  vec2 p = vec2(a + b, a - b) * 0.5;
  vec3 nn = normalize(vec3(p, 1.0 - abs(p.x) - abs(p.y)));
  vec4 m = texture(uMetal, vUv);
  float cloth = cv(m.z);
  oAlbedo = vec4(albedo, 1.0);
  oNormal = vec4(vec3(nn.x, -nn.y, nn.z) * 0.5 + 0.5, 1.0);
  oOrm = vec4(cv(texture(uAo, vUv).x), cv(n.z), cv(m.y), 1.0);
  oCloth = vec4(albedo * clamp(cloth, 0.0, 1.0), 1.0);
}`,Gf=`in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;class st{constructor(e,n,a,o,s,r,i,l,f){this.table=e,this.uniformList=n,this.inputs=s,this.side=i,this.averages=l,this.disposers=f;const c={uUvOffset:{value:new H(0,0)}};for(const[g]of n)c[g]={value:null};for(const[g,_]of Object.entries(r))c[g]={value:_};for(const g of Object.keys(Rn))c[g]={value:null};this.program=new Ie({glslVersion:Fe,vertexShader:Nf(a),fragmentShader:o,uniforms:c,depthTest:!1,depthWrite:!1});const u=()=>new ze(ft,ft,{type:Nt,depthBuffer:!1,wrapS:ee,wrapT:ee});this.modes=[u(),u(),u(),u()],this.resolve=new Ie({glslVersion:Fe,vertexShader:Gf,fragmentShader:Uf,depthTest:!1,depthWrite:!1,uniforms:{uAlbedo:{value:this.modes[0].texture},uNormal:{value:this.modes[1].texture},uMetal:{value:this.modes[2].texture},uAo:{value:this.modes[3].texture}}}),this.quad=new F(new _e(2,2),this.program),this.quad.frustumCulled=!1,this.target=new ze(ft,ft,{count:4,generateMipmaps:!0,minFilter:Ne,wrapS:ee,wrapT:ee});for(const g of this.target.textures)g.wrapS=g.wrapT=ee,g.colorSpace=xt;const[m,d,h,p]=this.target.textures,v=Number(s.material.g_flSheenScale??1);this.material=new Ue({map:m,normalMap:d,aoMap:h,roughnessMap:h,metalnessMap:h,roughness:1,metalness:1,sheen:1,sheenColor:new fe(1,1,1).multiplyScalar(Math.min(1,v*.5)),sheenColorMap:p,sheenRoughness:.6})}table;uniformList;inputs;side;averages;disposers;material;program;resolve;quad;camera=new Bt;modes;target;overrides={};dirty=!0;static async create(e,n,a,o,s){Za??=fetch(n+Dt+"customglove.json").then(d=>d.json()),Ja??=fetch(n+Dt+`cg_${Qa}.frag.glsl`).then(d=>d.text()).then(Of),eo??=fetch(n+"extracted/viewer/texture_average.json").then(d=>d.ok?d.json():{}).catch(()=>({}));const[r,i,l]=await Promise.all([Za,Ja,eo]),f=r.combos[Qa],c=async d=>{const h=a.textures[d];return h?s(h,r.ps[d]?.srgb??!1):Xo(d)},u={};await Promise.all(f.textures.map(async d=>{u[d]=await c(d)}));const m=[];for(const d of r.sets??[]){const h=await Promise.all([1,2,3,4].map(v=>c(d+v))),p=ts(e,h);u[d]=p.texture,m.push(p.dispose)}return new st(r,f.uniforms,f.inputs,i,a,u,o,l,m)}setFloat(e){const n=Math.pow(Math.max(0,e),.45454545454545453);this.overrides.g_flWearAmount=n,this.overrides.g_fWearProgress=n,this.dirty=!0}rollSeed(e){const n=this.inputs.rollPlan;if(!n.groups?.length)return this.setSeed(at(this.side==="right"?e+1:e));const a=this.side==="right"?"1":"0",o=s=>(s.var==="seed_offset"?a:n.flags?.[s.var]??"0")===s.value!==s.not;for(const s of n.groups){if(!s.when.every(o))continue;const r=at(s.seed==="g_nRandomSeedAlt"?e+1:e);for(const i of s.vars){const[l,f="x"]=i.split("."),c=n.rolls.find(d=>d.var===l),u=n.fixed[l]??[0],m=Array.from(f,(d,h)=>{const p=r(c?.min?.[h]??0,c?.max?.[h]??1);return!c||c.fixed||!c.min?u[h]??0:p});this.overrides[l]=m.length===1?m[0]:m}}this.dirty=!0}setSeed(e){const n=this.inputs.rollPlan;for(const a of n.rolls){const o=n.fixed[a.var]??[0],s=a.min?.length??(/^g_v/.test(a.var)?2:1),r=Array.from({length:s},(i,l)=>{const f=e(a.min?.[l]??0,a.max?.[l]??1);return a.fixed||!a.min?o[l]??0:f});this.overrides[a.var]=r.length===1?r[0]:r}this.dirty=!0}update(e){if(!this.dirty)return;this.dirty=!1;const n=this.program.uniforms,a=this.context();for(const[s,r]of this.uniformList)n[s].value=Et(this.table.ps[s],s,r,a);for(const[s,r]of Object.entries(Rn))n[s].value=Et(this.table.vs[s],s,r,a);const o=e.getRenderTarget();this.quad.material=this.program,this.modes.forEach((s,r)=>{n.g_nOutputMode.value=r,e.setRenderTarget(s),e.render(this.quad,this.camera)}),this.quad.material=this.resolve,e.setRenderTarget(this.target),e.render(this.quad,this.camera),e.setRenderTarget(o)}dispose(){this.material.dispose(),this.program.dispose(),this.resolve.dispose(),this.quad.geometry.dispose(),this.target.dispose();for(const e of this.modes)e.dispose();for(const e of this.disposers)e()}context(){const e=this.inputs.params,n=this.table,a=o=>{if(o in this.overrides)return this.overrides[o];if(o==="g_bFlipFixup"&&this.side==="left")return 0;if(o.startsWith("g_t"))return o;const s=e[o];if(typeof s=="number")return s;if(typeof s=="boolean")return+s;if(Array.isArray(s))return/^g_vColorTint\d$/.test(o)?s.map((l,f)=>f<3?l<=.04045?l/12.92:((l+.055)/1.055)**2.4:l):s;const r=n.ps[o]?.default??n.vs[o]?.default,i=n.ps[o]?.elements??n.vs[o]?.elements??1;return r?i>1?r.slice(0,i):r[0]:0};return{param:o=>a(o),ext:o=>a(o),feature:o=>Number(e[n.features[o]]??0),textureAverage:o=>{const s=this.inputs.textures[o];return s&&this.averages[s.replace(/^extracted\/game\//,"")]||[.5,.5,.5,1]}}}}const jf=3,to=new Map;function as(t,e){let n=to.get(t);return n||(n=fetch(t+e+"agent_patches.json").then(a=>a.json()).catch(()=>({})),to.set(t,n)),n}class os{constructor(e,n){this.slots=n;const a=e.onBeforeCompile,o=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(s,r)=>{a.call(e,s,r),Object.assign(s.uniforms,this.uniforms),s.fragmentShader=`
        uniform sampler2D uPatch0, uPatch1, uPatch2, uBack0, uBack1, uBack2;
        uniform vec3 uPatchOn, uPatchScale, uPatchRot, uPatchSquash, uPatchBack;
        uniform vec2 uPatchOff[3];
        vec2 patchUv(vec2 p, float scale, float squash, float rot) {
          vec2 q = p * scale;
          q.y *= squash;
          float c = cos(rot), s = sin(rot);
          return vec2(q.x * c - q.y * s, q.x * s + q.y * c) + 0.5;
        }
        bool patchOut(vec2 t) { return t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0; }
        void patchApply(inout vec3 color, sampler2D patchTex, sampler2D backTex, vec2 uv, vec2 off, float scale, float squash, float rot, float backing) {
          vec2 p = uv - 0.5 - off;
          vec2 uvPatch = patchUv(p, scale, squash, rot);
          if (patchOut(uvPatch)) return;
          vec2 uvBack = uvPatch;
          if (backing != 0.0) {
            float b = abs(backing);
            if (b < 1.0) uvBack = patchUv(p, scale / b, squash, rot);
            else uvPatch = patchUv(p, scale * b, squash, rot);
          }
          vec4 t = texture2D(patchTex, uvPatch);
          vec4 cloth = backing != 0.0 ? texture2D(backTex, uvBack) : vec4(0.0);
          vec4 layer = backing != 0.0 ? vec4(mix(cloth.rgb, t.rgb, t.a), max(t.a, cloth.a)) : t;
          color = mix(color, layer.rgb, layer.a);
        }
      `+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        #ifdef USE_MAP
          if (uPatchOn.x > 0.5) patchApply(diffuseColor.rgb, uPatch0, uBack0, vMapUv, uPatchOff[0], uPatchScale.x, uPatchSquash.x, uPatchRot.x, uPatchBack.x);
          if (uPatchOn.y > 0.5) patchApply(diffuseColor.rgb, uPatch1, uBack1, vMapUv, uPatchOff[1], uPatchScale.y, uPatchSquash.y, uPatchRot.y, uPatchBack.y);
          if (uPatchOn.z > 0.5) patchApply(diffuseColor.rgb, uPatch2, uBack2, vMapUv, uPatchOff[2], uPatchScale.z, uPatchSquash.z, uPatchRot.z, uPatchBack.z);
        #endif`)},e.customProgramCacheKey=()=>o()+"-patches",n.forEach((s,r)=>{this.uniforms.uPatchRot.value.setComponent(r,s.rotation),this.uniforms.uPatchSquash.value.setComponent(r,s.squash||1),this.uniforms.uPatchBack.value.setComponent(r,s.backing),this.uniforms.uPatchOff.value[r].set(s.offset[0],s.offset[1])})}slots;uniforms={uPatch0:{value:null},uPatch1:{value:null},uPatch2:{value:null},uBack0:{value:null},uBack1:{value:null},uBack2:{value:null},uPatchOn:{value:new k},uPatchScale:{value:new k(1,1,1)},uPatchRot:{value:new k},uPatchSquash:{value:new k(1,1,1)},uPatchBack:{value:new k},uPatchOff:{value:[new H,new H,new H]}};set(e,n){for(let a=0;a<jf;a++){const o=this.slots[a],s=e[a],r=n[a],i=!!(o&&o.scale>0&&s&&r);this.uniforms.uPatchOn.value.setComponent(a,i?1:0),this.uniforms[`uPatch${a}`].value=i?r.patch:null,this.uniforms[`uBack${a}`].value=i?r.backing:null,this.uniforms.uPatchScale.value.setComponent(a,i?o.scale/(s.scale>0?s.scale:1):1)}}}const Ae=t=>t instanceof ns||t instanceof st;function qn(t,e){t instanceof st?t.rollSeed(e):t.setSeed(at(t.side==="right"?e+1:e))}function ss(t,e,n){t.setSeed(e.rollPlan?Cl(n,e.rollPlan):Ml(n)),t.setSeedNumber(n)}const mt=t=>fetch(t).then(e=>e.json());class Wf{constructor(e,n,a,o,s){this.renderer=e,this.textures=n,this.gltf=a,this.opts=o,this.sink=s}renderer;textures;gltf;opts;sink;get firstPersonBase(){return this.opts.assetBase+V+"firstperson/"}gloveInspectClips(){return Promise.all(["gloves_deploy","gloves_anim"].map(e=>mt(this.firstPersonBase+"inspect/"+e+".json")))}armsSkeleton(e){return this.armsModels??=mt(this.firstPersonBase+"arms_models.json").catch(()=>({})),this.armsShared??=mt(this.firstPersonBase+"arms.json"),this.armsModels.then(n=>{const a=e.model.replace(/\.glb$/,""),o=Object.keys(n).find(s=>a.endsWith(s.replace(/\.vmdl$/,"")));return o?n[o]:this.armsShared})}armsModels;armsShared;async firstPersonArms(e,n,a,o=[]){const[s,r]=await Promise.all([n?this.armsSkeleton(n):null,Nn(this.opts.assetBase)]),i=r.agent.get(e)??r.agent.get(be),l=r.models[i.model];if(!l.glb)throw new Error("No first-person arms for "+i.name);const f=new Q;if(f.add(await this.agentArms(l,a,!n,o)),n){const c=l.drawCalls.firstperson_default_gloves_arms??[],u=c.find(d=>/bare_arm/.test(d.material))??c[0],m=[];f.add(await this.gloves(n,{parts:m,armCall:u,arms:{model:n.model,drawCalls:n.drawCalls??{}}})),a.push({skeleton:{...Zo(s,l.skeleton),twists:l.skeleton.twists},geometries:m})}return f}async agentArms(e,n,a,o){const s=await as(this.opts.assetBase,V),r=[];n.push({skeleton:e.skeleton,geometries:r});const i=(await this.gltf.loadAsync(this.textures.url(j+e.glb))).scene;i.updateMatrixWorld(!0);const l=new Q;for(const[f,c]of Object.entries(e.drawCalls)){if(f!=="firstperson_sleeves"&&!a)continue;const u=[];i.traverse(m=>{m instanceof F&&(m.name.endsWith(f)||m.parent?.name.endsWith(f))&&u.push(m)}),u.forEach((m,d)=>{const h=c[d]??c[0],p=m.geometry.toNonIndexed().applyMatrix4(m.matrixWorld);Wc(p,e.skeleton),r.push(new De(p));const v=h?this.plainMaterial(h):new le,g=h&&s[h.material];g&&o.push(new os(v,g)),l.add(new F(p,v))})}return l}plainMaterial(e){const n=e.shader==="csgo_character.vfx",a=new Ue({roughness:1,metalness:1,name:e.material.split("/").pop()});e.tint&&a.color.setRGB(e.tint[0],e.tint[1],e.tint[2],ue);const o=this.textures,s=(i,l,f)=>{l&&o.load(j+l,f).then(c=>{a[i]=c,i==="roughnessMap"&&(a.metalnessMap=c),a.needsUpdate=!0}).catch(()=>{})},r={value:null};return n&&e.aniso&&(o.load(j+e.aniso,!1).then(i=>{r.value=i}).catch(()=>{}),a.customProgramCacheKey=()=>"character-aniso"),a.onBeforeCompile=i=>{n&&e.aniso&&(i.uniforms.anisoGloss=r,i.fragmentShader=`uniform sampler2D anisoGloss;
`+i.fragmentShader),i.fragmentShader=i.fragmentShader.replace("#include <roughnessmap_fragment>",n&&e.aniso?`#include <roughnessmap_fragment>
          #ifdef USE_NORMALMAP
            roughnessFactor = clamp(texture2D(anisoGloss, vNormalMapUv).r, 0.04, 1.0);
          #endif`:n?`#include <roughnessmap_fragment>
          #ifdef USE_NORMALMAP
            roughnessFactor = clamp(texture2D(normalMap, vNormalMapUv).a, 0.04, 1.0);
          #endif`:`#include <roughnessmap_fragment>
          #ifdef USE_ROUGHNESSMAP
            roughnessFactor = texture2D(roughnessMap, vRoughnessMapUv).r;
          #endif`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          #ifdef USE_METALNESSMAP
            metalnessFactor = texture2D(metalnessMap, vMetalnessMapUv).${n?"r":"g"};
          #endif`)},s("map",e.color,!0),s("normalMap",e.normal,!1),s("roughnessMap",e.rough,!1),s("aoMap",e.ao,!1),this.sink.disposables.push(()=>a.dispose()),a}async weaponFinish(e){const n=this.textures,a="paint"in e?e.paint:void 0,o="masks"in e?e.masks:void 0,s="pos"in e?e.pos:void 0,r="surface"in e?e.surface:void 0,i=e.style==="composite"?Wn.create(this.renderer,this.opts.assetBase,e.composite,(E,L)=>E.endsWith(".exr")?n.exr(E):n.load(E,L)):Promise.resolve(null);i.catch(()=>{});const l=e.style==="composite"?e.composite.materialTextures?.g_tGlitterNormal:void 0,f=l?n.load(l,!1):Promise.resolve(null);f.catch(()=>{});const[c,u,m,d,h,p,v,g,_,x,P]=await Promise.all([a?n.load(a,["custom","gunsmith","patina"].includes(e.style)):n.blank,n.load(e.wearTexture??Ka.wear,!1),n.load(e.grungeTexture??Ka.grunge,!0),n.load(e.base,!0),n.optional(e.normal,!1),n.optional(e.orm,!1),n.optional(e.rough,!1),n.optional(e.ao,!0),o?n.load(o,!1):n.blank,s?n.exr(s):n.blank,r?n.load(r,!1):n.blank]),S=await i,w=await f;return new Lt(e,{paint:c,wear:u,grunge:m,base:d,ao:g,masks:_,pos:x,surface:P,normal:e.normal?h:null,orm:e.orm?p:null,rough:e.rough?v:null},this.opts,w,S)}async rigWeapon(e,n){const a=await mt(this.firstPersonBase+"weapon_skeletons.json").catch(()=>({})),o=(this.opts.modelOverride??e.model).replace(/^.*?game\//,""),s=a[o];if(!s)return;n.updateMatrixWorld(!0);const r=[];n.traverse(i=>{!(i instanceof F)||!i.visible||!i.geometry.getAttribute("skinIndex")||(i.geometry=i.geometry.toNonIndexed().applyMatrix4(i.matrixWorld),i.matrix.identity(),i.matrixAutoUpdate=!1,r.push(new De(i.geometry)))}),n.userData.rig={skeleton:s,geometries:r,model:o}}async weapon(e){const n=this.textures,a=this.gltf.loadAsync(n.url(this.opts.modelOverride??e.model));a.catch(()=>{});const o=await this.weaponFinish(e);this.sink.finishes.push(o);const s={};for(const[l,f]of Object.entries(e.parts??{}))f.style!=="glove"&&(s[l]=await this.weaponFinish(f),this.sink.finishes.push(s[l]));const r=(await a).scene,i=(e.mesh??"body_legacy")==="body_hd"?/body_legacy/:/body_hd/;return e.drawCalls&&Va(r,e.drawCalls),r.traverse(l=>{if(!(l instanceof F))return;if(e.drawCalls){const u=l.userData.drawCall;if(!u||u.mesh!==e.mesh||!u.call||u.call.sticker||zc(e,u.mesh,u.call)){l.visible=!1;return}u.mesh==="body_hd"&&Bc.test(e.id)&&Nc(l.geometry)}else if(i.test(l.name)||i.test(l.parent?.name??"")){l.visible=!1;return}Lt.preparePaintUv(l.geometry,this.opts.paintUv1);const f=l.userData.drawCall?.call,c=e.drawCalls?.[e.mesh??""]?.find(u=>!u.sticker&&!u.missing);f&&c&&f.material!==c.material?l.material=s[f.material]?.material??this.plainMaterial(f):l.material=o.material}),r}async gloves(e,n){const a=new RegExp(n?.group??"viewmodel"),o=this.textures,s=e??n.arms,r=e?typeof e.vmat=="string"?await(await fetch(o.url(e.vmat))).json():e.vmat:null,i=await Promise.all(Object.entries(r?.textures??{}).map(async([h,p])=>[h,await o.load(e.textureRoot+p.replace(/\.vtex$/,".png"),!1)])),l=Object.fromEntries(i);for(const h of!e||e.v2?[]:Bf){const p=ts(this.renderer,[1,2,3,4].map(v=>l[h+v]));l[h]=p.texture,this.sink.disposables.push(p.dispose)}const f=(await this.gltf.loadAsync(o.url(s.model))).scene;s.drawCalls&&Va(f,s.drawCalls),f.updateMatrixWorld(!0);const c=[];if(f.traverse(h=>{if(!(h instanceof F)||!a.test(h.parent?.name??"")&&!a.test(h.name))return;const p=/glove_\w+_(left|right)$/.exec(h.material.name??"");if(n&&/^bare_arm/.test(h.material.name??"")){c.push({material:"arm",geometry:h.geometry.toNonIndexed().applyMatrix4(h.matrixWorld),call:h.userData.drawCall?.call});return}e&&p&&c.push({material:p[1],geometry:h.geometry.toNonIndexed().applyMatrix4(h.matrixWorld)})}),!c.length)throw new Error("No glove meshes in "+s.model);const u={};if(e?.v2)for(const h of["left","right"])u[h]=await st.create(this.renderer,this.opts.assetBase,e.v2,h,(p,v)=>o.load(p,v)),this.sink.finishes.push(u[h]);const m=h=>{if(h==="arm")throw new Error("arms have no glove finish");return u[h]||(u[h]=new ns(e,r,l,h),this.sink.finishes.push(u[h])),u[h]},d=new Q;if(n){const h=new le;for(const p of c)for(const v of[1,-1]){const g=qa(p.geometry,v);if(!g)continue;n.parts.push(new De(g));const _=n.armCall??p.call,x=p.material==="arm"?_?this.plainMaterial(_):h:m(p.material).material;d.add(new F(g,x))}return d}return["left","right"].forEach((h,p)=>{const v=new Q;for(const P of c){const S=qa(P.geometry,h==="left"?1:-1);S&&v.add(new F(S,m(P.material).material))}if(!v.children.length)return;const g=new Be().setFromObject(v),_=g.getCenter(new k);for(const P of v.children)P.geometry.translate(-_.x,-_.y,-_.z);this.sink.hands.push({side:h,mesh:v});const x=new Q;x.add(v),x.position.x=(p-.5)*g.getSize(new k).x*1.35,d.add(x)}),d}}const $f=.0254,no=new Map;function Xf(t,e){let n=no.get(t);return n||(n=fetch(t+e+"agent_eyes.json").then(a=>a.json()).catch(()=>({materials:{},models:{}})),no.set(t,n)),n}function Vf(t,e,n){const a=[e.l,e.r].map(f=>new k(...f.center).applyMatrix4(n)),o=t.getAttribute("position"),s=new Float32Array(o.count*3),r=new Float32Array(o.count),i=new k,l=new k;for(let f=0;f<o.count;f++){i.fromBufferAttribute(o,f);const c=l.subVectors(a[0],i).lengthSq(),m=i.distanceToSquared(a[1])<c?1:0;l.subVectors(a[m],i),s.set([l.x,l.y,l.z],f*3),r[f]=m}return t.setAttribute("eyeOffset",new _n(s,3)),t.setAttribute("eyeSide",new _n(r,1)),{centers:a,scale:n.getMaxScaleOnAxis()}}class qf{uniforms={uEyeMask:{value:null},uEyeAlbedo:{value:null},uEyeParams:{value:new B},uEyeRadius:{value:0},uEyeForward:{value:[new k,new k]},uEyeSide:{value:[new k,new k]},uEyeUp:{value:[new k,new k]}};constructor(e,n,a,o,s){this.uniforms.uEyeParams.value.set(n.iris,n.pupil,n.hue,n.saturation),this.uniforms.uEyeRadius.value=n.radius*$f*s,[a.l,a.r].forEach((l,f)=>{this.uniforms.uEyeForward.value[f].set(...l.forward).transformDirection(o),this.uniforms.uEyeSide.value[f].set(...l.side).transformDirection(o),this.uniforms.uEyeUp.value[f].set(...l.up).transformDirection(o)});const r=e.onBeforeCompile,i=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(l,f)=>{r.call(e,l,f),Object.assign(l.uniforms,this.uniforms),l.vertexShader=`
        attribute vec3 eyeOffset;
        attribute float eyeSide;
        uniform vec3 uEyeForward[2], uEyeSide[2], uEyeUp[2];
        uniform float uEyeRadius;
        varying vec3 vEyeC, vEyeF, vEyeS, vEyeU;
        varying float vEyeR;
      `+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        {
          int e = eyeSide > 0.5 ? 1 : 0;
          mat3 mv = mat3(modelViewMatrix);
          vEyeC = (modelViewMatrix * vec4(position + eyeOffset, 1.0)).xyz;
          vEyeF = mv * uEyeForward[e];
          vEyeS = mv * uEyeSide[e];
          vEyeU = mv * uEyeUp[e];
          vEyeR = uEyeRadius * length(mv[0]);
        }`),l.fragmentShader=`
        uniform sampler2D uEyeMask, uEyeAlbedo;
        uniform vec4 uEyeParams;
        varying vec3 vEyeC, vEyeF, vEyeS, vEyeU;
        varying float vEyeR;
        float eyeK = 0.0;
      `+l.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        #ifdef USE_MAP
        {
          float mask = texture2D(uEyeMask, vMapUv).r;
          if (mask > 0.0) {
            vec3 ray = normalize(-vViewPosition);
            float b = dot(-vEyeC, ray);
            float disc = b * b - (dot(vEyeC, vEyeC) - vEyeR * vEyeR);
            float t = -b - sqrt(max(disc, 0.0));
            if (disc > 0.0 && t > 0.0) {
              vec3 n = normalize(ray * t - vEyeC);
              vec2 l = vec2(dot(n, normalize(vEyeS)), dot(n, -normalize(vEyeU)));
              float len = length(l);
              vec2 uv = mix(l * (2.0 - uEyeParams.x), l, len);
              vec4 tex = texture2D(uEyeAlbedo, uv * 0.5 + 0.5);
              float c = cos(uEyeParams.z), s = sin(uEyeParams.z);
              vec3 k = vec3(0.57735);
              vec3 rotated = tex.rgb * c + cross(k, tex.rgb) * s + k * dot(k, tex.rgb) * (1.0 - c);
              vec3 hue = mix(tex.rgb, rotated, tex.a);
              vec3 sat = mix(vec3(dot(hue, vec3(0.2125, 0.7154, 0.0721))), hue, uEyeParams.w);
              vec3 iris = mix(hue, sat, tex.a) * smoothstep(uEyeParams.y, uEyeParams.y + 0.03, len);
              float facing = clamp(dot(normalize(vEyeF), n), 0.0, 1.0);
              eyeK = mask * smoothstep(0.1, 0.3, facing);
              diffuseColor.rgb = mix(diffuseColor.rgb, iris * facing, eyeK);
            }
          }
        }
        #endif`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, eyeK);`)},e.customProgramCacheKey=()=>i()+"-eyes"}set(e,n){this.uniforms.uEyeMask.value=e,this.uniforms.uEyeAlbedo.value=n}}const dt=t=>fetch(t).then(e=>e.json());async function rs(t,e,n,a,o,s){const r=await Nn(e),i=r.agent.get(n);if(!i)throw new Error("No agent "+n);const l=r.models[i.model],f=e+V,c=o?.id.split("|")[0]??"weapon_ak47",u=/(^|_)ctm_/.test(n)?"ct":"t",[m,d,h,p,v,g,_]=await Promise.all([t.gltf.loadAsync(t.textures.url(j+l.body)),dt(f+"agentposes/index.json").then(D=>D[u]?.[c]?dt(f+"agentposes/"+D[u][c]):null).catch(()=>null),dt(f+"firstperson/weapon_binds.json").catch(()=>({})),a?t.armsSkeleton(a).catch(()=>null):Promise.resolve(null),dt(f+"agentposes/idle_layer.json").catch(()=>null),as(e,V),Xf(e,V)]);if(s())return null;const x=m.scene,P=new Q;x.updateMatrixWorld(!0);const S=[],w=[],E=!!(a&&d&&p);for(const[D,C]of Object.entries(l.drawCalls)){if(!D.startsWith("thirdperson_")||E&&D==="thirdperson_default_gloves")continue;const A=[];x.traverse(I=>{I instanceof F&&(I.name.endsWith(D)||I.parent?.name.endsWith(D))&&A.push(I)}),A.forEach((I,M)=>{const R=C[M]??C[0],z=I.geometry.clone().applyMatrix4(I.matrixWorld),X=R&&_.materials[R.material],U=_.models[i.model],te=X&&U?Vf(z,U,I.matrixWorld):null;d&&z.getAttribute("skinIndex")&&S.push(new De(z));const ne=R?t.plainMaterial(R):new le,me=R&&g[R.material];if(me&&w.push(new os(ne,me)),te&&X&&U){const ae=new qf(ne,X,U,I.matrixWorld,te.scale);Promise.all([t.textures.load(j+X.mask,!1),t.textures.load(j+X.albedo,!0)]).then(([xe,Pe])=>{Pe.wrapS=Pe.wrapT=Oe,ae.set(xe,Pe),ne.needsUpdate=!0}).catch(()=>{})}P.add(new F(z,ne))})}let L=null;if(d&&o){if(L=await t.weapon(o),await t.rigWeapon(o,L),s())return null;L.matrixAutoUpdate=!1,P.add(L)}const T=[{skeleton:l.skeleton,geometries:S}];if(E){const D=[];if(P.add(await t.gloves(a,{parts:D,arms:{model:a.model,drawCalls:a.drawCalls??{}},group:"worldmodel"})),s())return null;T.push({skeleton:{...Zo(p,l.skeleton),twists:l.skeleton.twists},geometries:D})}return{root:P,rig:d?{clip:d,layer:v,parts:T,weapon:L,bind:h[c],start:performance.now()}:null,weapon:L?o:null,glove:E?a:null,patches:w}}function is(t,e){const n=ke(t.clip,e%t.clip.duration);t.layer&&(n.viewmodel=Vc(n.viewmodel,ke(t.layer,e%t.layer.duration).viewmodel)),Se(t.parts,n,t.weapon,t.bind)}function ls(t,e,n){const a=n.gloveSeed??e.seed;for(const o of t)Ae(o)&&(qn(o,a),o.setFloat(n.gloveFloat))}function Hf(t,e,n,a){for(const o of t)Ae(o)||(ss(o,e,n),o.setFloat(a))}const fn=new Map;function ao(t){let e=fn.get(t);return e||(e=fetch(t+V+"stattrak.json").then(n=>{if(!n.ok)throw new Error("stattrak.json: HTTP "+n.status);return n.json()}),e.catch(()=>fn.delete(t)),fn.set(t,e)),e}const mn=new N().set(0,.0254,0,0,0,0,.0254,0,.0254,0,0,0,0,0,0,1);function oo(t,e,n){const a=Math.max(0,Math.min(999999,Math.floor(n)));for(let o=0;o<t.count;o++){const s=e[o*2];if(e[o*2+1]>=0)continue;const i=Math.max(0,Math.min(5,Math.floor(s)-1)),l=Math.floor(a/10**(5-i)),f=(l!==0||i===5?1:0)+l%10;t.setX(o,s+(f-i)*.0625)}t.needsUpdate=!0}class Kf{constructor(e,n,a){this.loader=e,this.assetBase=n,this.target=a}loader;assetBase;target;value=null;current=null;token=0;async available(){const{item:e}=this.target();return e?.drawCalls?!!(await ao(this.assetBase).catch(()=>null))?.items[e.id.split("|")[0]]:!1}async set(e){const n=this.value;if(this.value=e,e!==null&&n!==null&&this.current){for(const a of this.current.displays)oo(a.uv,a.original,e);return}await this.apply()}reset(){this.current=null,this.token++}async apply(){const e=++this.token;this.current&&(this.current.holder.removeFromParent(),this.current.dispose(),this.current=null);const{item:n,weaponRoot:a}=this.target(),o=this.value;if(o===null||!a||!n?.drawCalls)return;const s=await ao(this.assetBase).catch(()=>null),r=s?.items[n.id.split("|")[0]];if(!s||!r||e!==this.token)return;const i=s.modules[r.module],l=(await this.loader.gltf.loadAsync(this.loader.textures.url(j+i.glb))).scene;if(e!==this.token)return;const f=[],c=[],u=[],m=[];l.traverse(w=>{w instanceof F&&m.push(w)}),m.forEach((w,E)=>{const L=i.drawCalls[E];if(!L)return;const T=this.loader.plainMaterial(L);if(L.stattrak){const D=w.geometry.clone();w.geometry=D,c.push(D);const C=D.getAttribute("uv"),A={uv:C,original:Float32Array.from(C.array)};oo(C,A.original,o),u.push(A),L.selfIllum&&(T.emissive.set(16777215),T.emissiveIntensity=L.selfIllum,this.loader.textures.load(j+L.color,!0).then(I=>{T.emissiveMap=I,T.needsUpdate=!0})),L.alphaTest&&(T.alphaTest=L.alphaTest,T.polygonOffset=!0,T.polygonOffsetFactor=-1,T.polygonOffsetUnits=-4)}w.material=T,f.push(T)});let d=null;if(a.traverse(w=>{!d&&w instanceof F&&w.visible&&(d=w)}),!d)return;const h=d,p="mesh"in n&&n.mesh==="body_legacy"&&r.legacy?r.legacy:r.hd,v=new N().compose(new k(...p.offset),new O(...p.rotation),new k(1,1,1)),g=mn.clone().multiply(v).multiply(mn.clone().invert()),_=new Q;_.matrixAutoUpdate=!1,_.add(l);const x=a.userData.rig?.geometries.find(w=>w.geometry===h.geometry),P=new k(...p.offset).applyMatrix4(mn),S=()=>{_.matrix.copy(x?x.fitAround(P):new N).multiply(g),_.matrixWorldNeedsUpdate=!0};S(),x&&(a.userData.posedHooks??=new Map).set("stattrak",S),h.add(_),this.current={holder:_,displays:u,dispose:()=>{for(const w of f)w.dispose();for(const w of c)w.dispose();a.userData.posedHooks?.delete("stattrak")}}}}const Yf=360*.0254,Ee=.0254,Qf=.992,Zf=.8,Jf=1.2,em=1/90,tm=t=>new k(t.y*Ee,t.z*Ee,t.x*Ee),dn=t=>new k(t.z/Ee,t.x/Ee,t.y/Ee),nm=t=>t.bones.length>=2&&t.parents.every((e,n)=>e===n-1);class am{constructor(e,n,a){this.skeleton=e,this.geometries=n,this.model=a;const o=[];e.bones.forEach((i,l)=>{const f=new N().compose(new k(...e.pos[l]),new O(...e.rot[l]),new k(1,1,1));o.push(l===0?f:o[l-1].clone().multiply(f))});for(const i of o){const l=new k,f=new O;i.decompose(l,f,new k),this.bindPos.push(tm(l)),this.bindRot.push(f)}const s=this.bindPos.length,r=this.bindPos[s-1].clone().sub(this.bindPos[s-2]).normalize();this.bindPos.push(this.bindPos[s-1].clone().addScaledVector(r,this.bodyReach(s-1,r)));for(let i=1;i<=s;i++)this.length.push(this.bindPos[i].distanceTo(this.bindPos[i-1])),this.bindDir.push(this.bindPos[i].clone().sub(this.bindPos[i-1]).normalize())}skeleton;geometries;model;bindPos=[];bindRot=[];bindDir=[];length=[];q=[];prev=[];ready=!1;bodyReach(e,n){let a=0,o=0;const s=new k;for(const{geometry:r}of this.geometries){const i=r.getAttribute("position"),l=r.getAttribute("skinIndex"),f=r.getAttribute("skinWeight");if(!(!l||!f))for(let c=0;c<i.count;c++){let u=0;for(let m=1;m<4;m++)f.getComponent(c,m)>f.getComponent(c,u)&&(u=m);l.getComponent(c,u)!==e||f.getComponent(c,u)<.5||(a+=s.fromBufferAttribute(i,c).sub(this.bindPos[e]).dot(n),o++)}}return Math.max(.004,o?a/o:0)}reset(){this.ready=!1}step(e){this.model.updateWorldMatrix(!0,!1);const n=this.model.matrixWorld,a=new k().setFromMatrixScale(n).x;if(!(a>0)||!Number.isFinite(n.elements[12]))return;const o=this.bindPos.length;if(!this.ready){this.q.length=this.prev.length=0;for(const c of this.bindPos)this.q.push(c.clone().applyMatrix4(n)),this.prev.push(c.clone().applyMatrix4(n));this.ready=!0}const s=Math.min(4,Math.max(1,Math.round(Math.min(e,1/20)/em))),r=Math.min(e,1/20)/s,i=new O().setFromRotationMatrix(new N().extractRotation(n)),l=this.bindPos[0].clone().applyMatrix4(n),f=Yf*a*r*r;for(let c=0;c<s;c++){this.q[0].copy(l),this.prev[0].copy(l);for(let u=1;u<o;u++){const m=this.q[u].clone();this.q[u].add(m.clone().sub(this.prev[u]).multiplyScalar(Qf)),this.q[u].y-=f,this.prev[u].copy(m)}for(let u=0;u<8;u++)this.constrain(a,i)}this.pose(n)}constrain(e,n){const a=this.bindPos.length;let o=n.clone();for(let s=1;s<a;s++){const r=this.q[s-1],i=this.q[s],l=i.clone().sub(r),f=l.length()||1e-9;l.divideScalar(f);const c=this.bindDir[s-1].clone().applyQuaternion(o),u=s===1?Zf:Jf;if(c.angleTo(l)>u){const d=new k().crossVectors(c,l);d.lengthSq()>1e-12&&l.copy(c).applyAxisAngle(d.normalize(),u)}i.copy(r).addScaledVector(l,this.length[s-1]*e),o=new O().setFromUnitVectors(this.bindDir[s-1].clone().applyQuaternion(n),l).multiply(n)}}pose(e){const n=e.clone().invert(),a=this.skeleton.bones.length,o=[],s=[];for(let i=0;i<a;i++){o.push(dn(this.q[i].clone().applyMatrix4(n)));const l=dn(this.bindPos[i+1].clone().sub(this.bindPos[i])).normalize(),f=dn(this.q[i+1].clone().applyMatrix4(n).sub(this.q[i].clone().applyMatrix4(n))).normalize();s.push(i===0?this.bindRot[0].clone():new O().setFromUnitVectors(l,f).multiply(this.bindRot[i]))}const r=this.skeleton.bones.map((i,l)=>{if(l===0)return[o[0].toArray(),s[0].toArray(),1];const f=s[l-1].clone().invert();return[o[l].clone().sub(o[l-1]).applyQuaternion(f).toArray(),f.multiply(s[l]).toArray(),1]});Se([{skeleton:this.skeleton,geometries:this.geometries}],{clip:"charm",viewmodel:{bones:this.skeleton.bones,parents:this.skeleton.parents,pose:r}})}}const so=new Map;function om(t){let e=so.get(t);return e||(e=fetch(t+"charm_physics.json").then(n=>n.ok?n.json():{},()=>({})),so.set(t,e)),e}function sm(t,e){if(!t||!nm(t))return null;const n=[];return e.traverse(a=>{a instanceof F&&a.geometry.getAttribute("skinIndex")&&n.push(new De(a.geometry))}),n.length?new am(t,n,e):null}class rm{constructor(e,n,a,o,s){this.renderer=e,this.loader=n,this.assetBase=a,this.sink=o,this.target=s}renderer;loader;assetBase;sink;target;stickers=[];charmOpts=null;stickerToken=0;stickerLooks=new Map;stickerSet=null;charm=null;texCache=new Map;attachToken=0;step(e){this.charm?.swing?.step(e)}async setStickers(e){this.stickers=e,await this.applyStickers()}async setCharm(e){const n=this.charmOpts;if(this.charmOpts=e,e&&n&&this.charm&&this.charm.id===e.id){for(const o of this.charm.parts)o.setSeed(e.seed);(e.offset[0]!==n.offset[0]||e.offset[1]!==n.offset[1]||(e.position??[]).join()!==(n.position??[]).join())&&this.charm.place(e.offset,e.position),(e.sticker??null)!==(n.sticker??null)&&await this.charmSticker(this.charm.parts,e.sticker);return}await this.applyCharm()}apply(){return Promise.all([this.applyStickers(),this.applyCharm()])}reset(){this.charm=null,this.attachToken++}dispose(){this.stickerSet?.textures.dispose()}stickerMaterials(){return new Set(this.sink.finishes.filter(e=>e instanceof Lt).map(e=>e.material))}stickerFrames(){const e=this.markup()?.stickerSlots??[];return e.length?this.stickers.map(n=>{const a=e[Math.max(0,Math.min(n.slot,e.length-1))];return{center:new H(.5+a.offset[0]+n.offset[0],.5+a.offset[1]+n.offset[1]),scale:a.scale/Math.max(.05,n.scale??1),angle:(a.rotation+n.rotation/360)*Math.PI*2,slotOffset:a.offset}}):[]}stickerAt(e){const n=this.stickerFrames();for(let a=n.length-1;a>=0;a--){const{center:o,scale:s,angle:r}=n[a],i=(e.x-o.x)*s,l=(e.y-o.y)*s,f=Math.cos(r),c=Math.sin(r),u=i*f-l*c+.5,m=i*c+l*f+.5;if(u>=0&&u<=1&&m>=0&&m<=1)return a}return-1}stickerCenter(e){return this.stickerFrames()[e]?.center??null}moveSticker(e,n){const a=this.stickerFrames()[e];if(!a)return null;const o=(r,i)=>+Math.max(-i,Math.min(i,r)).toFixed(4),s=[o(n.x-.5-a.slotOffset[0],Qn[0]),o(n.y-.5-a.slotOffset[1],Qn[1])];return this.stickers=this.stickers.map((r,i)=>i===e?{...r,offset:s}:r),this.applyStickers(),s}charmObject(){return this.charm?.holder??null}moveCharm(e){const n=this.charm;if(!n)return null;const a=n.body.worldToLocal(e.clone());n.modelToMesh&&a.applyMatrix4(n.modelToMesh.clone().invert());const o=(r,i)=>+Math.max(-i,Math.min(i,r)).toFixed(2),s=[o(a.x-n.home.x,Zn[0]),o(a.z-n.home.z,Zn[1])];return n.place(s,null),this.charmOpts&&(this.charmOpts={...this.charmOpts,offset:s,position:null}),s}stickerSlots(){return this.markup()?.stickerSlots.length??0}markup(){const e=this.target().item;if(!e||e.style==="glove")return;if(!e.drawCalls)return Yr[e.id];if(!e.stickerMask&&!e.keychainAnchors?.length)return;const n=e.keychainAnchors??[];return{stickerMask:e.stickerMask??"",stickerSlots:e.stickerMask?e.stickerSlots??[]:[],keychain:[0,0,0],keychainAnchors:n.map(a=>a.corners),keychainDefault:Math.max(0,n.findIndex(a=>a.default))}}texture(e,n){const a=e+(n?"#srgb":"");let o=this.texCache.get(a);return o||(o=this.loader.textures.load(e,n),this.texCache.set(a,o)),o}async applyStickers(){const e=this.markup(),n=this.stickers,a=()=>this.sink.finishes.filter(f=>f instanceof Lt).slice(0,1);if(!e||!n.length||!e.stickerSlots.length){for(const f of a())f.setStickers(null);return}const o=++this.stickerToken,[s,r]=await Promise.all([Promise.all(n.map(f=>this.stickerLook(f.id))),this.texture(e.stickerMask,!1)]);if(o!==this.stickerToken)return;const i=n.map(f=>f.id).join("|");if(this.stickerSet?.key!==i){const f=this.stickerSet;this.stickerSet={key:i,textures:wn(this.renderer,s.map(c=>c.sources))},f&&queueMicrotask(()=>f.textures.dispose())}const l=this.stickerSet.textures;for(const f of a())f.setStickers({textures:l,mask:r,list:n.map((c,u)=>{const m=e.stickerSlots[Math.max(0,Math.min(c.slot,e.stickerSlots.length-1))];return{def:s[u].def,wear:c.wear,scale:m.scale/Math.max(.05,c.scale??1),offset:[m.offset[0]+c.offset[0],m.offset[1]+c.offset[1]],rotation:m.rotation+c.rotation/360}})})}async buildCharm(e){const n=Object.keys(e.materials),[a,...o]=await Promise.all([this.loader.gltf.loadAsync(this.loader.textures.url(e.model)),...n.map(c=>Pi(e.materials[c],this.loader.textures,e.liquidSurface))]),s=Object.fromEntries(n.map((c,u)=>[c,o[u]])),r=[...new Set(n.map(c=>c.slice(0,c.lastIndexOf("#"))))],i=c=>r.find(u=>c.endsWith(u)),l=a.scene;let f=null;return l.traverse(c=>{if(!(c instanceof F))return;const u=i(c.name),m=u?null:c.parent,d=u??(m?i(m.name):void 0);if(!d)return;const h=m?m.children.filter(v=>v instanceof F).indexOf(c):0,p=`${d}#${h}`;s[p]&&(c.material=s[p].material,s[p].attach?.(c)),/chain/i.test(e.materials[p]?.vmat??"")&&(f=c)}),{model:l,parts:o,chain:f}}stickerLook(e){let n=this.stickerLooks.get(e);return n||(n=(async()=>{const[a,o]=await Promise.all([Ze(this.assetBase),Qr(this.assetBase,e)]),s=await pi(o,a.scratches,(r,i)=>this.loader.textures.load(r,i));return{def:o,sources:s}})(),n.catch(()=>this.stickerLooks.delete(e)),this.stickerLooks.set(e,n)),n}async charmSticker(e,n){const a=e.filter(l=>l.setSticker);if(!a.length)return;if(!n){for(const l of a)l.setSticker(null),l.setLabel?.(null);return}const o=(await Ze(this.assetBase)).sticker.get(n);await Promise.all(a.map(l=>l.setLabel?.({name:o?.name??"",itemId:o?String(o.index):""})));const{def:s,sources:r}=await this.stickerLook(n),i=wn(this.renderer,[r]);this.sink.disposables.push(()=>i.dispose());for(const l of a)l.setSticker({def:s,textures:i})}async applyCharm(){const e=++this.attachToken;if(this.charm){this.charm.holder.removeFromParent(),this.charm.holder.traverse(R=>{R instanceof F&&R.geometry.dispose()});for(const R of this.charm.parts)R.material.dispose();this.charm=null}const{item:n,weaponRoot:a}=this.target(),o=this.markup(),s=this.charmOpts,r=s?(await Ze(this.assetBase)).charm.get(s.id):void 0;if(!a||!o||!r||!s)return;const[{model:i,parts:l,chain:f},c]=await Promise.all([this.buildCharm(r),om(this.assetBase+V)]);if(e!==this.attachToken)return;const u=sm(c[s.id],i);for(const R of l)R.setSeed(s.seed);if(await this.charmSticker(l,s.sticker),e!==this.attachToken)return;const m=new N().set(1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1).premultiply(new N().makeScale(1/.0254,1/.0254,1/.0254)).premultiply(new N().makeRotationZ(Math.PI/2)),d=new Q;d.add(i),i.matrixAutoUpdate=!1,i.matrix.copy(m),d.updateMatrixWorld(!0);const h=new Be().setFromObject(f??i),p=new k((h.min.x+h.max.x)/2,(h.min.y+h.max.y)/2,h.max.z);d.remove(i);let v=null;if(a.traverse(R=>{!v&&R instanceof F&&R.visible&&(v=R)}),!v)return;const g=v,_=new Q;_.matrixAutoUpdate=!1,_.add(i),i.matrix.identity(),g.geometry.computeBoundingBox();const x=n?.drawCalls?new N().set(0,.0254,0,0,0,0,.0254,0,.0254,0,0,0,0,0,0,1):null,P=g.geometry.boundingBox.getCenter(new k);x&&P.applyMatrix4(x.clone().invert());const S=o.keychainAnchors.map(R=>R.map(z=>new k(...z))),w=S[o.keychainDefault].reduce((R,z)=>R.add(z),new k).multiplyScalar(.25),E=(h.max.y-h.min.y)/2,L=a.userData.rig?.geometries.find(R=>R.geometry===g.geometry),T=new N,D=new N,C=new k,A=()=>{L&&T.copy(L.fitAround(C)),_.matrix.copy(T).multiply(D),_.matrixWorldNeedsUpdate=!0},I=(R,z)=>{const U=(z?new k(...z):w).clone().add(new k(R[0],0,R[1])),te=Uc(S,U,P),ne=a.userData.charmTurn,me=!ne&&te.normal.y<0,ae=te.point.clone().addScaledVector(te.normal,E),xe=x??(g instanceof rr?Oc(g,ae):new N);C.copy(ae).applyMatrix4(x??new N),D.copy(ne?new N().makeTranslation(C).multiply(new N().makeRotationFromQuaternion(ne)).multiply(new N().makeTranslation(C.clone().negate())):new N).multiply(xe).multiply(new N().makeTranslation(ae)).multiply(new N().makeRotationZ(me?Math.PI:0)).multiply(new N().makeTranslation(p.clone().negate())).multiply(m),A()},M=(R,z)=>{I(R,z),u?.reset()};I(s.offset,s.position),L&&(a.userData.posedHooks??=new Map).set("charm",A),g.add(_),this.charm={id:s.id,holder:_,parts:l,place:M,body:g,modelToMesh:x,home:w,swing:u}}}class im{constructor(e){this.host=e,e.container.addEventListener("pointerdown",this.down,{capture:!0}),e.container.addEventListener("wheel",this.wheel,{capture:!0,passive:!1}),e.container.addEventListener("pointermove",this.move),e.container.addEventListener("pointerup",this.up),e.container.addEventListener("pointercancel",this.up)}host;events=null;drag=null;orbitWas=!0;raycaster=new ir;ndc=new H;setEnabled(e){this.events=e,e||this.end(),this.host.canvas.style.cursor=""}dispose(){const e=this.host.container;e.removeEventListener("pointerdown",this.down,{capture:!0}),e.removeEventListener("wheel",this.wheel,{capture:!0}),e.removeEventListener("pointermove",this.move),e.removeEventListener("pointerup",this.up),e.removeEventListener("pointercancel",this.up)}get active(){return!!this.events&&this.host.allowed()&&!!this.host.weaponRoot()}hits(e){const n=this.host.weaponRoot();if(!n)return[];const a=this.host.canvas.getBoundingClientRect();return this.ndc.set((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height)*2+1),this.raycaster.setFromCamera(this.ndc,this.host.camera),this.raycaster.intersectObject(n,!0).filter(o=>o.object.visible!==!1)}inCharm(e){const n=this.host.attachments.charmObject();for(let a=e;a;a=a.parent)if(a===n)return!0;return!1}stickerHit(e){const n=this.host.attachments.stickerMaterials();for(const a of e){if(this.inCharm(a.object))continue;const o=a.object,s=Array.isArray(o.material)?o.material[a.face?.materialIndex??0]:o.material;if(!n.has(s))return null;const r=a.uv1??a.uv;return r?r.clone():null}return null}pick(e){const n=this.hits(e);if(!n.length)return null;if(this.inCharm(n[0].object))return{kind:"charm"};const a=this.stickerHit(n);if(!a)return null;const o=this.host.attachments.stickerAt(a),s=o>=0?this.host.attachments.stickerCenter(o):null;return s?{kind:"sticker",index:o,grab:s.sub(a)}:null}down=e=>{if(e.button!==0||!this.active||e.target!==this.host.canvas)return;const n=this.pick(e);e.stopPropagation(),e.preventDefault(),n&&(this.drag=n,this.orbitWas=this.host.controls.enabled,this.host.controls.enabled=!1,this.host.canvas.setPointerCapture(e.pointerId),this.host.canvas.style.cursor="grabbing",n.kind==="sticker"&&this.events.onStickerPick(n.index))};wheel=e=>{!this.active||e.target!==this.host.canvas||(e.stopPropagation(),e.preventDefault())};move=e=>{if(!this.active)return;const n=this.drag;if(!n){this.host.canvas.style.cursor=e.buttons===0&&this.pick(e)?"grab":"";return}const a=this.hits(e);if(n.kind==="sticker"){const o=this.stickerHit(a);if(!o)return;const s=this.host.attachments.moveSticker(n.index,o.add(n.grab));s&&this.events.onStickerMove(n.index,s)}else{const o=a.find(r=>!this.inCharm(r.object));if(!o)return;const s=this.host.attachments.moveCharm(o.point);s&&this.events.onCharmMove(s)}};up=e=>{this.drag&&(this.host.canvas.hasPointerCapture(e.pointerId)&&this.host.canvas.releasePointerCapture(e.pointerId),this.end(),this.host.canvas.style.cursor="grab")};end(){this.drag&&(this.drag=null,this.host.controls.enabled=this.orbitWas)}}const lm=0,ro=t=>({turn:lm,room:/egg/.test(t)?1.6:1});async function cm(t,e,n=0,a=null,o=be,s=null){t.clear();const r=t.loadToken,i=await Lo(t.opts.assetBase),l=i.pet.get(e),f=l&&i.models[l.model];if(!l||!f)throw new Error("No pet "+e);const c=Io(i,l),u=c.find(S=>S.name===a)??Fo(c),m=u?.group==="snapshot"?i.clips.find(S=>S.name===u.name.replace("snapshots_","snapshots_char")):void 0,[d,h,p,v]=await Promise.all([t.loader.gltf.loadAsync(t.loader.textures.url(j+f.glb)),u?yn(t.opts.assetBase,i,u).catch(()=>null):null,m?rs(t.loader,t.opts.assetBase,o,null,null,()=>r!==t.loadToken).catch(()=>null):null,m?yn(t.opts.assetBase,i,m).catch(()=>null):null]);if(r!==t.loadToken)return;const g=new Q;p?.rig&&v&&(Se(p.rig.parts,ke(v,0)),p.root.traverse(S=>{S instanceof F&&S.geometry.computeBoundingBox()}),g.add(p.root)),d.scene.updateMatrixWorld(!0);const _=[],x=[];d.scene.traverse(S=>{if(!(S instanceof F))return;const w=S.geometry.clone().applyMatrix4(S.matrixWorld);w.getAttribute("skinIndex")&&x.push(new De(w));const E=new F(w,new le);_.push(E),g.add(E)});const P=!/egg/.test(f.glb);t.framedShown=!0,t.petRig={id:e,variant:n,agent:o,hatName:s,hat:null,root:g,pose:!!(p?.rig&&v),index:i,model:f,meshes:_,parts:[{skeleton:f.skeleton,geometries:x}],clip:h,start:performance.now()},t.setPetVariant(n),t.stepPet(performance.now()),t.setPetHat(s);for(const S of _)S.geometry.computeBoundingBox();t.frame(g,!1,P&&!t.petRig.pose?!1:void 0)}function um(t,e){const n=t.petRig;if(!n)return;n.variant=e;const a=n.model.variants[Math.min(Math.max(0,e),n.model.variants.length-1)]?.drawCalls??[];n.meshes.forEach((o,s)=>{const r=a[s]??a[0],i=o.material,l=r?t.loader.plainMaterial(r):new le;r&&!r.rough&&l instanceof le&&(l.metalness=0,l.roughness=.7),o.material=l,i.dispose()})}async function fm(t,e){const n=t.petRig;if(!n)return;const a=t.loadToken,o=[...n.index.pet.values()].find(l=>n.index.models[l.model]===n.model),s=o?Io(n.index,o):[],r=s.find(l=>l.name===e)??Fo(s);if(!r)return;if(n.pose||r.group==="snapshot")return t.showPet(n.id,n.variant,r.name,n.agent,n.hatName);const i=await yn(t.opts.assetBase,n.index,r).catch(()=>null);!i||a!==t.loadToken||t.petRig!==n||(n.clip=i,n.start=performance.now())}function mm(t,e){const n=t.petRig;if(!n?.clip)return;const a=(e-n.start)/1e3%n.clip.duration,o=ke(n.clip,a);for(const s of n.parts){const r=Cn(s.skeleton,o);for(const i of s.geometries)i.pose(r);n.hat&&n.hat.object.matrix.copy(r[n.hat.head]).multiply(n.hat.attach)}}async function dm(t,e){const n=t.petRig;if(!n)return;n.hatName=e,n.hat&&(n.hat.object.removeFromParent(),n.hat.object.traverse(d=>{d instanceof F&&(d.geometry.dispose(),d.material.dispose())}),n.hat=null);const a=n.index.pet.get(n.id);if(!e||!a)return;const o=await Mi(t.opts.assetBase),s=o.hats.find(d=>d.name===e),r=s&&o.attach[a.model]?.[s.attach],i=s&&r?jc(n.model.skeleton,r.bone,r.rot,r.pos):null,l=r?n.model.skeleton.bones.indexOf(r.bone):-1;if(!s||!i||l<0)return;const f=await t.loader.gltf.loadAsync(t.loader.textures.url(j+s.glb));if(t.petRig!==n||n.hatName!==e)return;f.scene.updateMatrixWorld(!0);const c=new Q;c.matrixAutoUpdate=!1;let u=0;f.scene.traverse(d=>{if(!(d instanceof F))return;const h=s.drawCalls[u++]??s.drawCalls[0];c.add(new F(d.geometry.clone().applyMatrix4(d.matrixWorld),h?t.loader.plainMaterial(h):new le))});const m=/chick\.vmdl$/.test(a.model)?o.scale.chick:o.scale.hen;n.hat={object:c,head:l,attach:i.multiply(new N().makeScale(m,m,m))},n.root.add(c),t.stepPet(performance.now())}const hm="materials/default/stickers/sticker_default_backing_psd_a8e114d8.png",hn=1.02,io={turn:-90,room:1};async function pm(t,e,n){t.clear();const a=t.loadToken,{def:o,sources:s}=await t.attachments.stickerLook(e);if(a!==t.loadToken)return;const r=wn(t.renderer,[s]),i=gi(o,r);i.setWear(n),t.loaded.disposables.push(()=>{i.mesh.material.dispose(),r.dispose()});const l=new Q;l.add(i.mesh);const f=new F(new _e(hn,hn),new le({roughness:.47,metalness:0,alphaTest:.5,side:zt})),c=f.geometry.getAttribute("uv");for(let m=0;m<c.count;m++)c.setY(m,1-c.getY(m));f.position.z=-.004,f.visible=!1,l.add(f),t.loader.textures.load(j+hm,!0).then(m=>{if(a!==t.loadToken)return;const d=f.material;d.map=m,d.needsUpdate=!0}).catch(()=>{}),t.loaded.disposables.push(()=>{f.geometry.dispose(),f.material.dispose()});const u=m=>{f.visible=m,l.scale.setScalar(m?1/hn:1)};t.standalone={setWear:i.setWear,setCard:u},t.frame(l,!1)}async function gm(t,e){t.clear();const n=t.loadToken,a=await zo(t.opts.assetBase),o=a.pin.get(e),s=o&&a.models[o.model];if(!s)throw new Error("No pin "+e);const r=await t.loader.gltf.loadAsync(t.loader.textures.url(j+s.glb));if(n!==t.loadToken)return;const i=new Q;r.scene.updateMatrixWorld(!0),t.framedShown=!0;let l=0;r.scene.traverse(f=>{if(!(f instanceof F))return;const c=s.drawCalls[l++]??s.drawCalls[0],u=f.geometry.clone().applyMatrix4(f.matrixWorld),m=t.loader.plainMaterial(c),d=m.onBeforeCompile;m.onBeforeCompile=(h,p)=>{d.call(m,h,p),h.fragmentShader=h.fragmentShader.replace("roughnessFactor = texture2D(roughnessMap, vRoughnessMapUv).r;","roughnessFactor = mix(0.5, 0.3, texture2D(roughnessMap, vRoughnessMapUv).g);")},m.customProgramCacheKey=()=>"pin",c.color?.includes("glitter")&&(m.transparent=!0,m.blending=Mo,m.depthWrite=!1),i.add(new F(u,m))}),t.frame(i,!1)}async function vm(t,e){t.clear();const n=t.loadToken,a=await On(t.opts.assetBase),o=a.patch.get(e);if(!o)throw new Error("No patch "+e);const s=t.loader.textures,[r,i,l]=await Promise.all([s.load(j+a.card.color,!0),s.load(j+a.card.normal,!1),s.load(j+o.texture,!0)]);if(n!==t.loadToken)return;const f=1024,c=document.createElement("canvas");c.width=c.height=f;const u=c.getContext("2d");u.drawImage(r.image,0,0,f,f);const m=f*.5*o.scale;u.translate(f/2+o.offset[0]*f,f/2-o.offset[1]*f),u.rotate(G.degToRad(o.rotation)),u.scale(1,o.squash),u.drawImage(l.image,-m/2,-m/2,m,m);const d=new ko(c);d.flipY=!1,d.colorSpace=ue,d.anisotropy=r.anisotropy;const h=new _e(1,1),p=h.getAttribute("uv");for(let _=0;_<p.count;_++)p.setY(_,1-p.getY(_));const v=new le({map:d,normalMap:i,roughness:.8,metalness:0,side:zt,transparent:!0});t.loaded.disposables.push(()=>{v.dispose(),d.dispose()});const g=new F(h,v);t.standalone={},t.frame(g,!1)}async function _m(t,e,n,a){t.clear();const o=t.loadToken,s=(await Ze(t.opts.assetBase)).charm.get(e);if(!s)throw new Error("No charm "+e);const r=await t.attachments.buildCharm(s);if(o===t.loadToken){for(const i of r.parts)i.setSeed(n);await t.attachments.charmSticker(r.parts,a),t.loaded.disposables.push(()=>{for(const i of r.parts)i.material.dispose()}),t.standalone={parts:r.parts},t.frame(r.model,!1)}}const pn=.0254,xm=.045,ym=.03,lo=.08,he=t=>fetch(t).then(e=>e.json());async function wm(t,e,n,a=be){if(e.style==="glove")return t.load(e);t.clear();const o=t.loadToken;t.item=e;const s=t.loader.firstPersonBase,r=e.id.split("|")[0],l=(await he(s+"index.json"))[r];if(!l)throw new Error("No first-person pose for "+r);const[f,c,u,m,d,h]=await Promise.all([he(s+l),he(s+"weapon_binds.json").catch(()=>({})),he(s+"inspect_index.json").then(x=>x[r]?he(s+"inspect/"+x[r]):null).catch(()=>null),n?t.loader.gloveInspectClips().catch(()=>null):Promise.resolve(null),he(s+"idle_index.json").then(x=>x[l]?he(s+"idle/"+x[l]):null).catch(()=>null),he(s+"attack_index.json").then(x=>Hl(x[r]??[])).catch(()=>[])]),p={idle:f,idleLoop:d,inspect:u,attacks:h,gloveInspect:m,parts:[],weapon:null,bind:c[r]},v=[],g=await t.loader.firstPersonArms(a,n,p.parts,v),_=await t.loader.weapon(e);await t.loader.rigWeapon(e,_),o===t.loadToken&&(_.matrixAutoUpdate=!1,p.weapon=_,t.fpRig=p,Se(p.parts,It(f),p.weapon,p.bind),t.weaponRoot=_,t.fpGlove=n,t.patchLayers=v,t.enterFirstPerson(g,_),await Promise.all([t.attachments.apply(),t.statTrak.apply()]),await t.setAgentPatches(t.agentPatches),t.setSeed(e.seed))}async function bm(t,e=be){const n=t.item;if(!n||n.style!=="glove")return;const a=t.weaponSeed,o=t.weaponFloat;t.clear();const s=t.loadToken,r=await t.loader.gloveInspectClips(),i={idle:ke(r[0],0),inspect:null,attacks:[],gloveInspect:r,parts:[],weapon:null},l=await t.loader.firstPersonArms(e,n,i.parts);if(s===t.loadToken){for(const f of t.loaded.finishes)Ae(f)&&(qn(f,a),f.setFloat(o));t.fpRig=i,t.fpGlove=n,t.gloveLookItem=n,t.enterFirstPerson(l),t.inspectClips=r,t.inspectStart=performance.now()}}function km(t,...e){t.fixed.exit(t.map.scene3d),t.firstPerson=!0,t.holder.rotation.set(0,0,0),t.holder.add(...e),t.updateViewmodel(0),t.controls.enabled=!1,t.camera.position.set(0,0,0),t.camera.up.set(0,1,0),t.camera.lookAt(0,0,1),t.fit=null,t.resize(),t.updateFixedInspect()}async function Sm(t,e){const n=t.fpRig;if(!n?.attacks.length)return;let a=e?n.attacks.find(r=>r.name===e):void 0;if(!a){const r=Kl(n.attacks);a=r[t.attackNext++%r.length]}let o=t.attackClips.get(a.file);o||t.attackClips.set(a.file,o=he(t.loader.firstPersonBase+"attack/"+a.file));const s=await o.catch(()=>null);!s||t.fpRig!==n||(t.inspectClips=[s],n.weapon&&(n.weapon.visible=!0),t.inspectStart=performance.now())}function Pm(t){if(t.firing||!t.fpRig?.attacks.length)return;t.firing=!0;const e=Ql[t.item?.id.split("|")[0]??""],n=()=>{t.attack(),e&&t.firing&&(t.fireTimer=setTimeout(n,e*1e3))};n()}function Mm(t){t.firing=!1,clearTimeout(t.fireTimer)}function Cm(t){t.fpRig?.inspect&&(t.inspectClips=[t.fpRig.inspect],t.fpRig.weapon&&(t.fpRig.weapon.visible=!0),t.inspectStart=performance.now())}function Rm(t){const e=t.fpRig;!e?.gloveInspect||!t.fpGlove||(t.inspectClips=e.gloveInspect,e.weapon&&(e.weapon.visible=!1),t.inspectStart=performance.now())}function Tm(t,e){const n=t.fpRig,a=n?.idleLoop;!n||!a||Se(n.parts,It(ke(a,e/1e3%a.duration)),n.weapon,n.bind)}function Dm(t,e){const n=t.fpRig;if(!n||!t.inspectClips||t.inspectStart===null){t.inspectStart=null;return}let a=(e-t.inspectStart)/1e3;for(const s of t.inspectClips){if(a<s.duration){Se(n.parts,It(ke(s,a)),n.weapon,n.bind);return}a-=s.duration}t.inspectStart=null,t.inspectClips=null,n.weapon&&(n.weapon.visible=!0),Se(n.parts,It(n.idle),n.weapon,n.bind);const o=t.gloveLookItem;if(o){const s=t.weaponSeed,r=t.weaponFloat;t.load(o).then(()=>{t.setFloat(r),t.setSeed(s)})}}function Am(t,e){const n=t.viewmodel,a=n.leftHanded?1:-1;let o=0;if(n.sway){o=Math.sin(e*1.7)*9e-4;const s=t.holder.rotation;s.y+=(-t.pointer.x*xm-s.y)*lo,s.x+=(-t.pointer.y*ym-s.x)*lo,s.z=Math.sin(e*.85)*.006}else t.holder.rotation.set(0,0,0);t.holder.position.set(a*n.offsetX*pn,n.offsetZ*pn+o,n.offsetY*pn),t.holder.scale.set(n.leftHanded?-1:1,1,1)}async function Em(t,e,n=null,a=null){const o=a??t.lastWeapon;t.clear();const s=t.loadToken,r=await rs(t.loader,t.opts.assetBase,e,n,o&&o.style!=="glove"?o:null,()=>s!==t.loadToken);r&&(t.agentWeaponItem=r.weapon,r.weapon&&t.setAgentWeapon(r.weapon.seed,t.weaponFloat),t.agentGlove=r.glove,t.patchLayers=r.patches,await t.setAgentPatches(t.agentPatches),r.glove&&ls(t.loaded.finishes,r.glove,t.viewmodel),t.agentRig=r.rig,t.agentShown=!0,r.rig&&is(r.rig,0),t.frame(r.root,!1))}async function Lm(t,e){if(t.agentPatches=e,!t.patchLayers.length)return;const n=await On(t.opts.assetBase),a=await Promise.all(e.map(async o=>{const s=o&&n.patch.get(o.id);if(!s)return null;const[r,i]=await Promise.all([t.loader.textures.load(j+s.texture,!0).catch(()=>null),s.backing?t.loader.textures.load(j+s.backing,!0).catch(()=>null):null]);for(const l of[r,i])l&&(l.wrapS=l.wrapT=Oe);return r?{patch:r,backing:i}:null}));if(e===t.agentPatches)for(const o of t.patchLayers)o.set(e,a)}function Im(t,e=.02){const{width:n,height:a}=t,o=document.createElement("canvas");o.width=n,o.height=a;const s=o.getContext("2d",{willReadFrequently:!0});s.drawImage(t,0,0);const r=s.getImageData(0,0,n,a).data;let i=n,l=a,f=-1,c=-1;for(let d=0;d<a;d++){const h=d*n*4;for(let p=0;p<n;p++)r[h+p*4+3]>6&&(p<i&&(i=p),p>f&&(f=p),d<l&&(l=d),c=d)}if(f<0)return o;const u=Math.round(Math.max(f-i,c-l)*e);i=Math.max(0,i-u),l=Math.max(0,l-u),f=Math.min(n-1,f+u),c=Math.min(a-1,c+u);const m=document.createElement("canvas");return m.width=f-i+1,m.height=c-l+1,m.getContext("2d").drawImage(o,i,l,m.width,m.height,0,0,m.width,m.height),m}const Fm={vertical:0,tilted:.95,horizontal:Math.PI/2},cs={weapon_c4:new O().setFromAxisAngle(new k(0,1,1).normalize(),Math.PI)},zm=new O().setFromAxisAngle(new k(0,1,0),-Math.PI/2);function Bm(t,e,n,a){e.userData.framedFrom??={position:e.position.clone(),rotation:e.rotation.clone()};const o=cs[t.item?.id.split("|")[0]??""];o&&(e.quaternion.copy(o),e.updateMatrixWorld(!0),a??=!1),e.userData.charmTurn=o?o.clone().invert().multiply(zm):null;let s=new Be().setFromObject(e).getSize(new k);if(!o&&n&&s.y>Math.max(s.x,s.z)){const i=t.isKnife()?Fm[t.knifePose]:.95;s.x<=s.z?e.rotation.x=-i:e.rotation.z=i,e.updateMatrixWorld(!0)}const r=new Be().setFromObject(e);s=r.getSize(new k),e.position.sub(r.getCenter(new k)),t.holder.rotation.set(0,0,0),t.holder.add(e),a??=s.x<=s.z,t.fit={size:s,lookX:a,side:a?new k(1,.08,.12):new k(.12,.08,1)},t.home.copy(t.homePosition()),t.camera.position.copy(t.home),t.controls.target.set(0,0,0),t.controls.update(),t.updateFixedInspect()}function Nm(t,e=t.camera.fov){const{size:n,side:a,lookX:o}=t.fit,s=o?n.z:n.x,r=o?n.x:n.z,i=Math.tan(G.degToRad(e/2)),l=r/2+Math.max(n.y/i,s/(i*t.camera.aspect))*.62;return a.clone().multiplyScalar(l)}function Om(t){if(t.fixed.active){t.fixed.reset();return}t.holder.rotation.set(0,0,0),t.fit&&t.home.copy(t.homePosition()),t.camera.position.copy(t.home),t.controls.target.set(0,0,0),t.controls.update()}function Um(t){if(!t.firstPerson){if(t.resetView(),t.fixed.active){t.fixed.flip();return}t.camera.position.applyAxisAngle(new k(0,1,0),Math.PI),t.controls.update()}}function Gm(t){const e=t.map.scene3d;if(e?.setLightScales(t.mapLighting),t.firstPerson){t.fixed.lightFirstPerson(e),t.applyLook();return}if(t.fixed.gameLit&&!t.fixed.active&&(t.fixed.lightFirstPerson(null),e?.useLights(e.data.lights,e.data.sceneLights??[]),t.applyLook()),!t.wantsFixedInspect||!e){t.fixed.exit(e)&&(t.setLighting({}),t.controls.enabled=!t.firstPerson,t.firstPerson||t.resetView());return}t.controls.enabled=!1;const n=t.item?.style==="glove",a=t.fit?{distance:t.homePosition(35).length(),fov:35}:void 0;(t.standalone||t.agentShown||t.framedShown||n)&&t.fit?t.fixed.enter(e,"weapon_glock",{radius:t.agentShown?t.fit.size.y*.4:t.fit.size.length()/2*(t.petRig?ro(t.petRig.model.glb).room:t.framedShown?io.room:1),sunOnly:!!t.standalone,face:!t.standalone?.parts,turn:t.petRig?ro(t.petRig.model.glb).turn:t.framedShown?io.turn:0,studio:n&&!t.agentShown&&!t.standalone?a:void 0},t.standalone?t.standalone.parts?"charm":"small":t.agentShown?"character":t.petRig?"pet":t.framedShown?"display":"gloves"):cs[t.item.id.split("|")[0]]&&t.fit?t.fixed.enter(e,t.item.id.split("|")[0],{radius:t.fit.size.length()/2,face:!0,studio:a}):/knife|bayonet/.test(t.item.id.split("|")[0])&&t.fit?t.fixed.enter(e,"weapon_glock",{radius:t.fit.size.length()/2,studio:a},"knife"):t.fixed.enter(e,t.item.id.split("|")[0]),t.applyLook(),t.map.place()}function jm(t,e){const n=()=>{t.fixed.active&&t.fixed.step()},a=t.knifePose;t.isKnife()&&t.setKnifePose("vertical"),t.resetView(),n();const o=t.renderItem(e);t.backView(),n();const s=t.renderItem(e);return t.isKnife()&&t.setKnifePose(a),t.resetView(),n(),{front:o,back:s}}function Wm(t,e){const n=t.renderer.getSize(new H),a=t.renderer.getPixelRatio(),o=Math.min(e,t.renderer.capabilities.maxTextureSize,8192)/Math.max(n.x,n.y),s=t.scene.background,r=t.map.scene3d?.root,i=r?.visible??!1;t.scene.background=null,r&&(r.visible=!1),t.renderer.setPixelRatio(1),t.renderer.setSize(Math.round(n.x*o),Math.round(n.y*o),!1),t.renderer.render(t.scene,t.camera);const l=Im(t.renderer.domElement);return t.scene.background=s,r&&(r.visible=i),t.renderer.setPixelRatio(a),t.renderer.setSize(n.x,n.y,!1),t.map.render(),l}function $m(t,e){if(t.knifePose===e)return;t.knifePose=e;const n=t.weaponRoot,a=n?.userData.framedFrom;!n||!a||!t.isKnife()||t.firstPerson||(t.resetView(),t.fixed.active&&t.fixed.step(),n.position.copy(a.position),n.rotation.copy(a.rotation),t.holder.updateMatrixWorld(!0),t.frame(n,!0),t.resetView())}function Xm(t){return!!t.item&&/knife|bayonet/.test(t.item.id.split("|")[0])}function Vm(t,e){(e.resolution!==t.quality.resolution||!e.adaptive)&&(t.adaptiveScale=1),t.quality={...e},t.map.setPostEnabled(e.post),t.applyPixelRatio()}function qm(t){const e=t.pixelRatio;Math.abs(e-t.renderer.getPixelRatio())<.001||(t.renderer.setPixelRatio(e),t.resize())}function Hm(t,e){const n=t.lastTick?e-t.lastTick:16;if(t.lastTick=e,n>250||(t.frameMs+=(n-t.frameMs)*.05,!t.quality.adaptive||t.quality.resolution!=="auto"||e-t.lastAdapt<2e3))return;const a=Math.min(devicePixelRatio,2);if(t.frameMs>34&&a*t.adaptiveScale>.75)t.adaptiveScale=Math.max(.75/a,t.adaptiveScale*.8);else if(t.frameMs<18&&t.adaptiveScale<1&&e-t.lastAdapt>6e3)t.adaptiveScale=Math.min(1,t.adaptiveScale/.8);else return;t.lastAdapt=e,t.applyPixelRatio()}const Km=new k(3,4,5),Ym=new k(-4,2,-3),Qm=new k(2.5,3,4),Zm=new k(-3,1.5,-5),Jm=.35;function ed(t){t.updateMatrixWorld(!0);const e=t.parent?t.parent.matrixWorld.clone().invert():new N,n=[];if(t.traverse(o=>{if(!(o instanceof F))return;const s=o.geometry.getAttribute("position");if(!s)return;const r=e.clone().multiply(o.matrixWorld),i=Math.max(1,Math.floor(s.count/4e3));for(let l=0;l<s.count;l+=i)n.push(new k().fromBufferAttribute(s,l).applyMatrix4(r))}),n.length<20)return null;let a=new k(0,1,0);for(let o=0;o<3;o++){const s=[...n].sort((f,c)=>f.dot(a)-c.dot(a)),r=Math.max(1,Math.floor(s.length*.1)),i=f=>f.reduce((c,u)=>c.add(u),new k).divideScalar(f.length),l=i(s.slice(-r)).sub(i(s.slice(0,r)));if(l.lengthSq()===0)return null;a=l.normalize()}return a}class td{constructor(e,n){this.container=e,this.opts=n,this.renderer=new lr({antialias:n.antialias??!0,alpha:!0}),this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=cr,this.renderer.setPixelRatio(this.pixelRatio),this.renderer.toneMapping=ur,this.renderer.outputColorSpace=ue,e.appendChild(this.renderer.domElement),this.camera=new fr(35,1,.01,1e3),this.controls=new mr(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.map=new Fc({renderer:this.renderer,scene:this.scene,camera:this.camera,container:e,gltf:this.gltf,dataBase:n.assetBase+V,holder:this.holder,studioLights:[this.keyLight,this.rimLight],firstPerson:()=>this.firstPerson,fixedInspect:()=>this.fixed.gameLit,exposure:()=>this.lighting.exposure,lightYaw:()=>this.lighting.angle+this.lightSpin,onChange:()=>this.updateFixedInspect()},n.background===void 0?723730:n.background),this.fixed=new pc(this.camera,this.holder,this.renderer.domElement),this.scene.environmentIntensity=Re.ambient,this.scene.add(this.keyLight,this.rimLight,this.keyLight.target,this.rimLight.target,this.holder,this.fixed.probe),this.loader=new Wf(this.renderer,new mi(n.assetBase,this.renderer),this.gltf,n,this.loaded),this.attachments=new rm(this.renderer,this.loader,n.assetBase,this.loaded,()=>({item:this.item,weaponRoot:this.weaponRoot})),this.statTrak=new Kf(this.loader,n.assetBase,()=>({item:this.item,weaponRoot:this.weaponRoot})),this.editor=new im({container:e,canvas:this.renderer.domElement,camera:this.camera,controls:this.controls,attachments:this.attachments,weaponRoot:()=>this.item&&this.item.style!=="glove"?this.weaponRoot:null,allowed:()=>!this.firstPerson&&this.inspectStart===null}),this.resizeObserver=new ResizeObserver(()=>this.resize()),this.resizeObserver.observe(e),this.resize(),this.placeLights(),this.renderer.setAnimationLoop(o=>this.tick(o));const a=this.renderer.domElement;a.addEventListener("pointermove",o=>{const s=a.getBoundingClientRect();this.pointer.set((o.clientX-s.left)/s.width*2-1,-((o.clientY-s.top)/s.height*2-1))}),a.addEventListener("pointerleave",()=>this.pointer.set(0,0)),a.addEventListener("pointerdown",o=>{!this.firstPerson||!this.fpRig?.attacks.length||(o.button===0?this.startFire():o.button===2&&this.attack(Yl(this.fpRig.attacks)?.name))}),window.addEventListener("pointerup",()=>this.stopFire()),window.addEventListener("pointercancel",()=>this.stopFire()),window.addEventListener("blur",()=>this.stopFire()),a.addEventListener("contextmenu",o=>{this.firstPerson&&this.fpRig?.attacks.length&&o.preventDefault()})}container;opts;renderer;scene=new dr;camera;controls;autoRotate=!1;quality={...hs};mapLighting={...ps};adaptiveScale=1;frameMs=16;lastTick=0;lastAdapt=0;gltf=new hr().setMeshoptDecoder(pr);holder=new Q;resizeObserver;keyLight=new tt(16777215,Re.key);rimLight=new tt(16777215,Re.rim);lighting={...Re};map;fixed;viewmodel={...po};pointer=new H;weaponFloat=0;weaponSeed=1;lightSpin=0;loaded={finishes:[],disposables:[],hands:[]};loader;attachments;statTrak;editor;item=null;palmUp=!1;firstPerson=!1;fpGlove=null;fpRig=null;agentRig=null;agentShown=!1;framedShown=!1;patchLayers=[];petRig=null;agentPatches=[];agentWeaponItem=null;agentGlove=null;lastWeapon=null;knifePose="tilted";inspectStart=null;gloveLookItem=null;inspectClips=null;home=new k;weaponRoot=null;standalone=null;loadToken=0;fit=null;tick(e){const n=this.lastTick?(e-this.lastTick)/1e3:.016666666666666666;this.adapt(e),this.firstPerson&&this.updateViewmodel(e/1e3),this.inspectStart!==null?this.stepInspect(e):this.fpRig?.idleLoop?this.stepIdle(e):this.firstPerson||this.fixed.step(this.autoRotate),this.agentRig&&is(this.agentRig,(e-this.agentRig.start)/1e3),this.petRig?this.stepPet(e):this.autoRotate&&(this.holder.rotation.y+=.004),this.lighting.orbit&&(this.lightSpin=(this.lightSpin+Jm)%360),this.placeLights();for(const a of this.loaded.finishes)Ae(a)&&a.update(this.renderer);!this.firstPerson&&!this.fixed.active&&this.controls.update(),this.attachments.step(n),this.stepRain(e),this.map.render()}dropletsRequested=!1;stepRain(e){const n=this.map.scene3d?.data.rain?.strength??0;n>0&&!this.dropletsRequested&&(this.dropletsRequested=!0,this.loader.textures.load(j+"materials/dev/water_droplets.png",!1).then(a=>{Qe.uDroplets.value=a}).catch(()=>{})),Qe.uRainWet.value=Qe.uDroplets.value?n:0,Qe.uRainTime.value=e/1e3}setPaused(e){this.renderer.setAnimationLoop(e?null:n=>this.tick(n))}async load(e){e.style!=="glove"&&(this.lastWeapon=e),this.clear();const ucoT=this.loadToken;this.item=e;const n=e.style==="glove"?await this.loader.gloves(e):await this.loader.weapon(e);/* UCO (mln&Clody) 2026-12-12: a newer item was asked for - drop this one */if(ucoT!==this.loadToken)return;e.style==="glove"&&this.placeHands(),this.weaponRoot=e.style==="glove"?null:n,this.frame(n,e.style!=="glove"),await Promise.all([this.attachments.apply(),this.statTrak.apply()]);if(ucoT!==this.loadToken)return;this.fixed.patchAdded(),this.setSeed(e.seed)}async loadFirstPerson(e,n,a=be){return wm(this,e,n,a)}async lookAtGloves(e=be){return bm(this,e)}enterFirstPerson(...e){km(this,...e)}get attacks(){return(this.fpRig?.attacks??[]).map(e=>({name:e.name,label:ql(e.name)}))}attackNext=0;attackClips=new Map;async attack(e){return Sm(this,e)}firing=!1;fireTimer;startFire(){Pm(this)}stopFire(){Mm(this)}get canInspect(){return!!this.fpRig?.inspect}inspect(){Cm(this)}get canInspectGloves(){return!!this.fpRig?.gloveInspect&&!!this.fpGlove}inspectGloves(){Rm(this)}stepIdle(e){Tm(this,e)}stepInspect(e){Dm(this,e)}setLighting(e){this.lighting={...this.lighting,...e};const n=this.lighting;this.keyLight.intensity=n.key,this.keyLight.color.set(n.keyColor),this.rimLight.intensity=n.rim,this.rimLight.color.set(n.rimColor);const a=ca?null:n.map??null;this.applyLook(),n.orbit||(this.lightSpin=0),this.placeLights(),a!==this.map.id&&this.map.load(a)}applyLook(){const e=this.lighting,n=!!this.fixed?.gameLit,a=n?1:e.exposure;this.renderer.toneMappingExposure=a,this.map.setExposure(a);const o=!ca&&!!e.map;this.scene.environmentIntensity=o?(n?1:e.ambient/Re.ambient)*this.mapLighting.reflections:e.ambient}placeLights(){const e=new O().setFromAxisAngle(new k(0,1,0),G.degToRad(this.lighting.angle+this.lightSpin)),n=this.firstPerson?this.camera.position.clone().add(new k(0,0,-1).applyQuaternion(this.camera.quaternion).multiplyScalar(.5)):this.controls.target;if(this.firstPerson||this.lighting.followCamera){const a=this.camera.quaternion.clone().multiply(e);this.keyLight.position.copy(Qm).applyQuaternion(a).add(n),this.rimLight.position.copy(Zm).applyQuaternion(a).add(n)}else this.keyLight.position.copy(Km).applyQuaternion(e).add(n),this.rimLight.position.copy(Ym).applyQuaternion(e).add(n);this.keyLight.target.position.copy(n),this.rimLight.target.position.copy(n),this.map.place()}setFloat(e){this.weaponFloat=e;for(const n of this.loaded.finishes)n.setFloat(this.firstPerson&&Ae(n)?this.viewmodel.gloveFloat:e)}setViewmodel(e){const n=this.viewmodel;this.viewmodel={...n,...e},this.agentGlove&&(n.gloveFloat!==this.viewmodel.gloveFloat||n.gloveSeed!==this.viewmodel.gloveSeed)&&ls(this.loaded.finishes,this.agentGlove,this.viewmodel),this.firstPerson&&(n.fov!==this.viewmodel.fov&&this.resize(),n.gloveFloat!==this.viewmodel.gloveFloat&&this.setFloat(this.weaponFloat),n.gloveSeed!==this.viewmodel.gloveSeed&&this.setSeed(this.weaponSeed),this.updateViewmodel(performance.now()/1e3))}updateViewmodel(e){Am(this,e)}setSeed(e){this.weaponSeed=e;const n=this.item;if(n)for(const a of this.loaded.finishes)Ae(a)?qn(a,n.style==="glove"?e:this.viewmodel.gloveSeed??this.fpGlove?.seed??1):n.style!=="glove"&&ss(a,n,e)}dispose(){this.clear(),this.attachments.dispose(),this.editor.dispose(),this.resizeObserver.disconnect(),this.renderer.setAnimationLoop(null),this.controls.dispose(),this.renderer.dispose(),this.renderer.domElement.remove(),this.map.dispose()}setGlovePalmUp(e){this.palmUp=e,this.placeHands()}placeHands(){for(const{side:e,mesh:n}of this.loaded.hands){const a=e==="right"&&!this.palmUp?-Math.PI/2:Math.PI/2;n.rotation.set(0,a,Math.PI);const o=ed(n);o&&n.quaternion.premultiply(new O().setFromUnitVectors(o,new k(0,1,0)))}}get wantsFixedInspect(){const e=this.item?.id.split("|")[0]??"";return!this.map.video||!this.map.scene3d?.data.weapon||this.firstPerson?!1:!!this.standalone||this.agentShown||this.framedShown||!!this.item&&!!e}updateFixedInspect(){Gm(this)}frame(e,n,a){Bm(this,e,n,a)}isKnife(){return Xm(this)}setKnifePose(e){$m(this,e)}homePosition(e=this.camera.fov){return Nm(this,e)}resetView(){Om(this)}backView(){Um(this)}renderSides(e){return jm(this,e)}renderItem(e){return Wm(this,e)}setMapLighting(e){this.mapLighting={...e},this.map.scene3d?.setLightScales(e),this.map.setBlur(e.blur),this.fixed.setAmbientScale(e.ambient),this.setLighting({})}get lightSources(){if(!this.map.id)return["studio"];const n=this.map.scene3d?.lightKinds()??new Set,a=this.fixed.gameLit?[]:["studio"];return n.has("sun")&&a.push("sun"),n.has("item")&&(this.fixed.active||!this.fixed.gameLit&&!this.firstPerson)&&a.push("item"),n.has("scene")&&a.push("scene"),this.fixed.ambientOn&&a.push("ambient"),a.push("reflections"),a}get pixelRatio(){const e=Math.min(devicePixelRatio,2);return this.quality.resolution==="auto"?Math.max(.75,e*this.adaptiveScale):this.quality.resolution}get fps(){return Math.round(1e3/Math.max(1,this.frameMs))}setQuality(e){Vm(this,e)}applyPixelRatio(){qm(this)}adapt(e){Hm(this,e)}setEditing(e){this.editor.setEnabled(e)}snapshotCanvas(){this.map.render();const e=this.renderer.domElement,n=document.createElement("canvas");return n.width=e.width,n.height=e.height,n.getContext("2d")?.drawImage(e,0,0),n}screenshot(){return this.map.render(),this.renderer.domElement.toDataURL("image/png")}clear(){for(const e of[...this.holder.children])this.holder.remove(e),e.traverse(n=>{n instanceof F&&n.geometry.dispose()});for(const e of this.loaded.finishes)e.dispose();for(const e of this.loaded.disposables)e();this.loaded.finishes.length=0,this.loaded.disposables.length=0,this.loaded.hands.length=0,this.item=null,this.firstPerson=!1,this.fpGlove=null,this.fpRig=null,this.agentRig=null,this.petRig=null,this.patchLayers=[],this.agentShown=!1,this.framedShown=!1,this.agentWeaponItem=null,this.agentGlove=null,this.inspectStart=null,this.inspectClips=null,this.gloveLookItem=null,this.holder.position.set(0,0,0),this.holder.rotation.set(0,0,0),this.holder.scale.set(1,1,1),this.controls.enabled=!0,this.camera.fov=35,this.camera.updateProjectionMatrix(),this.weaponRoot=null,this.standalone=null,this.attachments.reset(),this.statTrak.reset(),this.loadToken++}setStickers(e){return this.attachments.setStickers(e).then(()=>this.fixed.patchAdded())}setStatTrak(e){return this.statTrak.set(e).then(()=>this.fixed.patchAdded())}setCharm(e){return this.attachments.setCharm(e).then(()=>this.fixed.patchAdded())}stickerSlots(){return this.attachments.stickerSlots()}async showSticker(e,n){return pm(this,e,n)}async showAgent(e,n=null,a=null){return Em(this,e,n,a)}async setAgentPatches(e){return Lm(this,e)}setAgentWeapon(e,n){this.agentWeaponItem&&Hf(this.loaded.finishes,this.agentWeaponItem,e,n)}async showPet(e,n=0,a=null,o=be,s=null){return cm(this,e,n,a,o,s)}setPetVariant(e){um(this,e)}setPetHat(e){return dm(this,e)}async playPetClip(e){return fm(this,e)}stepPet(e){mm(this,e)}async showPin(e){return gm(this,e)}async showPatch(e){return vm(this,e)}async showCharm(e,n,a){return _m(this,e,n,a)}async setStandaloneCharmSticker(e){this.standalone?.parts&&await this.attachments.charmSticker(this.standalone.parts,e)}setStandaloneCard(e){this.standalone?.setCard?.(e)}setStandaloneWear(e){this.standalone?.setWear?.(e)}setStandaloneSeed(e){for(const n of this.standalone?.parts??[])n.setSeed(e)}resize(){const e=this.container.clientWidth||1,n=this.container.clientHeight||1;this.camera.aspect=e/n,this.camera.fov=this.firstPerson?this.viewmodel.fov:35,this.camera.updateProjectionMatrix(),this.firstPerson||this.fixed.fitFov(),this.renderer.setSize(e,n),this.map.setSize(e,n),!this.fixed.active&&this.fit&&this.camera.position.distanceTo(this.home)<1e-6*Math.max(1,this.home.length())&&(this.home.copy(this.homePosition()),this.camera.position.copy(this.home),this.controls.update()),this.map.render()}}function nd(t,e=!0){const[n,a]=b.useState(null);return b.useEffect(()=>{const o=t.current;if(!o)return;const s=new td(o,{assetBase:Z,background:null,antialias:e});return a(s),()=>{s.dispose(),a(null)}},[t,e]),n}const ad=200,gn=t=>t===null||t===""?null:String(t);function od(){const[t,e]=ho(),{pathname:n}=ms(),[a,o]=b.useState({}),s=b.useRef({}),r=b.useRef(null),i=b.useCallback(()=>{r.current=null;const c=s.current;s.current={},e(u=>{const m=new URLSearchParams(u);for(const[d,h]of Object.entries(c)){const p=gn(h);p===null?m.delete(d):m.set(d,p)}return m},{replace:!0,preventScrollReset:!0})},[e]),l=b.useCallback(c=>{o(u=>({...u,...c})),s.current={...s.current,...c},r.current&&clearTimeout(r.current),r.current=setTimeout(i,ad)},[i]);return b.useEffect(()=>{r.current&&clearTimeout(r.current),r.current=null,s.current={},o({})},[n]),b.useEffect(()=>{o(c=>{const u=Object.keys(c).filter(d=>t.get(d)===gn(c[d])&&!(d in s.current));if(!u.length)return c;const m={...c};for(const d of u)delete m[d];return m})},[t]),b.useEffect(()=>()=>{r.current&&clearTimeout(r.current)},[]),[b.useMemo(()=>{if(!Object.keys(a).length)return t;const c=new URLSearchParams(t);for(const[u,m]of Object.entries(a)){const d=gn(m);d===null?c.delete(u):c.set(u,d)}return c},[t,a]),l]}const co={gloves:null,agent:null,weapon:null,weaponSeed:1,weaponFloat:null},uo="loadout-v1",us="loadout",fo="3dviewer:"+us;try{const t=localStorage.getItem(uo);t!==null&&(localStorage.getItem(fo)===null&&localStorage.setItem(fo,t),localStorage.removeItem(uo))}catch{}function sd(t=!0){const[e,n]=Do(us,co),[a,o]=b.useState(co),s=b.useCallback(r=>o(i=>({...i,...r})),[]);return t?[e,n]:[a,s]}function rd(t=!0){const[e,n]=od(),[a,o]=sd(t),s=e.get("float"),r=b.useMemo(()=>({float:s===null?null:Number(s),seed:Math.max(1,Math.min(go,Math.round(ce(e,"seed",1))||1)),firstPerson:e.get("fp")==="1",gloves:e.has("fpg")?e.get("fpg"):a.gloves,agent:e.has("fpa")?e.get("fpa"):a.agent,stickers:Ar(e.get("st")),charm:{id:e.get("charm"),seed:ce(e,"cseed",0),offset:[ce(e,"cx",0),ce(e,"cz",0)],position:e.has("cpx")?[ce(e,"cpx",0),ce(e,"cpy",0),ce(e,"cpz",0)]:null,sticker:e.get("cst")},statTrak:e.has("stk")?St(ce(e,"stk",0)):null,stickerWear:ce(e,"swear",0),stickerCard:e.get("card")==="1",agentPatches:kt(e.get("ap")),petVariant:Math.max(0,Math.round(ce(e,"pv",0))||0),petHat:e.get("ph"),petClip:e.get("pc")}),[e,s,a.gloves,a.agent]),{id:i,seed:l,offset:f,position:c,sticker:u}=r.charm,[m,d]=f,h=c?.join(",")??"",p=b.useMemo(()=>i?{id:i,seed:l,offset:[m,d],position:h?h.split(",").map(Number):null,sticker:u}:null,[i,l,m,d,h,u]),v=b.useCallback(g=>{const _={};if("id"in g&&(_.charm=g.id??null),"seed"in g&&(_.cseed=g.seed||null),"offset"in g&&(_.cx=g.offset[0]||null,_.cz=g.offset[1]||null),"position"in g){const x=g.position;_.cpx=x?+x[0].toFixed(4):null,_.cpy=x?+x[1].toFixed(4):null,_.cpz=x?+x[2].toFixed(4):null}"sticker"in g&&(_.cst=g.sticker??null),n(_)},[n]);return{...r,patch:n,search:e.toString(),setFloat:g=>n({float:g.toFixed(4)}),setSeed:g=>n({seed:g}),setFirstPerson:g=>n({fp:g?1:null}),setGloves:g=>{o({gloves:g}),n({fpg:g})},setAgent:g=>{o({agent:g}),n({fpa:g})},loadout:a,updateLoadout:o,setStickers:g=>n({st:g.length?To(g):null}),setCharm:v,setStatTrak:g=>n({stk:g===null?null:St(g)}),setStickerWear:g=>n({swear:g||null}),setStickerCard:g=>n({card:g?1:null}),setAgentPatch:(g,_)=>{const x=kt(e.get("ap"));x[g]=_,n({ap:Ge(x)||null})},setPetVariant:g=>n({pv:g||null}),setPetHat:g=>n({ph:g}),setPetClip:g=>n({pc:g}),charmOptions:p}}function id(t,e,n,a,o,s){const r=a==="ready",i=e.kind==="skin"&&!!n,l=n?Je(n,o.float??et):null;b.useEffect(()=>{t&&i&&r&&l!==null&&t.setFloat(l)},[t,i,r,l]),b.useEffect(()=>{t&&i&&r&&t.setSeed(o.seed)},[t,i,r,o.seed]),b.useEffect(()=>{t&&(t.autoRotate=s.spin)},[t,s.spin]),b.useEffect(()=>{t&&i&&r&&t.setGlovePalmUp(s.palmUp)},[t,i,r,s.palmUp]);const f=b.useRef(!1);b.useEffect(()=>{!t||!i||!r||(t.setKnifePose(s.knifePose),s.back?t.backView():f.current&&t.resetView(),f.current=s.back)},[t,i,r,n,s.knifePose,s.back]);const c=JSON.stringify(o.stickers);b.useEffect(()=>{t&&t.setStickers(o.stickers)},[t,c]),b.useEffect(()=>{t&&t.setStatTrak(o.statTrak)},[t,o.statTrak]);const u=o.charmOptions;b.useEffect(()=>{t&&t.setCharm(u)},[t,u]),b.useEffect(()=>{t&&e.kind==="charm"&&r&&t.setStandaloneSeed(o.charm.seed)},[t,e.kind,r,o.charm.seed]),b.useEffect(()=>{t&&e.kind==="sticker"&&r&&t.setStandaloneWear(o.stickerWear)},[t,e.kind,r,o.stickerWear]),b.useEffect(()=>{t&&e.kind==="sticker"&&r&&t.setStandaloneCard(o.stickerCard)},[t,e.kind,r,o.stickerCard]),b.useEffect(()=>{t&&e.kind==="charm"&&r&&t.setStandaloneCharmSticker(o.charm.sticker)},[t,e.kind,r,o.charm.sticker])}function ld(t,e,n,a,o,s,r=null,i=null,l=null,f=null){if(t.kind==="sticker"){const p=a?.sticker.get(t.id),v=p?Me(s.sticker(p.index).rarity,p.rarity,"#e4ae39"):"#e4ae39";return{over:"Sticker",title:p?.name??t.id,chips:[(p&&Tr[Dr(p)])??"Sticker","csgo_weapon_sticker"],color:v,icon:p?s.sticker(p.index).image:void 0}}if(t.kind==="charm"){const p=a?.charm.get(t.id),v=p?Me(s.charm(p.index).rarity,p.rarity,"#8847ff"):"#8847ff";return{over:"Charm",title:p?.name??t.id,chips:["Keychain","Pattern 0–100000"],color:v,icon:p?s.charm(p.index).image:void 0}}if(t.kind==="patch"){const p=l?.patch.get(t.id),v=Me(s.patch(p?.index??0).rarity??p?.rarity??void 0,void 0,"#b0c3d9");return{over:"Agent patch",title:p?.name??t.id,chips:["Patch"],color:v,icon:p?s.patch(p.index).image:void 0}}if(t.kind==="pet")return{over:"Pet",title:f?.pet.get(t.id)?.name??t.id,chips:["Pet"],color:"#e4ae39",icon:cd(t.id,t.variant??0)};if(t.kind==="pin"){const p=i?.pin.get(t.id),v=p?Me(s.pin(p.index).rarity,void 0,"#b0c3d9"):"#b0c3d9";return{over:"Collectible",title:(p?.name??t.id).replace(/ Pin$/,""),chips:["Pin"],color:v,icon:p?s.pin(p.index).image:void 0}}if(t.kind==="agent"){const p=r?.agent.get(t.id),[v,g]=(p?.name??t.id).split(" | "),_=p?Me(s.agent(p.index).rarity,p.rarity,"#b0c3d9"):"#b0c3d9";return{over:g??"Agent",title:v,chips:[p?.team==="t"?"Terrorist":"Counter-Terrorist","Agent"],color:_,icon:p?s.agent(p.index).image:void 0}}const c=Me(n?s.skin(o?.items[n.item]?.defindex,n.paintIndex).rarity:void 0,n?.rarity,"#71717a"),u=n?s.skin(o?.items[n.item]?.defindex,n.paintIndex).image??(bt(n)?_r(n.item):void 0):void 0;if(!e)return{over:n?"":t.item,title:n?aa(n):t.kit,chips:[],color:c,icon:u};const[m,d=""]=e.title.split(" | "),h=e.subtitle.split(" · ");return{over:m,title:n?aa(n):d,chips:[h[0],e.style==="bare"?e.styleName==="Vanilla"?"Vanilla":e.styleName+" · not ported yet":h[1]??gs[e.style]],color:c,icon:u}}const cd=(t,e)=>`${Z}${V}pets/thumbs/pet_${t}_${e}.webp`;function ud({loading:t,error:e}){return y.jsxs(y.Fragment,{children:[t&&y.jsx("div",{className:"absolute inset-0 grid place-items-center",children:y.jsxs("div",{className:"glass-strong flex items-center gap-3 rounded-2xl px-4 py-3",children:[y.jsx(pt,{}),"Loading…"]})}),e&&y.jsx("div",{className:"pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4",children:y.jsx(Eo,{tone:"error",pill:!0,className:"pointer-events-auto",children:e})})]})}function fd({canvas:t,thawing:e}){return y.jsx("div",{"aria-hidden":!0,ref:n=>{n&&!n.contains(t)&&(t.style.cssText="width:100%;height:100%;display:block",n.replaceChildren(t))},className:"pointer-events-none absolute inset-0 transition-opacity duration-300",style:{opacity:e?0:1}})}const md="cs3d:",dd=1,se=t=>{if(t===null||t==="")return;const e=Number(t);return Number.isFinite(e)?e:void 0},ht=(t,e)=>t.has(e)?t.get(e)!=="0":void 0;function hd(t){const e=se(t.get("def")),n=se(t.get("paint"));return t.get("inspect")?{inspect:t.get("inspect")}:e!==void 0&&n!==void 0?{def:e,paint:n}:t.get("skin")?{skin:t.get("skin")}:t.get("sticker")?{sticker:t.get("sticker")}:t.get("charm")?{charm:t.get("charm")}:t.get("character")?{character:t.get("character")}:t.get("pin")?{pin:t.get("pin")}:t.get("patch")?{patch:t.get("patch")}:t.get("pet")?{pet:t.get("pet")}:null}function pd(t){const e=t.get("view"),n=t.get("knife_pose"),a=t.get("side");return{target:hd(t),options:{float:se(t.get("float")),seed:se(t.get("seed")),view:e==="fpv"||e==="orbit"?e:void 0,map:t.get("map")??void 0,loadout_gloves:t.get("loadout_gloves")??void 0,loadout_gloves_float:se(t.get("loadout_gloves_float")),loadout_gloves_seed:se(t.get("loadout_gloves_seed")),loadout_agent:t.get("loadout_agent")??void 0,viewmodel_sway:ht(t,"viewmodel_sway"),viewmodel_left_hand:ht(t,"viewmodel_left_hand"),knife_pose:n==="vertical"||n==="horizontal"||n==="tilted"?n:void 0,side:a==="front"||a==="back"?a:void 0,auto_rotate:ht(t,"auto_rotate"),sticker_wear:se(t.get("sticker_wear")),sticker_card:ht(t,"sticker_card"),charm_pattern:se(t.get("charm_pattern")),stattrak:t.get("stattrak")==="none"?null:se(t.get("stattrak")),loadout_weapon:t.get("loadout_weapon")??void 0,loadout_weapon_float:se(t.get("loadout_weapon_float")),loadout_weapon_seed:se(t.get("loadout_weapon_seed")),agent_patches:t.get("agent_patches")??void 0,pet_color:se(t.get("pet_color")),pet_animation:t.get("pet_animation")??void 0},stickers:t.get("stickers"),ui:t.get("ui")!=="0",transparent:t.get("bg")==="transparent",lite:t.get("quality")==="lite",max:t.get("quality")==="max"}}function gd(t,e,n,a){if("skin"in t){const[m,d]=t.skin.split("|");return m&&d?{selection:{kind:"skin",item:m,kit:d},params:{}}:`Bad skin "${t.skin}": use item|kit.`}if("sticker"in t)return{selection:{kind:"sticker",id:t.sticker},params:{}};if("charm"in t)return{selection:{kind:"charm",id:t.charm},params:{}};if("character"in t)return{selection:{kind:"agent",id:t.character},params:{}};if("pin"in t)return{selection:{kind:"pin",id:t.pin},params:{}};if("patch"in t)return{selection:{kind:"patch",id:t.patch},params:{}};if("pet"in t)return{selection:{kind:"pet",id:t.pet},params:{}};let o;if("inspect"in t)try{o=Or(t.inspect)}catch(m){return m.message}else o={defindex:t.def,paintindex:t.paint,paintwear:0,paintseed:0,stickers:[],keychains:[]};const s=ei(o,e,n,a);if(typeof s=="string")return s;if(s.kind==="agent"){const m=kt(null);for(const d of o.stickers)d.slot>=0&&d.slot<Bn&&(m[d.slot]={id:String(d.id),scale:d.scale&&d.scale>0?d.scale:1});return{selection:{kind:"agent",id:s.id},params:{ap:Ge(m)||null}}}if(s.kind==="sticker")return{selection:{kind:"sticker",id:s.id},params:{swear:s.wear?String(+s.wear.toFixed(3)):null}};if(s.kind==="charm")return{selection:{kind:"charm",id:s.id},seed:s.seed,params:{cseed:s.seed?String(s.seed):null,cst:s.sticker}};const r="inspect"in t,{id:i,seed:l,offset:f,position:c,sticker:u}=s.charm;return{selection:{kind:"skin",item:s.item,kit:s.kit},float:r?s.float:void 0,seed:r?Math.max(1,Math.round(s.seed)||1):void 0,params:{st:s.stickers.length?To(s.stickers):null,stk:s.statTrak===null?null:String(s.statTrak),charm:i??null,cseed:i&&l?String(l):null,cx:i&&f?.[0]?String(f[0]):null,cz:i&&f?.[1]?String(f[1]):null,cpx:i&&c?c[0].toFixed(4):null,cpy:i&&c?c[1].toFixed(4):null,cpz:i&&c?c[2].toFixed(4):null,cst:i?u??null:null}}}function we(t){window.parent!==window&&window.parent.postMessage(t,"*")}function vd(t){const e=t;return!e||typeof e!="object"||typeof e.type!="string"||!e.type.startsWith(md)?null:e}function _d(t){return e=>t.source?.postMessage(e,{targetOrigin:t.origin==="null"?"*":t.origin})}function xd({item:t,shareUrl:e,state:n,lighting:a,viewmodel:o,view:s}){return{item:t,share_url:e,float:n.float??void 0,seed:n.seed,view:n.firstPerson?"fpv":"orbit",map:a.map??"studio",loadout_gloves:n.gloves??"",loadout_gloves_float:o.gloveFloat,loadout_gloves_seed:o.gloveSeed??void 0,loadout_agent:n.agent??"",sticker_wear:n.stickerWear,sticker_card:n.stickerCard,charm_pattern:n.charm.seed,stattrak:n.statTrak,loadout_weapon:n.loadout.weapon??"",loadout_weapon_float:n.loadout.weaponFloat??void 0,loadout_weapon_seed:n.loadout.weaponSeed,agent_patches:Ge(n.agentPatches),pet_color:n.petVariant,pet_animation:n.petClip??"",viewmodel_sway:o.sway,viewmodel_left_hand:o.leftHanded,auto_rotate:s.spin,knife_pose:s.knifePose,side:s.back?"back":"front"}}function yd(t,{setLighting:e,setViewmodel:n,setView:a}){return b.useCallback(o=>{const s={};o.float!==void 0&&(s.float=o.float.toFixed(4)),o.seed!==void 0&&(s.seed=o.seed),o.view!==void 0&&(s.fp=o.view==="fpv"?1:null),o.loadout_gloves!==void 0&&(s.fpg=o.loadout_gloves||null),o.loadout_agent!==void 0&&(s.fpa=o.loadout_agent||null),o.agent_patches!==void 0&&(s.ap=Ge(kt(o.agent_patches))||null),o.sticker_card!==void 0&&(s.card=o.sticker_card?1:null),o.stattrak!==void 0&&(s.stk=o.stattrak===null||o.stattrak===!1?null:St(o.stattrak===!0?0:o.stattrak)),o.pet_color!==void 0&&(s.pv=Math.max(0,Math.round(o.pet_color))||null),o.pet_animation!==void 0&&(s.pc=o.pet_animation||null),Object.keys(s).length&&t.patch(s),o.map!==void 0&&e(u=>({...u,map:o.map&&o.map!=="studio"?o.map:null}));const r=o.loadout_gloves_float,i=o.loadout_gloves_seed;(r!==void 0||i!==void 0)&&n(u=>({...u,...r!==void 0&&{gloveFloat:r},...i!==void 0&&{gloveSeed:i}})),o.viewmodel_sway!==void 0&&n(u=>({...u,sway:o.viewmodel_sway})),o.viewmodel_left_hand!==void 0&&n(u=>({...u,leftHanded:o.viewmodel_left_hand})),o.auto_rotate!==void 0&&a(u=>({...u,spin:o.auto_rotate})),o.knife_pose!==void 0&&a(u=>({...u,knifePose:o.knife_pose,back:o.side===void 0?!1:u.back})),o.side!==void 0&&a(u=>({...u,back:o.side==="back"})),o.sticker_wear!==void 0&&t.setStickerWear(Math.max(0,Math.min(1,o.sticker_wear))),o.charm_pattern!==void 0&&t.setCharm({seed:Math.max(0,Math.min(nt,Math.round(o.charm_pattern)))});const l=o.loadout_weapon,f=o.loadout_weapon_float,c=o.loadout_weapon_seed;(l!==void 0||f!==void 0||c!==void 0)&&t.updateLoadout({...l!==void 0&&{weapon:l||null},...f!==void 0&&{weaponFloat:f},...c!==void 0&&{weaponSeed:Math.max(1,Math.min(go,Math.round(c)))}})},[t,e,n,a])}function wd({initialTarget:t,initialStickers:e,pendingOptions:n,catalog:a,attachments:o,agents:s,state:r,applyOptions:i}){const[l,f]=b.useState(t),[c,u]=b.useState(null),[m,d]=b.useState(""),h=b.useRef(e);return b.useEffect(()=>{if(!l||!a||!o)return;const p=gd(l,a,o,s);if(typeof p=="string"){d(p),we({type:"cs3d:error",message:p});return}d("");const v=n.current;n.current={},r.patch({st:h.current,stk:null,charm:null,cseed:null,cx:null,cz:null,cpx:null,cpy:null,cpz:null,cst:null,swear:null,ap:null,...p.params,float:(v.float??p.float)?.toFixed(4)??null,seed:v.seed??p.seed??null}),i({...v,float:void 0,seed:void 0}),u(p.selection),h.current=null},[l,a,o,s]),{target:l,setTarget:f,selection:c,error:m}}function bd(t,e,n,a){const o=b.useRef(a);return o.current=a,b.useCallback(()=>t&&{kind:t.kind,id:t.kind==="skin"?`${t.item}|${t.kit}`:t.id,floatMin:e?.floatMin,floatMax:e?.floatMax,canInspect:!!n?.canInspect,canInspectGloves:!!n?.canInspectGloves||e?.style==="glove",...t.kind==="sticker"&&{stickerWear:o.current.stickerWear},...t.kind==="charm"&&{charmPattern:o.current.charm.seed},...t.kind==="pet"&&{petColor:o.current.petVariant,petAnimation:o.current.petClip??""},...t.kind==="agent"&&{agentPatches:Ge(o.current.agentPatches)}},[t,e,n])}function kd(t,e,n,a,o){const s=b.useRef(!1);b.useEffect(()=>{s.current=!0},[t]),b.useEffect(()=>{if(t)if(e==="loading")s.current=!1,ucoReset(),we({type:"cs3d:loading"});else{if(s.current)return;e==="ready"?(we({type:"cs3d:loaded",item:o()}),ucoClean()):e==="error"&&we({type:"cs3d:error",message:n})}},[e,t,n,o]),b.useEffect(()=>{a&&we({type:"cs3d:error",message:a})},[a])}const mo=t=>new Promise(e=>t.toBlob(e,"image/png"));function Sd(t){const e=b.useRef(t);e.current=t,b.useEffect(()=>{const n=a=>{const o=vd(a.data);if(!o)return;const{viewer:s,state:r,lighting:i,viewmodel:l,view:f,applyOptions:c,info:u,shareUrl:m,openShare:d,pendingOptions:h,setTarget:p,setView:v}=e.current,g=_d(a);switch(o.type){case"cs3d:load":h.current=o.options??{},p({...o.target});break;case"cs3d:set":c(o.options??{});break;case"cs3d:setMap":c({map:o.map});break;case"cs3d:inspect":s?.inspect();break;case"cs3d:inspectGloves":s?.canInspectGloves?s.inspectGloves():s?.lookAtGloves(r.agent??void 0);break;case"cs3d:resetView":s?.resetView(),v(_=>({..._,back:!1}));break;case"cs3d:screenshot":{const _=s?.screenshot();_&&nl(_).then(x=>g({type:"cs3d:screenshot",id:o.id,dataUrl:x}));break}case"cs3d:screenshots":{if(!s)break;const{front:_,back:x}=s.renderSides(o.longSide??2400);Promise.all([mo(_),mo(x)]).then(([P,S])=>{P&&S&&g({type:"cs3d:screenshots",id:o.id,front:P,back:S})});break}case"cs3d:openShare":d();break;case"cs3d:share":{const _=m();_&&g({type:"cs3d:share",id:o.id,url:_});break}case"cs3d:stickers":{const _=s?.attachments;if(!_)break;Ze(_.assetBase).then(x=>{const P=(Array.isArray(o.list)?o.list:[]).slice(0,5).map(S=>{const w=x.stickerByIndex.get(Number(S.kit));return w?{id:w.id,slot:Math.max(0,Number(S.slot)||0),wear:Math.max(0,Math.min(1,Number(S.wear)||0)),offset:[Number(S.x)||0,Number(S.y)||0],rotation:Number(S.rot)||0,scale:1}:null}).filter(Boolean);r.setStickers(P);g({type:"cs3d:stickers",id:o.id,slots:(_.markup()?.stickerSlots??[]).map(S=>S.offset)})}).catch(()=>{});break}case"cs3d:getState":g({type:"cs3d:state",id:o.id,state:xd({item:u(),shareUrl:m(),state:r,lighting:i,viewmodel:l,view:f})});break}};return window.addEventListener("message",n),we({type:"cs3d:ready",version:dd,uco:1}),()=>window.removeEventListener("message",n)},[])}function Pd(t,e,n){const{lite:a,max:o}=n;b.useEffect(()=>{t&&a&&t.setQuality({resolution:1,antialias:!1,post:!0,adaptive:!1})},[t,a]),b.useEffect(()=>{t&&o&&t.setQuality({resolution:"auto",antialias:!0,post:!0,adaptive:!1})},[t,o]),b.useEffect(()=>{const s=e.current;if(!t||!s||typeof IntersectionObserver>"u")return;const r=new IntersectionObserver(([i])=>t.setPaused(!i.isIntersecting));return r.observe(s),()=>r.disconnect()},[t,e]),b.useEffect(()=>{const s=r=>{r.key==="Escape"&&we({type:"cs3d:key",key:"Escape"})};return window.addEventListener("keydown",s),()=>window.removeEventListener("keydown",s)},[])}function Md(t,e,n){const[a,o]=b.useState(null),[s,r]=b.useState(!1);return b.useLayoutEffect(()=>{!t||e!=="ready"||(o(t.snapshotCanvas()),r(!1))},n),b.useEffect(()=>{if(!a||e!=="ready")return;r(!0);const i=setTimeout(()=>{o(null),r(!1)},400);return()=>clearTimeout(i)},[a,e]),{frozen:a,thawing:s}}bl(Z);function Ed(){const[t]=ho(),[e]=b.useState(()=>pd(t)),n=b.useRef(null),a=b.useRef(null),o=b.useRef(e.options),{catalog:s,attachments:r,agents:i,error:l}=Zr(),f=rd(!1),c=nd(n,!e.lite),[u,m]=b.useState({...Re,map:e.options.map&&e.options.map!=="studio"?e.options.map:null}),[d,h]=b.useState({...po,leftHanded:!1}),[p,v]=b.useState({spin:!1,palmUp:!1,knifePose:e.options.knife_pose??"tilted",back:e.options.side==="back"}),[g,_]=b.useState(null),x=yd(f,{setLighting:m,setViewmodel:h,setView:v}),{target:P,setTarget:S,selection:w,error:E}=wd({initialTarget:e.target,initialStickers:e.stickers,pendingOptions:o,catalog:s,attachments:r,agents:i,state:f,applyOptions:x}),L=b.useMemo(()=>w??{kind:"sticker",id:""},[w]),T=w?c:null,{item:D,weapon:C,status:A,error:I}=fl(T,L,f);id(T,L,D,A,f,p),Yi(T,L,D,A,f.firstPerson,f.agent),Pd(c,a,e);const{frozen:M,thawing:R}=Md(c,A,[w,f.firstPerson,f.gloves,f.agent,f.loadout.weapon]),{weaponSeed:z,weaponFloat:X}=f.loadout;b.useEffect(()=>{w?.kind!=="agent"||!C||A!=="ready"||c?.setAgentWeapon(z,Je(C,X??et))},[c,w,C,A,z,X]),b.useEffect(()=>{c?.setLighting(u)},[c,u]),b.useEffect(()=>{c?.setViewmodel(d)},[c,d]);const U=b.useMemo(()=>L.kind==="skin"?s?.skins.find(Kn=>Kn.item===L.item&&Kn.kit===L.kit):void 0,[s,L]),te=vs(),ne=ld(L,D,U,r,s,te,i),me=ul({viewer:c,selection:L,state:f,heading:ne,item:D,skin:U,catalog:s,attachments:r,agents:i,db:te}),ae=()=>w?me().link.url:null,xe=()=>{w&&_(me())},Pe=bd(w,D,c,f);kd(w,A,I,l,Pe),Sd({viewer:c,state:f,lighting:u,viewmodel:d,view:p,applyOptions:x,info:Pe,shareUrl:ae,openShare:xe,pendingOptions:o,setTarget:S,setView:v});const Hn=E||I||l,fs=!Hn&&(!w||A==="loading");return y.jsxs("main",{ref:a,className:e.transparent?"relative h-dvh w-full overflow-hidden":"relative h-dvh w-full overflow-hidden bg-background",children:[!e.transparent&&!u.map&&y.jsx(Hi,{}),y.jsx("div",{ref:n,className:"absolute inset-0"}),M&&y.jsx(fd,{canvas:M,thawing:R}),e.ui&&y.jsx(ud,{loading:fs&&!!P,error:Hn}),y.jsx(qi,{share:g,onClose:()=>_(null)})]})}export{Ed as EmbedPage};
