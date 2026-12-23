/* 움직이는 사람 그림. 각도: 0 아래, 90 오른쪽, 180 위 */
(function(){
const R=Math.PI/180,sin=a=>Math.sin(a*R),cos=a=>Math.cos(a*R);
const FB={side:0,x:0,tor:0,hd:0,la0:-16,la1:-8,ra0:16,ra1:8,ll0:-7,ll1:-3,rl0:7,rl1:3,air:0,rk:0};
const SB={side:1,x:0,tor:4,hd:0,la0:-14,la1:12,ra0:12,ra1:34,ll0:-5,ll1:-8,rl0:7,rl1:2,air:0,rk:0};
const F=o=>({...FB,...o}),S=o=>({...SB,...o});
const lerp=(a,b,t)=>a+(b-a)*t;
const sq=[S({}),S({tor:38,ra0:85,ra1:95,la0:80,la1:92,ll0:82,ll1:-22,rl0:86,rl1:-18})];
const runF=[S({tor:12,rl0:58,rl1:5,ll0:-28,ll1:-62,ra0:-48,ra1:20,la0:42,la1:120,air:3}),S({tor:12,rl0:12,rl1:-6,ll0:12,ll1:-98,ra0:0,ra1:70,la0:4,la1:80}),
S({tor:12,ll0:58,ll1:5,rl0:-28,rl1:-62,la0:-48,la1:20,ra0:42,ra1:120,air:3}),S({tor:12,ll0:12,ll1:-6,rl0:12,rl1:-98,la0:0,la1:70,ra0:4,ra1:80})];
const wk=[S({rl0:24,rl1:12,ll0:-16,ll1:-30,ra0:-24,ra1:0,la0:24,la1:45}),S({rl0:4,rl1:0,ll0:10,ll1:-38}),S({ll0:24,ll1:12,rl0:-16,rl1:-30,la0:-24,la1:0,ra0:24,ra1:45}),S({ll0:4,ll1:0,rl0:10,rl1:-38})];
const pl={tor:63,ll0:-63,ll1:-63,rl0:-61,rl1:-61,la0:2,la1:2,ra0:0,ra1:0},pd={tor:80,ll0:-80,ll1:-80,rl0:-79,rl1:-79,la0:-62,la1:62,ra0:-65,ra1:65};
const arc=(a,b,h,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-h*4*t*(1-t)];
const ball=(x,y,r,c)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||6}" fill="${c||'#e3f35b'}" stroke="#14231d" stroke-width="1.6"/>`;
const shut=(x,y,a)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a||0})"><path d="M-4 -2L-8 -15Q0 -19 8 -15L4 -2Z" fill="#fff" stroke="#14231d" stroke-width="1.5" stroke-linejoin="round"/><path d="M0 -3V-16M-2 -3L-4.500 -15M2 -3L4.500 -15" stroke="#9aa8a1" stroke-width="1"/><path d="M-4.600 -2A4.600 4.600 0 0 0 4.600 -2Z" fill="#ff6b3d" stroke="#14231d" stroke-width="1.5"/></g>`;
const A={
idle:{d:2600,f:[F({}),F({la0:-19,la1:-14,ra0:19,ra1:14,air:0,hd:2})]},
wave:{d:900,f:[F({ra0:130,ra1:160}),F({ra0:130,ra1:200})]},
march:{d:1500,f:[S({rl0:68,rl1:-4,la0:58,la1:98,ra0:52,ra1:92}),S({la0:-12,la1:30,ra0:5,ra1:45}),S({ll0:68,ll1:-4,la0:58,la1:98,ra0:52,ra1:92}),S({la0:-12,la1:30,ra0:5,ra1:45})],fx:(t,j)=>{const k=(t*2)%1;return k<.12||k>.9?`<path d="M${j.rh[0]+10} ${j.rh[1]-10}l7-6M${j.rh[0]+13} ${j.rh[1]}h9M${j.rh[0]+10} ${j.rh[1]+10}l7 6" stroke="#ff6b3d" stroke-width="3" stroke-linecap="round"/>`:''}},
oneleg:{d:2600,f:[F({rl0:42,rl1:-28,la0:-82,la1:-90,ra0:82,ra1:90,tor:-2}),F({rl0:42,rl1:-24,la0:-94,la1:-100,ra0:72,ra1:78,tor:3})]},
linewalk:{d:2600,f:wk.map(o=>({...o,la0:-60,la1:-70,ra0:62,ra1:72})),bg:'<path d="M20 180H180" stroke="#ff6b3d" stroke-width="4"/>'},
elbow:{d:2000,f:[F({ll0:34,ll1:-26,ra0:-8,ra1:-160,la0:-70,la1:170,tor:-8}),F({la0:-60,la1:-175,ra0:60,ra1:175}),F({rl0:-34,rl1:26,la0:8,la1:160,ra0:70,ra1:-170,tor:8}),F({la0:-60,la1:-175,ra0:60,ra1:175})]},
sock:{d:1800,f:[F({la0:-25,la1:-70,ra0:25,ra1:88}),F({la0:-25,la1:-88,ra0:25,ra1:70})],fx:(t,j)=>{const k=t<.5?t*2:(t-.5)*2,[x,y]=t<.5?arc(j.rh,j.lh,70,k):arc(j.lh,j.rh,70,k);return ball(x,y-7,7,'#ff6b3d')}},
sock1:{d:1800,f:[F({la0:-25,la1:-70,ra0:25,ra1:88,rl0:40,rl1:-28}),F({la0:-25,la1:-88,ra0:25,ra1:70,rl0:40,rl1:-26})],fx:(t,j)=>A.sock.fx(t,j)},
sock2:{d:1600,f:[F({la0:-25,la1:-70,ra0:25,ra1:88}),F({la0:-25,la1:-88,ra0:25,ra1:70})],fx:(t,j)=>{const p=arc(j.rh,j.lh,78,t),q=arc(j.lh,j.rh,60,(t+.5)%1);return ball(p[0],p[1]-7,7,'#ff6b3d')+ball(q[0],q[1]-7,7)}},
follow:{d:2800,f:[F({x:-16}),F({x:6,ll0:-26,ll1:-14,rl0:26,rl1:14,la0:-70,la1:-80,ra0:70,ra1:80}),F({x:16}),F({x:16,la0:-150,la1:165,ra0:150,ra1:-165,air:4})]},
warm:{d:1400,lin:1,f:[F({la0:-10,la1:-10,ra0:10,ra1:10}),F({la0:-100,la1:-100,ra0:100,ra1:100,rl0:20,rl1:-14}),F({la0:-190,la1:-190,ra0:190,ra1:190}),F({la0:-280,la1:-280,ra0:280,ra1:280,ll0:-20,ll1:14}),F({la0:-370,la1:-370,ra0:370,ra1:370})],once:1},
rbal:{d:2600,rk:1,f:[F({rl0:42,rl1:-28,la0:-82,la1:-90,ra0:70,ra1:100,rk:165,tor:-2}),F({rl0:42,rl1:-24,la0:-94,la1:-100,ra0:62,ra1:92,rk:158,tor:3})]},
rcarry:{d:2200,rk:1,f:wk.map(o=>({...o,ra0:40,ra1:88,rk:90})),fx:(t,j)=>shut(j.rt[0],j.rt[1]-3,0)},
shuttle:{d:1100,rk:1,f:[S({ra0:38,ra1:84,rk:88,tor:2}),S({ra0:44,ra1:98,rk:92,tor:2}),S({ra0:38,ra1:84,rk:88,tor:2})],once:1,fx:(t,j)=>{const k=(t+.5)%1;return shut(j.rt[0],j.rt[1]-6-62*4*k*(1-k),180*Math.sin(Math.PI*k)>90?180:0)}},
sidestep:{d:2000,rk:1,f:[F({x:-24,ll0:-20,ll1:-4,rl0:12,rl1:-6,ra0:50,ra1:110,rk:140,la0:-40,la1:-90}),F({x:0,ll0:-34,ll1:0,rl0:34,rl1:0,ra0:50,ra1:110,rk:140,la0:-40,la1:-90}),F({x:24,ll0:-12,ll1:6,rl0:20,rl1:4,ra0:50,ra1:110,rk:140,la0:-40,la1:-90}),F({x:0,ll0:-34,ll1:0,rl0:34,rl1:0,ra0:50,ra1:110,rk:140,la0:-40,la1:-90})]},
swing:{d:1900,rk:1,f:[S({ra0:-120,ra1:-190,rk:-230,la0:110,la1:130,tor:-8,ll0:-18,ll1:-20,rl0:18,rl1:6}),S({ra0:-190,ra1:-185,rk:-190,la0:40,la1:60,tor:6,ll0:-18,ll1:-20,rl0:18,rl1:6}),S({ra0:-300,ra1:-315,rk:-300,la0:-20,la1:10,tor:16,ll0:-22,ll1:-30,rl0:26,rl1:2}),S({ra0:-300,ra1:-315,rk:-300,la0:-20,la1:10,tor:16,ll0:-22,ll1:-30,rl0:26,rl1:2})]},
rally:{d:1700,rk:1,f:[S({ra0:40,ra1:80,rk:60,la0:30,la1:60,ll0:-14,ll1:-24,rl0:24,rl1:0,x:-26}),S({ra0:62,ra1:92,rk:115,la0:10,la1:40,ll0:-20,ll1:-28,rl0:34,rl1:0,x:-20}),S({ra0:85,ra1:120,rk:160,la0:-10,la1:20,ll0:-20,ll1:-28,rl0:34,rl1:0,x:-20})],fx:(t,j)=>t<.42?(p=>shut(p[0],p[1],120))(arc([196,40],[128,96],16,t/.42)):(p=>shut(p[0],p[1],-60))(arc([128,96],[205,20],16,(t-.42)/.58))},
rope:{d:760,f:[F({la0:-26,la1:-72,ra0:26,ra1:72,air:0,ll0:-3,ll1:2,rl0:3,rl1:-2}),F({la0:-26,la1:-76,ra0:26,ra1:76,air:13,ll0:-2,ll1:1,rl0:2,rl1:-1})],fx:(t,j)=>{const c=Math.cos(2*Math.PI*(t-.5)),y=j.hip[1]-6+c*(c>0?142:225);return `<path d="M${j.lh[0]} ${j.lh[1]}C${j.lh[0]-34} ${y} ${j.rh[0]+34} ${y} ${j.rh[0]} ${j.rh[1]}" fill="none" stroke="#ff6b3d" stroke-width="3.400" stroke-linecap="round"/>`}},
run:{d:760,f:runF},walk:{d:1500,f:wk},hike:{d:1900,f:wk.map(o=>({...o,tor:10})),bg:'<path d="M14 180H186L150 150 118 180" fill="#b9d3c0"/>'},
squat:{d:2600,f:sq},
kpush:{d:2400,f:[S({tor:52,ll0:-52,ll1:-125,rl0:-50,rl1:-122,la0:2,la1:2,ra0:0,ra1:0,x:-8}),S({tor:75,ll0:-75,ll1:-125,rl0:-73,rl1:-122,la0:-60,la1:62,ra0:-63,ra1:65,x:-8})]},
push:{d:2200,f:[S({...pl,x:-2}),S({...pd,x:-2})]},
plank:{d:3000,f:[S({tor:77,ll0:-77,ll1:-77,rl0:-75,rl1:-75,la0:2,la1:90,ra0:0,ra1:88}),S({tor:76,ll0:-76,ll1:-76,rl0:-74,rl1:-74,la0:2,la1:90,ra0:0,ra1:88})]},
hang:{d:2600,pin:26,f:[F({la0:-172,la1:-180,ra0:172,ra1:180,ll0:-6,ll1:-2,rl0:6,rl1:2,x:-3}),F({la0:-174,la1:-182,ra0:170,ra1:178,ll0:0,ll1:4,rl0:12,rl1:8,x:3})],bg:'<path d="M30 24H170" stroke="#14231d" stroke-width="7" stroke-linecap="round"/><path d="M36 24V182M164 24V182" stroke="#8fa39a" stroke-width="5"/>'},
lunge:{d:2600,f:[S({}),S({tor:2,rl0:84,rl1:0,ll0:-14,ll1:-82,ra0:10,ra1:70,la0:-10,la1:50}),S({}),S({tor:2,ll0:84,ll1:0,rl0:-14,rl1:-82,la0:10,la1:70,ra0:-10,ra1:50})]},
burpee:{d:3600,f:[S({}),S({tor:62,ra0:20,ra1:10,la0:20,la1:10,ll0:98,ll1:-38,rl0:100,rl1:-36}),S({...pl}),S({tor:62,ra0:20,ra1:10,la0:20,la1:10,ll0:98,ll1:-38,rl0:100,rl1:-36}),S({air:20,ra0:170,ra1:176,la0:165,la1:172})]},
wall:{d:1500,f:[S({x:-34,ra0:20,ra1:95,la0:40,la1:80}),S({x:-34,ra0:68,ra1:112,la0:40,la1:80}),S({x:-34,ra0:24,ra1:92,la0:50,la1:88})],bg:'<rect x="176" y="20" width="14" height="162" rx="2" fill="#8fa39a"/>',fx:(t,j)=>{const p=t<.5?arc([j.sh[0]+40,j.sh[1]-4],[170,74],8,t*2):arc([170,74],[j.sh[0]+42,j.sh[1]+16],6,(t-.5)*2);return ball(p[0],p[1])}},
ladder:{d:1300,f:runF.map(o=>({...o,tor:6,air:0})),bg:'<path d="M12 188H188M24 176H176M30 176L18 188M66 176L58 188M100 176V188M134 176L142 188M170 176L182 188" stroke="#ff6b3d" stroke-width="3.500" fill="none"/>'},
hop:{d:1200,f:[F({x:-20,ll0:-12,ll1:8,rl0:14,rl1:-8,la0:-40,la1:-80,ra0:40,ra1:80}),F({x:0,air:16,ll0:-4,ll1:-2,rl0:4,rl1:2,la0:-60,la1:-110,ra0:60,ra1:110}),F({x:20,ll0:-14,ll1:8,rl0:12,rl1:-8,la0:-40,la1:-80,ra0:40,ra1:80}),F({x:0,air:16,ll0:-4,ll1:-2,rl0:4,rl1:2,la0:-60,la1:-110,ra0:60,ra1:110})],bg:'<path d="M100 172L100 190" stroke="#ff6b3d" stroke-width="4"/>'},
jack:{d:1800,f:[F({}),F({la0:-150,la1:-170,ra0:150,ra1:170,ll0:-26,ll1:-22,rl0:26,rl1:22})]},
cross:{d:1700,f:[S({rl0:26,rl1:12,ll0:-18,ll1:-30,ra0:60,ra1:90,la0:58,la1:94}),S({la0:-20,la1:20,ra0:30,ra1:60}),S({ll0:26,ll1:12,rl0:-18,rl1:-30,ra0:60,ra1:90,la0:58,la1:94}),S({la0:-20,la1:20,ra0:30,ra1:60})]},
turn:{d:2400,f:[F({x:-22,ll0:-30,ll1:-6,rl0:18,rl1:0,la0:-60,la1:-95,ra0:20,ra1:60}),F({x:0}),F({x:22,rl0:30,rl1:6,ll0:-18,ll1:0,ra0:60,ra1:95,la0:-20,la1:-60}),F({x:0})]},
throw:{d:2000,f:[S({x:-26,ra0:-100,ra1:-150,la0:80,la1:90,tor:-10,rl0:24,rl1:6,ll0:-14,ll1:-16}),S({x:-22,ra0:-200,ra1:-215,la0:30,la1:60,tor:8,rl0:34,rl1:0,ll0:-24,ll1:-34}),S({x:-20,ra0:-310,ra1:-330,la0:-20,la1:20,tor:24,rl0:36,rl1:0,ll0:-30,ll1:-50}),S({x:-20,ra0:-310,ra1:-330,la0:-20,la1:20,tor:24,rl0:36,rl1:0,ll0:-30,ll1:-50})],fx:(t,j)=>t<.27?ball(j.rh[0],j.rh[1],6,'#fff'):t<.75?ball(lerp(118,215,(t-.27)/.4),lerp(52,66,(t-.27)/.4),6,'#fff'):''},
bat:{d:2200,rk:2,f:[S({x:-14,ra0:-60,ra1:-130,la0:30,la1:-160,rk:-205,ll0:-16,ll1:-10,rl0:18,rl1:6,tor:-6}),S({x:-10,ra0:50,ra1:85,la0:70,la1:86,rk:80,ll0:-24,ll1:-20,rl0:26,rl1:4,tor:2}),S({x:-10,ra0:120,ra1:200,la0:110,la1:190,rk:225,ll0:-26,ll1:-30,rl0:26,rl1:4,tor:-4}),S({x:-10,ra0:120,ra1:200,la0:110,la1:190,rk:225,ll0:-26,ll1:-30,rl0:26,rl1:4,tor:-4})],fx:(t)=>t<.25?ball(lerp(205,150,t/.25),92,6,'#fff'):t<.7?ball(lerp(150,215,(t-.25)/.4),lerp(92,10,(t-.25)/.4),6,'#fff'):''},
swim:{d:1500,hy:112,lin:1,once:1,f:[S({tor:84,ra0:90,ra1:90,la0:-90,la1:-90,ll0:-80,ll1:-88,rl0:-98,rl1:-94}),S({tor:86,ra0:-30,ra1:-20,la0:-210,la1:-200,ll0:-98,ll1:-94,rl0:-80,rl1:-88}),S({tor:84,ra0:-90,ra1:-90,la0:-270,la1:-270,ll0:-80,ll1:-88,rl0:-98,rl1:-94}),S({tor:86,ra0:-210,ra1:-200,la0:-390,la1:-380,ll0:-98,ll1:-94,rl0:-80,rl1:-88}),S({tor:84,ra0:-270,ra1:-270,la0:-450,la1:-450,ll0:-80,ll1:-88,rl0:-98,rl1:-94})],fg:'<path d="M0 122q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V190H0Z" fill="#7cc0d8" opacity=".75"/>'},
bike:{d:1100,hy:104,f:[S({x:-16,tor:34,ra0:52,ra1:62,la0:52,la1:62,rl0:78,rl1:0,ll0:38,ll1:-6}),S({x:-16,tor:34,ra0:52,ra1:62,la0:52,la1:62,rl0:58,rl1:-20,ll0:62,ll1:14}),S({x:-16,tor:34,ra0:52,ra1:62,la0:52,la1:62,rl0:38,rl1:-6,ll0:78,ll1:0}),S({x:-16,tor:34,ra0:52,ra1:62,la0:52,la1:62,rl0:62,rl1:14,ll0:58,ll1:-20})],bg:'<g fill="none" stroke="#14231d" stroke-width="4"><circle cx="52" cy="154" r="27"/><circle cx="154" cy="154" r="27"/><path d="M52 154L82 112H138L102 154ZM82 112L102 154M154 154L136 96L146 92" stroke="#ff6b3d" stroke-linejoin="round"/></g>'},
stretch:{d:3400,f:[F({tor:-20,la0:-20,la1:10,ra0:165,ra1:215,ll0:-16,ll1:-12,rl0:16,rl1:12}),F({ll0:-16,ll1:-12,rl0:16,rl1:12,la0:-160,la1:-180,ra0:160,ra1:180}),F({tor:20,ra0:20,ra1:-10,la0:-165,la1:-215,ll0:-16,ll1:-12,rl0:16,rl1:12}),F({ll0:-16,ll1:-12,rl0:16,rl1:12,la0:-160,la1:-180,ra0:160,ra1:180})]},
soccer:{d:1700,f:[S({x:-24,rl0:-40,rl1:-80,ra0:-30,ra1:0,la0:40,la1:60,tor:6}),S({x:-20,rl0:30,rl1:30,ra0:-40,ra1:-10,la0:30,la1:50,tor:-4}),S({x:-20,rl0:62,rl1:58,ra0:-46,ra1:-16,la0:30,la1:50,tor:-10}),S({x:-22})],fx:t=>{const k=t<.25?0:Math.min(1,(t-.25)/.4);return t<.8?ball(lerp(112,215,k),lerp(172,120,k),9,'#fff'):''}},
dribble:{d:800,f:[S({ra0:36,ra1:86,tor:12,ll0:-12,ll1:-26,rl0:28,rl1:-6}),S({ra0:30,ra1:62,tor:14,ll0:-12,ll1:-28,rl0:28,rl1:-8}),S({ra0:36,ra1:86,tor:12,ll0:-12,ll1:-26,rl0:28,rl1:-6})],once:1,fx:(t,j)=>ball(j.sh[0]+38,lerp(118,170,1-Math.abs(2*t-1)),10,'#ff8a3d')},
cheer:{d:900,f:[F({la0:-30,la1:-70,ra0:30,ra1:70,ll0:-16,ll1:10,rl0:16,rl1:-10}),F({la0:-150,la1:-165,ra0:150,ra1:165,air:24,ll0:-20,ll1:-6,rl0:20,rl1:6})]}
};
/* 성장 단계별 차림. 그림 원본(832x1240) 좌표 위에 덧그린다 */
const LOOK=[
{n:'첫걸음',at:0,bg:'#e6ece8'},
{n:'새싹 선수',at:1,bg:'#cfeabf',top:'sprout'},
{n:'연습생',at:4,bg:'#ffd9c9',top:'band',c:'#e5452f'},
{n:'운동장 단골',at:8,bg:'#cfe3f7',top:'band',c:'#2f7fd6',wrist:'#2f7fd6'},
{n:'후보 선수',at:14,bg:'#cfe3f7',top:'cap',c:'#2f7fd6',wrist:'#2f7fd6'},
{n:'주전 선수',at:21,bg:'#ffd0c8',top:'cap',c:'#e5452f',wrist:'#e5452f',shoe:'red'},
{n:'팀의 에이스',at:29,bg:'#ffe28a',top:'cap',c:'#e5452f',wrist:'#e5452f',shoe:'red',star:1},
{n:'주장',at:37,bg:'#ffe28a',top:'cap',c:'#12805c',wrist:'#12805c',shoe:'red',star:1,arm:'#ffc93c'},
{n:'대표 선수',at:45,bg:'#d5dcf5',top:'cap',c:'#2447a8',wrist:'#2447a8',shoe:'red',star:1,arm:'#ffc93c',cape:'#e5452f',medal:'#d3dae0'},
{n:'챔피언',at:54,bg:'#ffd84d',top:'crown',c:'#ffc93c',wrist:'#ffc93c',shoe:'gold',star:1,rays:1,arm:'#e5452f',cape:'#e5452f',medal:'#ffc93c'}];
const INK='#17120f',SHOE={red:'#d63a30',gold:'#ffbe28'};
const ol=(d,f,w)=>`<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w||10}" stroke-linejoin="round" stroke-linecap="round"/>`;
const strap=(d,c,w)=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w+18}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const star=(x,y,r,c)=>{let d='';for(let i=0;i<10;i++){const q=i%2?r*.45:r,a=i*36*R;d+=(i?'L':'M')+(x+Math.sin(a)*q).toFixed(0)+' '+(y-Math.cos(a)*q).toFixed(0)}return ol(d+'Z',c||'#ffc93c',8)};
function topGear(L){
 if(L.top=='sprout')return ol('M398 196Q404 150 396 116Q391 150 384 196Z','#5fb04a')+ol('M396 122Q318 128 300 62Q382 50 396 122Z','#8bd46b')+ol('M396 122Q404 40 492 48Q484 124 396 122Z','#a5e384');
 if(L.top=='band')return strap('M146 372Q388 236 630 372',L.c,40);
 if(L.top=='cap')return ol('M138 344C128 236 184 158 392 156C600 158 648 240 636 344Q388 256 138 344Z',L.c,12)+`<path d="M392 158V290M290 170Q236 220 232 304M494 170Q546 220 550 304" fill="none" stroke="${INK}" stroke-width="5" opacity=".45"/>`+ol('M150 338Q388 250 626 338Q690 404 610 398Q388 330 168 398Q86 404 150 338Z',L.c,12)+'<path d="M150 338Q388 250 626 338Q690 404 610 398Q388 330 168 398Q86 404 150 338Z" fill="rgba(0,0,0,.2)"/>'+star(392,226,36,'#fff')+ol('M374 156Q392 136 410 156Z',L.c,10);
 if(L.top=='crown')return ol('M268 214L240 84L326 146L392 44L458 146L544 84L516 214Q392 176 268 214Z','#ffc93c',12)+'<circle cx="392" cy="150" r="15" fill="#e5452f" stroke="#17120f" stroke-width="7"/><circle cx="318" cy="172" r="10" fill="#2f7fd6" stroke="#17120f" stroke-width="6"/><circle cx="466" cy="172" r="10" fill="#2f7fd6" stroke="#17120f" stroke-width="6"/>';
 return ''}
