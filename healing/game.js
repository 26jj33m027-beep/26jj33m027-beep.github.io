import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const $=id=>document.getElementById(id);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc8df);scene.fog=new THREE.Fog(0x9bc8df,65,245);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const hemi=new THREE.HemisphereLight(0xe4f6ff,0x6b8055,1.55);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1cf,3.2);sun.position.set(-55,85,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-100;sun.shadow.camera.right=100;sun.shadow.camera.top=100;sun.shadow.camera.bottom=-100;scene.add(sun);scene.add(sun.target);
const mat=(color,roughness=.88)=>new THREE.MeshStandardMaterial({color,roughness});
const grassMat=mat(0x80ad69),darkGrass=mat(0x6f9b5d),roadMat=mat(0x777d79),sidewalkMat=mat(0xc8c5ad),trunkMat=mat(0x76543c),leafMats=[mat(0x5e9565),mat(0x78a96b),mat(0x8eb978),mat(0x659d79)];
const ground=new THREE.Mesh(new THREE.PlaneGeometry(360,360),grassMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function box(parent,x,y,z,sx,sy,sz,material){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=10){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function road(x,z,w,d){const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),roadMat);r.rotation.x=-Math.PI/2;r.position.set(x,.025,z);r.receiveShadow=true;scene.add(r);const edge=new THREE.Mesh(new THREE.PlaneGeometry(w,d),sidewalkMat);edge.rotation.x=-Math.PI/2;edge.position.set(x,.018,z);edge.scale.set(1.13,1.13,1);scene.add(edge);scene.add(r)}
// Roads and sidewalks form a walkable small town grid.
road(0,0,16,330);road(0,0,330,14);road(-70,0,10,260);road(70,0,10,260);road(0,-70,260,10);road(0,70,260,10);
const laneMat=new THREE.MeshBasicMaterial({color:0xe9e0bd});
for(let z=-150;z<160;z+=12){const dash=box(scene,0,.045,z,.22,.02,4,laneMat);dash.castShadow=false}
for(let x=-150;x<160;x+=12){const dash=box(scene,x,.045,0,4,.02,.22,laneMat);dash.castShadow=false}
const wind=new THREE.Vector3(.8,0,.35);const grassBlades=[];
const bladeGeo=new THREE.ConeGeometry(.09,1.1,3);bladeGeo.translate(0,.52,0);
const bladeMat=new THREE.MeshStandardMaterial({color:0x659b56,roughness:1,side:THREE.DoubleSide});
const bladeCount=2100, bladeMesh=new THREE.InstancedMesh(bladeGeo,bladeMat,bladeCount);const dummy=new THREE.Object3D();
for(let i=0;i<bladeCount;i++){let x=(Math.random()-.5)*320,z=(Math.random()-.5)*320;if(Math.abs(x)<12||Math.abs(z)<12||Math.abs(x)<78&&Math.abs(z)<78) {i--;continue}dummy.position.set(x,.03,z);dummy.rotation.set(0,Math.random()*Math.PI,0);let s=.5+Math.random()*.8;dummy.scale.set(s,s,s);dummy.updateMatrix();bladeMesh.setMatrixAt(i,dummy.matrix)}scene.add(bladeMesh);
function makeTree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);cylinder(g,0,1.3,0,.28,.4,2.6,trunkMat,8);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25-i*.12,1),leafMats[Math.floor(Math.random()*leafMats.length)]);crown.position.set((Math.random()-.5)*.5,2.5+i*.62,(Math.random()-.5)*.5);crown.scale.set(1.05,.9,1);crown.castShadow=true;crown.receiveShadow=true;g.add(crown)}return g}
for(let i=0;i<280;i++){let x=(Math.random()-.5)*310,z=(Math.random()-.5)*310;if(Math.abs(x)<19||Math.abs(z)<19||Math.abs(x)<82&&Math.abs(z)<82)continue;makeTree(x,z,.7+Math.random()*.9)}
// Park lake and details
const lake=new THREE.Mesh(new THREE.CircleGeometry(19,64),new THREE.MeshPhysicalMaterial({color:0x6eb7c3,roughness:.2,metalness:.05,clearcoat:.8}));lake.rotation.x=-Math.PI/2;lake.position.set(-36,.07,-34);scene.add(lake);
for(let i=0;i<36;i++){let a=i/36*Math.PI*2;makeTree(-36+Math.cos(a)*24,-34+Math.sin(a)*24,.75)}
const benchMat=mat(0x916a49);function bench(x,z){box(scene,x,.6,z,2,.18,.65,benchMat);for(let dx of [-.7,.7])box(scene,x+dx,.32,z,.14,.65,.14,trunkMat);box(scene,x,1,z-.22,2,.75,.14,benchMat)}
bench(-12,-28);bench(-52,-24);bench(25,28);
// buildings: exterior and interior rooms are assembled in place, door trigger teleports to a simple furnished interior.
const buildings=[];
function makeBuilding(name,x,z,w,d,color,kind,sign){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const wall=mat(color),roof=mat(0x6b6257),trim=mat(0xf0e6ce),glass=new THREE.MeshStandardMaterial({color:0x9ed0d5,roughness:.2,metalness:.1});
box(g,0,2.4,0,w,4.8,d,wall);box(g,0,5.05,0,w+1,.45,d+1,roof);box(g,0,.18,d/2+.025,1.45,2.7,.12,mat(0x80583d));for(let side of [-1,1]){box(g,side*(w*.28),2.6,d/2+.07,1.5,1.5,.1,glass);box(g,side*(w*.28),1.8,d/2+.14,1.6,.12,.12,trim)}box(g,0,4.25,d/2+.1,Math.min(w*.65,5),.65,.12,trim);
const signMesh=box(g,0,3.75,d/2+.22,Math.min(w*.8,7),.55,.18,mat(0xf8f0d9));const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=96;const c=signCanvas.getContext('2d');c.fillStyle='#f8f0d9';c.fillRect(0,0,512,96);c.fillStyle='#446b54';c.font='bold 42px sans-serif';c.textAlign='center';c.fillText(sign,256,64);const tex=new THREE.CanvasTexture(signCanvas);signMesh.material=new THREE.MeshBasicMaterial({map:tex});
for(let dx of [-w/2,w/2])for(let dz of [-d/2,d/2])cylinder(g,dx,2.45,dz,.12,.12,4.9,trim,8);
const door=new THREE.Vector3(x,0,z+d/2+1.8);buildings.push({name,x,z,w,d,kind,door,inside:false,group:g});return g}
makeBuilding('별빛 초등학교',-38,23,24,17,0xe5c98f,'school','별빛 초등학교');makeBuilding('햇살 마트',37,24,21,16,0xd9a878,'market','햇살 마트');makeBuilding('구름 편의점',40,-22,13,12,0x9dc7a2,'convenience','구름 편의점');makeBuilding('느린 오후 카페',-38,-25,15,13,0xc9a4a0,'cafe','느린 오후');makeBuilding('마을 도서관',-78,28,18,14,0xb2c7bd,'library','마을 도서관');makeBuilding('따뜻한 집',78,30,14,13,0xd7b9a0,'home','따뜻한 집');makeBuilding('작은 꽃집',78,-30,14,12,0xb5c994,'flower','작은 꽃집');
// school playground and soccer pitch
const field=box(scene,0,.05,105,50,.08,34,mat(0x57965a));field.receiveShadow=true;const white=mat(0xf2f0dc);box(scene,0,.11,105,.18,.03,32,white);box(scene,0,.11,89,48,.03,.18,white);box(scene,0,.11,121,48,.03,.18,white);for(let x of [-24,24]){box(scene,x,.7,105,.4,1.4,.4,white);box(scene,x,.7,105,1.6,.12,7,white)}
// Street lamps
const lamps=[];for(let x=-100;x<=100;x+=25)for(let z of [-58,58]){cylinder(scene,x,2,z,.1,.13,4,mat(0x515d55),8);const light=new THREE.PointLight(0xffdfa3,0,18,2);light.position.set(x,4.1,z);scene.add(light);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.2,8,8),new THREE.MeshBasicMaterial({color:0xffe2a8}));bulb.position.copy(light.position);scene.add(bulb);lamps.push({light,bulb})}
const keys={};let yaw=0,pitch=.12,drag=false,last={x:0,y:0};const player=new THREE.Group();scene.add(player);player.position.set(0,0,0);
const skin=mat(0xf0c9a6),shirt=mat(0x6c9b83),pants=mat(0x465b69),hair=mat(0x49372e),shoe=mat(0xf0eadc);
function makePerson({hairColor=0x49372e,shirtColor=0x6c9b83,pantsColor=0x465b69,skinColor=0xf0c9a6,style=0,scale=1}={}){const g=new THREE.Group();g.scale.setScalar(scale);const sk=mat(skinColor),top=mat(shirtColor),leg=mat(pantsColor),ha=mat(hairColor),sh=mat(0xeee9db),dark=mat(0x333c3a);const torso=box(g,0,1.12,0,.62,.78,.34,top);cylinder(g,-.19,.52,0,.13,.13,.72,leg,8);cylinder(g,.19,.52,0,.13,.13,.72,leg,8);box(g,-.19,.13,.08,.25,.16,.42,sh);box(g,.19,.13,.08,.25,.16,.42,sh);cylinder(g,-.4,1.08,0,.1,.1,.7,sk,8).rotation.z=-.2;cylinder(g,.4,1.08,0,.1,.1,.7,sk,8).rotation.z=.2;const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),sk);head.position.y=1.78;head.castShadow=true;g.add(head);
const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.285,14,10,0,Math.PI*2,0,Math.PI*.57),ha);hairCap.position.y=1.84;g.add(hairCap);
if(style%4===0){const fringe=box(g,0,1.94,.22,.48,.17,.16,ha);fringe.rotation.z=.1}
if(style%4===1){for(let s of [-1,1]){const bun=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),ha);bun.position.set(s*.25,1.96,0);g.add(bun)}}
if(style%4===2){const pony=box(g,0,1.62,-.28,.18,.65,.18,ha);pony.rotation.x=-.2}
if(style%4===3){const curl=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),ha);curl.position.set(.2,1.78,.12);g.add(curl)}
for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),dark);eye.position.set(s*.09,1.8,.24);g.add(eye)}
g.userData={torso,head,style};g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
const avatar=makePerson({scale:1});player.add(avatar);
const npcData=[
['서윤','동네 산책가','오늘 햇살이 참 좋죠? 나무 그늘 아래 앉아 있으면 기분이 편안해져요.',0x3e2d27,0xe8a5a0,0x526477,0xf0c9a6,0,-17,-13],
['민재','마트 계산원','어서 오세요! 오늘은 딸기 우유가 새로 들어왔어요.',0x252a32,0x5d91a6,0x35465a,0xe4b995,2,30,16],
['하린','초등학교 선생님','아이들 웃음소리가 운동장에 가득하네요. 학교 구경하고 갈래요?',0x6d4837,0xc77f67,0x4d5269,0xf1c9aa,1,-31,13],
['도윤','축구 코치','공 한번 차볼래? 골대에 넣으면 작은 선물을 줄게!',0x191e24,0x8eb77c,0x344d3c,0xdba77f,3,10,97],
['나영','꽃집 주인','꽃은 물을 주고 기다려 주면 꼭 예쁘게 피어나요.',0xd6a65f,0x9c6b9c,0x555b6a,0xf4d0b3,1,70,-20],
['준호','버스 기사','마을 한 바퀴 천천히 돌아보는 것도 좋지. 급할 것 없어요.',0x4b352b,0x6683a4,0x39434b,0xc99470,2,-58,0],
['소희','카페 바리스타','따뜻한 코코아 한 잔 어때요? 창가 자리가 참 좋아요.',0x242027,0x9b7964,0x5b514c,0xf1c9ae,0,-32,-18],
['태오','도서관 사서','조용한 책 한 권이 가끔은 멋진 여행이 되기도 한답니다.',0x8b6546,0x6e8e9c,0x414b59,0xe0b58f,3,-72,25],
['유리','학생','수업 끝나면 친구들이랑 운동장에서 놀 거예요!',0x332a27,0xe2c16e,0x596b9b,0xf3c8aa,2,-45,35],
['건우','정원사','풀잎이 바람에 흔들리는 소리 들어봤어요? 참 좋아요.',0x6a4934,0x7b9b63,0x52634a,0xd9a27d,0,55,55],
['채원','사진작가','저녁 노을이 예쁜 곳을 알고 있어요. 공원 호숫가에 가보세요.',0x211e29,0x8a8dc0,0x4e5267,0xf0c5aa,1,-28,-56],
['시온','택배 기사','오늘도 마을 구석구석 배달 중이에요. 좋은 하루 보내세요!',0x4d392c,0xd4a16d,0x43505b,0xd8a27f,3,84,5],
['예린','아이스크림 가게 직원','더운 날엔 바닐라 아이스크림이 최고예요!',0xb8894c,0xe7a4b7,0x627e87,0xf3d0b5,1,53,-50],
['현우','낚시하는 주민','호수는 아침에 물결이 잔잔해서 낚시하기 좋아요.',0x302d2b,0x799baf,0x46505b,0xd9ad8c,2,-48,-43],
['다은','동물 돌봄이','공원에 작은 새들이 자주 찾아와요. 조용히 다가가 보세요.',0x5a392f,0x9dba91,0x6d6877,0xf1c5ad,0,18,-45],
['지후','자전거 수리공','자전거도 좋지만 오늘은 천천히 걸어보는 건 어때요?',0x262b35,0x638a7e,0x3d4a50,0xd6a17c,3,90,40],
['수빈','빵집 주인','갓 구운 빵 냄새가 골목까지 퍼졌죠? 하나 가져가세요.',0xb77d50,0xf0c58c,0x735a48,0xf2cbb0,1,-87,-35],
['은찬','우체부','편지는 마음을 전하는 작은 선물 같아요.',0x4c382d,0x7e9cb8,0x4d5968,0xd8a37e,2,0,-82],
['라희','학생','운동장에서 축구할 친구를 찾고 있어요!',0x30242a,0x8f9fcf,0x4c5982,0xf4c9b2,0,31,82]
];
const npcs=[];npcData.forEach((d,i)=>{const g=makePerson({hairColor:d[3],shirtColor:d[4],pantsColor:d[5],skinColor:d[6],style:d[7],scale:.94});g.position.set(d[8],0,d[9]);scene.add(g);npcs.push({name:d[0],job:d[1],line:d[2],g,home:g.position.clone(),phase:Math.random()*6.28,speed:.25+Math.random()*.35,index:i,task:i===3||i===17?'soccer':i===1?'cashier':i===6?'cafe':i===7?'library':'chat'})});
// A few moving background townspeople, unique palettes and silhouettes.
for(let i=0;i<10;i++){const g=makePerson({hairColor:[0x28242b,0x8a6346,0x3b2c26,0xc1a071][i%4],shirtColor:[0x829f88,0x9b829b,0xd3aa77,0x6e8fa1][i%4],pantsColor:0x4b5860,style:(i+2)%4,scale:.82});g.position.set((Math.random()-.5)*120,0,(Math.random()-.5)*120);if(Math.abs(g.position.x)<15&&Math.abs(g.position.z)<15)g.position.x+=35;npcs.push({name:['산책하는 주민','동네 학생','자전거 타는 주민','강아지 산책 중'][i%4],job:'마을 주민',line:'안녕하세요! 오늘도 좋은 하루 보내세요.',g,home:g.position.clone(),phase:Math.random()*6.28,speed:.2+Math.random()*.3,index:20+i,task:'chat'})}
// dogs and birds as ambience
for(let i=0;i<5;i++){const dog=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.36,12,10),mat([0xb98b5c,0xe4d5b5,0x5b5045][i%3]));body.scale.set(1.3,.75,.75);body.position.y=.42;dog.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),body.material);head.position.set(0,.68,.36);dog.add(head);dog.position.set(-50+i*22,0,48+Math.sin(i)*12);scene.add(dog)}
const products=[['🍜','김치 컵라면',120],['🍜','치즈 컵라면',130],['🍜','매콤 해물 컵라면',150],['🍦','바닐라 아이스크림',100],['🍦','초코 아이스크림',120],['🍬','과일 젤리',80],['🍇','포도 젤리',90],['🥤','딸기 우유',110],['🥤','초코 우유',110],['🧃','오렌지 주스',130],['🍪','초코 쿠키',150],['🍞','소보로 빵',100],['🍫','밀크 초콜릿',140],['🍙','참치 삼각김밥',130]];
let money=5000,bag=[],cart={},dayMinutes=8*60,weather='맑음',weatherTimer=0,inside=null,carMode=false,car=null, soccer=false,score=0,toastTimer=0,dayStart=performance.now();
function fmt(n){return '₩'+n.toLocaleString('ko-KR')}
function showToast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function updateWallet(){$('money').textContent=money.toLocaleString('ko-KR')}
setInterval(()=>{money+=1000;updateWallet();showToast('용돈이 들어왔어요! +₩1,000 🌼')},60000);
function openDialog(npc,extra){$('dialogRole').textContent=npc.job;$('dialogName').textContent=npc.name+' 님';$('dialogText').textContent=extra||npc.line;const a=$('dialogActions');a.innerHTML='';const add=(label,fn,secondary=false)=>{let b=document.createElement('button');b.textContent=label;if(secondary)b.className='secondary';b.onclick=fn;a.append(b)};
add('이야기 나누기',()=>{$('dialogText').textContent=npc.line;});
if(npc.task==='soccer')add('⚽ 축구 미니게임',()=>{soccer=true;score=0;$('dialogText').textContent='공을 향해 다가가 E 키를 눌러 슛을 해봐! 3골을 넣으면 성공이야. ('+score+'/3)';$('dialogActions').innerHTML='';add('그만하기',()=>{soccer=false;closeModal('dialog')},true);});
if(npc.task==='cashier')add('마트 구경하기',()=>openShop());
if(npc.task==='cafe')add('따뜻한 코코아 마시기',()=>{if(money>=180){money-=180;updateWallet();bag.push('따뜻한 코코아');showToast('코코아를 마셨어요 ☕')}else showToast('용돈이 조금 부족해요.')});
if(npc.task==='library')add('책 읽기',()=>{showToast('조용히 책을 읽으며 마음을 쉬어가요 📚');});
if(npc.index===0)add('산책 퀘스트 받기',()=>{showToast('퀘스트: 호수와 학교, 마트를 둘러보세요!');$('questText').textContent='호수와 학교, 마트를 천천히 둘러보세요.';$('questProgress').style.width='35%';});
add('다음에 또 만나요',()=>closeModal('dialog'),true)}
function closeModal(id){$(id).classList.add('hidden')}
$('closeDialog').onclick=()=>$('dialog').classList.add('hidden');$('closeShop').onclick=()=>$('shop').classList.add('hidden');$('closeInventory').onclick=()=>$('inventory').classList.add('hidden');$('closeMap').onclick=()=>$('mapModal').classList.add('hidden');
function openShop(){cart={};renderShop();$('shop').classList.remove('hidden')}
function renderShop(){const el=$('products');el.innerHTML='';products.forEach((p,i)=>{const row=document.createElement('div');row.className='product';row.innerHTML='<span class="product-emoji">'+p[0]+'</span><div><strong>'+p[1]+'</strong><small>'+fmt(p[2])+'</small></div><button>담기</button>';row.querySelector('button').onclick=()=>{cart[i]=(cart[i]||0)+1;renderShop()};if(cart[i])row.querySelector('button').textContent='+'+cart[i]+'개';el.append(row)});$('total').textContent=fmt(Object.entries(cart).reduce((s,[i,n])=>s+products[i][2]*n,0))}
$('checkout').onclick=()=>{let total=Object.entries(cart).reduce((s,[i,n])=>s+products[i][2]*n,0);if(!total){showToast('먼저 상품을 골라주세요.');return}if(total>money){showToast('용돈이 부족해요!');return}money-=total;Object.entries(cart).forEach(([i,n])=>{for(let k=0;k<n;k++)bag.push(products[i][1])});updateWallet();$('shop').classList.add('hidden');showToast('결제가 완료됐어요. 장바구니에 담았어요! 🛍️')};
function openBag(){$('bagItems').innerHTML=bag.length?bag.map(x=>'<div>🎁 '+x+'</div>').join(''):'<p>가방이 비어 있어요. 마트에 들러볼까요?</p>';$('inventory').classList.remove('hidden')}
$('bagButton').onclick=openBag;$('closeInventory').onclick=()=>$('inventory').classList.add('hidden');$('mapButton').onclick=()=>$('mapModal').classList.remove('hidden');$('closeMap').onclick=()=>$('mapModal').classList.add('hidden');
$('sitButton').onclick=()=>{showToast('잠시 앉아 바람 소리를 들어봐요. 🌿');};
function buildCar(){const g=new THREE.Group();const body=mat(0x8db8a0),windowM=mat(0x9ccbd0),wheel=mat(0x33383a);box(g,0,.7,0,2.2,.65,4.1,body);box(g,0,1.25,-.2,1.75,.75,2.1,body);box(g,0,1.35,.88,1.6,.48,.05,windowM);box(g,0,1.35,-1.25,1.6,.48,.05,windowM);for(let x of [-1,1])for(let z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.2,16),wheel);w.rotation.z=Math.PI/2;w.position.set(x,.4,z);g.add(w)}return g}
car=buildCar();car.position.set(7,0,7);scene.add(car);
function closest(){let best=6,result=null;for(const n of npcs){let d=player.position.distanceTo(n.g.position);if(d<best){best=d;result={type:'npc',data:n,d}}}for(const b of buildings){let d=player.position.distanceTo(b.door);if(d<best){best=d;result={type:'building',data:b,d}}}if(car){let d=player.position.distanceTo(car.position);if(d<best){best=d;result={type:'car',data:car,d}}}return result}
function enterBuilding(b){inside=b;player.position.set(b.x,0,b.z);player.visible=false;camera.position.set(b.x,7,b.z+12);camera.lookAt(b.x,1,b.z);$('location').textContent=b.name+' 내부';showToast('건물 안으로 들어왔어요. E 키로 밖으로 나갈 수 있어요.');}
function leaveBuilding(){if(!inside)return;player.visible=true;player.position.set(inside.x,0,inside.z+inside.d/2+4);inside=null;$('location').textContent='햇살 마을';}
function interact(){if(inside){leaveBuilding();return}const near=closest();if(soccer){score++;$('dialogText').textContent='멋진 슛! ('+score+'/3)';if(score>=3){soccer=false;money+=500;updateWallet();$('dialogText').textContent='3골 성공! 작은 선물로 ₩500을 받았어.';showToast('축구 미니게임 성공! +₩500 ⚽')}return}if(!near){showToast('주변에 상호작용할 대상이 없어요.');return}if(near.type==='npc'){openDialog(near.data);return}if(near.type==='building'){if(near.data.kind==='market'||near.data.kind==='convenience'){enterBuilding(near.data);openShop()}else{enterBuilding(near.data);showToast(near.data.name+' 안을 둘러보세요. E 키로 나가기')}return}if(near.type==='car'){carMode=!carMode;showToast(carMode?'자동차에 탔어요! WASD로 운전하세요.':'자동차에서 내렸어요.');}}
function keyDown(e){keys[e.code]=true;if(e.code==='KeyE'&&!e.repeat)interact();if(e.code==='KeyF'&&!e.repeat){if(inside)return;let d=player.position.distanceTo(car.position);if(d<6){carMode=!carMode;showToast(carMode?'자동차에 탔어요!':'자동차에서 내렸어요.')}}if(e.code==='Tab'){e.preventDefault();openBag()}if(e.code==='Escape'){['dialog','shop','inventory','mapModal'].forEach(id=>$(id).classList.add('hidden'))}}
addEventListener('keydown',keyDown);addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===2||e.button===0){drag=true;last={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});renderer.domElement.addEventListener('pointermove',e=>{if(drag){yaw-=(e.clientX-last.x)*.004;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-last.y)*.003,-.35,.65);last={x:e.clientX,y:e.clientY}}});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
function updateTime(dt){dayMinutes=(dayMinutes+dt*2.4)%1440;const h=Math.floor(dayMinutes/60),m=Math.floor(dayMinutes%60);$('clock').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');let phase=h>=6&&h<17?'낮':h>=17&&h<20?'저녁':'밤';$('period').textContent=phase==='낮'?'햇살 가득한 낮':phase==='저녁'?'노을 지는 저녁':'고요한 밤';let t=phase==='낮'?1:phase==='저녁'?.48:.12;let sky=phase==='낮'?new THREE.Color(0x9bc8df):phase==='저녁'?new THREE.Color(0xe79a78):new THREE.Color(0x101a35);let fog=phase==='낮'?new THREE.Color(0x9bc8df):phase==='저녁'?new THREE.Color(0xc47c70):new THREE.Color(0x101a35);scene.background.copy(sky);scene.fog.color.copy(fog);hemi.intensity=phase==='낮'?1.55:phase==='저녁'?.7:.22;sun.intensity=phase==='낮'?3.2:phase==='저녁'?1.15:.08;sun.color.set(phase==='저녁'?0xff9862:0xfff1cf);let angle=(h-6)/12*Math.PI;sun.position.set(Math.cos(angle)*90,Math.sin(angle)*100+4,35);sun.target.position.set(0,0,0);lamps.forEach(l=>{l.light.intensity=phase==='밤'?2.1:phase==='저녁'?.45:0;l.bulb.material.color.set(phase==='밤'?0xffd994:0x6b7066)});$('weatherIcon').textContent=weather==='비'?'🌧️':weather==='흐림'?'☁️':weather==='눈'?'❄️':'☀️';$('weather').textContent=weather;$('temperature').textContent=weather==='눈'?'2°C':weather==='비'?'17°C':'22°C';}
const rainGeo=new THREE.BufferGeometry(),rainCount=weather==='비'?900:0;const rainPositions=new Float32Array(900*3);for(let i=0;i<900;i++){rainPositions[i*3]=(Math.random()-.5)*90;rainPositions[i*3+1]=Math.random()*35;rainPositions[i*3+2]=(Math.random()-.5)*90}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xd5e9f4,size:.12,transparent:true,opacity:.6}));scene.add(rain);
function updateWeather(dt){weatherTimer+=dt;if(weatherTimer>100){weatherTimer=0;weather=['맑음','맑음','흐림','비','맑음','눈'][Math.floor(Math.random()*6)];showToast('날씨가 '+weather+'(으)로 바뀌었어요.');}}
const clock=new THREE.Clock();let elapsed=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;updateTime(dt);updateWeather(dt);
const move=new THREE.Vector3((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));let speed=keys.ShiftLeft?10:5.2;
if(carMode){if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);car.position.addScaledVector(move,dt*speed*2.6);car.rotation.y=Math.atan2(move.x,move.z)}player.position.copy(car.position);player.visible=false}else if(!inside&&move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(move,dt*speed);avatar.rotation.y=Math.sin(elapsed*12)*.05;player.rotation.y=Math.atan2(move.x,move.z)}
player.position.x=THREE.MathUtils.clamp(player.position.x,-155,155);player.position.z=THREE.MathUtils.clamp(player.position.z,-155,155);
npcs.forEach(n=>{n.phase+=dt*n.speed;let tx=n.home.x+Math.sin(n.phase)*3.2,tz=n.home.z+Math.cos(n.phase*.8)*3.2;if(n.task==='soccer'&&Math.random()<dt*.03){tx+=Math.random()*8-4;tz+=Math.random()*8-4}n.g.position.x=THREE.MathUtils.lerp(n.g.position.x,tx,dt*.4);n.g.position.z=THREE.MathUtils.lerp(n.g.position.z,tz,dt*.4);n.g.rotation.y=Math.atan2(Math.cos(n.phase),-Math.sin(n.phase));});
const pos=bladeMesh.geometry; // subtle wind motion through per-frame instance sway
for(let i=0;i<bladeCount;i+=3){bladeMesh.getMatrixAt(i,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);dummy.rotation.y+=Math.sin(elapsed*1.5+i)*.0025;dummy.updateMatrix();bladeMesh.setMatrixAt(i,dummy.matrix)}bladeMesh.instanceMatrix.needsUpdate=true;
if(weather==='비'){const p=rain.geometry.attributes.position;for(let i=0;i<p.count;i++){p.array[i*3+1]-=dt*19;if(p.array[i*3+1]<0)p.array[i*3+1]=30}p.needsUpdate=true;rain.visible=true}else rain.visible=false;
if(!inside){let target=carMode?car.position:player.position;let look=target.clone().add(new THREE.Vector3(0,1.5,0));let off=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch)*10,Math.sin(pitch)*10+4,Math.cos(yaw)*Math.cos(pitch)*10);camera.position.lerp(look.clone().add(off),.12);camera.lookAt(look)}
const near=inside?{type:'inside'}:closest();$('interaction').classList.toggle('visible',!!near);$('interaction').textContent=inside?'E 키를 눌러 밖으로 나가기':near?.type==='npc'?'E  '+near.data.name+'와(과) 대화하기':near?.type==='building'?'E  '+near.data.name+' 들어가기':near?.type==='car'?'F  자동차 타기':'';
$('mapDot').style.transform='translate('+player.position.x*.22+'px,'+player.position.z*.18+'px)';$('location').textContent=inside?inside.name+' 내부':Math.hypot(player.position.x,player.position.z)>100?'마을 외곽 산책길':player.position.z>75?'푸른 잔디 운동장':player.position.x< -15&&player.position.z<0?'바람 공원 근처':'햇살 마을';renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
for(let i=0;i<10;i++)$('loadBar').style.width=(i+1)*10+'%';
setTimeout(()=>{$('loading').classList.add('done');setTimeout(()=>$('loading').remove(),800)},1100);
camera.position.set(0,7,12);camera.lookAt(0,1,0);animate();