const medal=(L,x,y,s)=>L.medal?`<g transform="translate(${x} ${y}) scale(${s||1})"><path d="M-62 -140L0 0L62 -140" fill="none" stroke="${INK}" stroke-width="36"/><path d="M-62 -140L0 0L62 -140" fill="none" stroke="#e5452f" stroke-width="20"/><circle r="46" cy="26" fill="${L.medal}" stroke="${INK}" stroke-width="10"/>${star(0,27,24,'#fff')}</g>`:'';
/* 보내 준 그림 그대로 쓰는 캐릭터. kind: run 달리기, stand 서기 / mode: '' run cheer scene */
function char(kind,st,mode,cls){
 const L=LOOK[st]||LOOK[0],scene=mode=='scene',disc=/disc/.test(mode||''),k=scene?1:.84+.16*st/9;let back=disc?`<circle cx="420" cy="640" r="${380}" fill="${L.bg}"/>`:'',body,front;
 if(L.rays){for(let i=0;i<12;i++)back+=`<path d="M416 640L${(416+Math.sin((i*30-5)*R)*380).toFixed(0)} ${(640-Math.cos((i*30-5)*R)*380).toFixed(0)}L${(416+Math.sin((i*30+5)*R)*380).toFixed(0)} ${(640-Math.cos((i*30+5)*R)*380).toFixed(0)}Z" fill="#fff" opacity=".5"/>`}
 if(kind=='stand'){body='<image href="c-stand.webp" x="-55" y="150" width="960" height="1050"/>';front=`<g transform="translate(59 34) scale(.92)">${topGear(L)}</g>`+medal(L,430,850,.8)}
 else{
  body=(L.cape?ol('M470 690C610 690 730 740 812 676C800 760 830 850 792 926C700 900 640 960 540 916Z',L.cape,12):'')+'<image href="c-run.webp" width="832" height="1240"/>'+(L.shoe?`<image href="c-shoe-${L.shoe}.webp" width="832" height="1240"/>`:'');
  front=topGear(L)+(L.wrist?strap('M162 772L222 738',L.wrist,26)+strap('M616 832L686 806',L.wrist,26):'')+(L.arm?strap('M648 706L584 790',L.arm,38):'')+medal(L,402,846)}
 const stars=L.star?star(92,330,44)+star(738,250,54)+star(720,1010,34):'';
 const sh=scene?'':`<ellipse class="csh" cx="440" cy="1196" rx="230" ry="26" fill="rgba(20,35,29,.18)"/>`;
 return `<svg class="fig chr ${mode||''} ${cls||''}" viewBox="${scene?'0 20 832 1220':'20 10 800 1220'}" ${scene?'preserveAspectRatio="xMidYMid slice"':''} aria-hidden="true">${scene?'<image href="c-scene.webp" width="832" height="1240"/>':''}${back}${sh}<g transform="translate(${(430*(1-k)).toFixed(1)} ${(1196*(1-k)).toFixed(1)}) scale(${k.toFixed(3)})"><g class="cmv">${body}${front}</g></g>${stars}</svg>`}
function sample(a,t){
 const n=a.f.length,seg=a.once?n-1:n,u=t*seg,i=Math.min(Math.floor(u),seg-1);let k=u-i;if(!a.lin)k=k<.5?2*k*k:1-2*(1-k)*(1-k);
 const p=a.f[i],q=a.f[(i+1)%n],o={};for(const z in p)o[z]=typeof p[z]=='number'&&z!='side'?lerp(p[z],q[z]??p[z],k):p[z];return o}
/* 동작 시범. 얼굴은 보내 준 그림, 몸은 같은 운동복으로 그린다. [뒤, 머리 자리, 앞] */
const HS=.112;
function draw(key,t,st,opt){
 opt=opt||{};const a=A[key]||A.idle,p=sample(a,t),L=LOOK[st]||LOOK[0],g=st/9,side=p.side;
 const T=35+3*g,U=20+2*g,W=20+2*g,H=22+3*g,N=22+3*g,aw=12,lw=14,sw=side?17:24,hw=side?16:21;
 let hx=100+p.x,hy=0;const so=side?0:sw/2-1,ho=side?0:hw/2-3.5;
 const pt=(o,an,l)=>[o[0]+sin(an)*l,o[1]+cos(an)*l];
 const leg=(o,a0,a1)=>{const k=pt(o,a0,H);return[o,k,pt(k,a1,N)]};
 const lie=Math.abs(p.tor)>45,up=a=>lie?1:1+.5*Math.max(0,-cos(a)); // 머리가 커서, 든 팔은 조금 길게 그리고 머리 뒤로 보낸다
 const calc=()=>{const hip=[hx,hy],nk=[hx+sin(p.tor)*T,hy-cos(p.tor)*T];const ls=[nk[0]-so*cos(p.tor),nk[1]+6-so*sin(p.tor)],rs=[nk[0]+so*cos(p.tor),nk[1]+6+so*sin(p.tor)];
  const kl=up(p.la0),kr=up(p.ra0),le=pt(ls,p.la0,U*kl),re=pt(rs,p.ra0,U*kr);return{hip,nk,sh:rs,la:[ls,le,pt(le,p.la1,W*kl)],ra:[rs,re,pt(re,p.ra1,W*kr)],ll:leg([hx-ho,hy],p.ll0,p.ll1),rl:leg([hx+ho,hy],p.rl0,p.rl1)}};
 let j=calc();
 if(a.hy)hy=a.hy;else if(a.pin)hy=a.pin-Math.min(j.la[2][1],j.ra[2][1]);else hy=178-p.air-Math.max(j.ll[1][1]+4,j.ll[2][1]+5,j.rl[1][1]+4,j.rl[2][1]+5);
 j=calc();j.lh=j.la[2];j.rh=j.ra[2];const rl=a.rk==2?46:40;j.rt=pt(j.rh,p.rk,rl-9);
 const P=q=>q.map(v=>v[0].toFixed(1)+' '+v[1].toFixed(1)).join('L');
 const ln=(q,c,w,cap)=>`<path d="M${P(q)}" fill="none" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="${cap||'round'}" stroke-linejoin="round"/>`;
 const mid=(x,y,k)=>[lerp(x[0],y[0],k),lerp(x[1],y[1],k)];
 const sk='#fcd0a6',sko='#6e2d28',fab='#303337',far_='#212326',edge=1.7;
 const off=(q,d)=>{const n=(u,v)=>{const l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[(v[1]-u[1])/l*d,-(v[0]-u[0])/l*d]},x=n(q[0],q[1]),y=n(q[1],q[2]),m=[(x[0]+y[0])/2,(x[1]+y[1])/2];return[[q[0][0]+x[0],q[0][1]+x[1]],[q[1][0]+m[0],q[1][1]+m[1]],[q[2][0]+y[0],q[2][1]+y[1]]]};
 const tube=(q,w,c,d)=>ln(q,INK,w+edge*2)+ln(q,c,w)+(d?ln(off(q,d+1.1),'#f4f5f5',1.2,'butt')+ln(off(q,d-1.1),'#f4f5f5',1.2,'butt'):'');
 const Leg=(q,far,d)=>{const ang=Math.atan2(q[2][0]-q[1][0],q[2][1]-q[1][1])/R,lying=side&&Math.abs(p.tor)>45&&ang<-40,e=[q[0],q[1],mid(q[1],q[2],.86)];
  const fx=side?'M-7 -4Q-8.500 6 -6 6H12Q15 5 13 1Q9 -2 5 -5Z':'M-7.500 -4Q-9 6 -6.500 6H6.500Q9 6 7.500 -4Z';
  return tube(e,lw,far&&side?far_:fab,d)+`<g transform="translate(${q[2][0].toFixed(1)} ${q[2][1].toFixed(1)}) rotate(${side?(-ang*(lying?1.05:.55)).toFixed(0):0})"><path d="${fx}" fill="${SHOE[L.shoe]||'#566075'}" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/><path d="${side?'M-6 4.200H12.500':'M-6.800 4.200H6.800'}" stroke="#eef0f2" stroke-width="2.200"/>${side?'<path d="M9 -.5Q13 1 12.500 3H8Z" fill="#eef0f2"/>':'<path d="M-4 0Q0 -3 4 0V3H-4Z" fill="#eef0f2"/>'}</g>`};
 const Arm=(q,far,d)=>`<circle cx="${pt(q[2],0,0)[0].toFixed(1)}" cy="${q[2][1].toFixed(1)}" r="5.800" fill="${sk}" stroke="${sko}" stroke-width="1.700"/>`+tube([q[0],q[1],mid(q[1],q[2],.74)],aw,far&&side?far_:fab,d)+
  (L.arm&&!far?ln([mid(q[0],q[1],.42),mid(q[0],q[1],.72)],L.arm,aw+1,'butt'):'')+(L.wrist?ln([mid(q[1],q[2],.6),mid(q[1],q[2],.82)],L.wrist,aw+1,'butt'):'');
 const top=[j.nk[0],j.nk[1]+6*cos(p.tor)],bot=j.hip,nx=cos(p.tor),ny=sin(p.tor);
 const quad=`M${(top[0]-nx*sw/2).toFixed(1)} ${(top[1]-ny*sw/2).toFixed(1)}L${(top[0]+nx*sw/2).toFixed(1)} ${(top[1]+ny*sw/2).toFixed(1)}L${(bot[0]+nx*hw/2).toFixed(1)} ${(bot[1]+ny*hw/2).toFixed(1)}L${(bot[0]-nx*hw/2).toFixed(1)} ${(bot[1]-ny*hw/2).toFixed(1)}Z`;
 const tors=`<path d="${quad}" fill="${INK}" stroke="${INK}" stroke-width="${7+edge*2}" stroke-linejoin="round"/><path d="${quad}" fill="${fab}" stroke="${fab}" stroke-width="7" stroke-linejoin="round"/>`+
  ln([[bot[0]-nx*(hw/2+3),bot[1]-ny*(hw/2+3)],[bot[0]+nx*(hw/2+3),bot[1]+ny*(hw/2+3)]].map(q=>[q[0]+sin(p.tor)*2,q[1]-cos(p.tor)*2]),INK,1.4,'butt')+
  (side?'':ln([top,bot],'#c9ced1',1.6,'butt')+`<path d="M${(top[0]+5).toFixed(1)} ${(top[1]+13).toFixed(1)}q2 3 8 -2" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`+(L.medal?`<path d="M${top[0]-7} ${top[1]-4}L${top[0]} ${top[1]+14}L${top[0]+7} ${top[1]-4}" fill="none" stroke="#e5452f" stroke-width="3"/><circle cx="${top[0].toFixed(1)}" cy="${(top[1]+17).toFixed(1)}" r="5.500" fill="${L.medal}" stroke="${INK}" stroke-width="1.500"/>`:''));
 // 머리: 턱이 목에 닿게, 바닥 아래로는 내려가지 않게
 const s=HS*(1-.06*g),ht=p.tor*.42+p.hd,R0=(a.hy?999:180);let cx=j.nk[0]+sin(p.tor*.8)*27,cy=j.nk[1]+3-cos(p.tor*.8)*27;if(cy>R0-29)cy=R0-29;
 const head=`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${ht.toFixed(1)}) scale(${side?-s:s} ${s}) translate(-388 -430)`;
 let tool='';if(a.rk){tool=`<g transform="translate(${j.rh[0].toFixed(1)} ${j.rh[1].toFixed(1)}) rotate(${(-p.rk).toFixed(1)})">`+(a.rk==2?'<path d="M-2 -4L-4 40Q0 46 4 40L2 -4Z" fill="#d9a35f" stroke="#14231d" stroke-width="1.500"/>':'<path d="M0 -4V20" stroke="#14231d" stroke-width="3.500" stroke-linecap="round"/><ellipse cy="32" rx="10" ry="13" fill="rgba(255,255,255,.65)" stroke="#ff6b3d" stroke-width="3"/><path d="M-5 22V42M0 20V44M5 22V42M-9 27H9M-9.500 32H9.500M-9 37H9" stroke="#8fa39a" stroke-width=".8"/>')+'</g>'}
 const fx=a.fx?a.fx(t,j):'';
 const shadow=a.hy?'':`<ellipse cx="${(a.pin?100:hx).toFixed(1)}" cy="184" rx="${(36-p.air*.6).toFixed(1)}" ry="4.500" fill="rgba(20,35,29,.16)"/>`;
 const bl=!lie&&cos(p.la0)<-.35,br=!lie&&cos(p.ra0)<-.35;
 const L_=side?Arm(j.la,1,0):Arm(j.la,1,-3),R_=tool+Arm(j.ra,0,side?2:3);
 return[shadow+(opt.plain?'':(a.bg||''))+(side||bl?L_:'')+(br?R_:'')+(side?Leg(j.ll,1,0)+Leg(j.rl,0,2):Leg(j.ll,0,-3.5)+Leg(j.rl,0,3.5))+tors,head,(side||bl?'':L_)+(br?'':R_)+fx+(a.fg||'')]}
const live=new Set();let raf=0;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(now){raf=0;for(const e of live){if(!e.isConnected){live.delete(e);continue}const a=A[e._k]||A.idle,d=draw(e._k,(now%a.d)/a.d,e._s),c=e.children;c[0].innerHTML=d[0];c[1].setAttribute('transform',d[1]);c[2].innerHTML=d[2]}if(live.size)raf=requestAnimationFrame(loop)}
window.FIG={A,LOOK,draw,char,
 html:(k,s,cls,anim)=>{const d=draw(k,A[k]&&A[k].once?.3:.12,s);return`<svg class="fig ${cls||''}" viewBox="0 0 200 194" data-fig="${k}" data-st="${s}" ${anim?'data-live="1"':''} aria-hidden="true"><g>${d[0]}</g><g transform="${d[1]}"><image href="c-head.webp" x="130" y="176" width="512" height="504"/>${topGear(LOOK[s]||LOOK[0])}</g><g>${d[2]}</g></svg>`},
 scan:root=>{root.querySelectorAll('svg[data-live]').forEach(e=>{e._k=e.dataset.fig;e._s=+e.dataset.st;if(!still)live.add(e)});if(live.size&&!raf)raf=requestAnimationFrame(loop)}};
})();
