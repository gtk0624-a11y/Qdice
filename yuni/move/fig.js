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
/* 성장 단계별 차림. 그림 원본(832x1240) 좌표를 쓴다. 옷과 신발은 원래 그림에 색만 입힌 것(c-top-*, c-shoe-*) */
const LOOK=[
{n:'첫걸음',at:0},
{n:'새싹 선수',at:1},
{n:'연습생',at:4,shoe:'red'},
{n:'운동장 단골',at:8,shoe:'red',top:'blue'},
{n:'후보 선수',at:14,shoe:'red',top:'blue',cap:'blue'},
{n:'주전 선수',at:21,shoe:'red',top:'red',cap:'red'},
{n:'팀의 에이스',at:29,shoe:'red',top:'navy',cap:'navy'},
{n:'주장',at:37,shoe:'red',top:'navy',cap:'navy',mark:1},
{n:'대표 선수',at:45,shoe:'red',top:'red',cap:'navy',mark:1,medal:'#d7dde2'},
{n:'챔피언',at:54,shoe:'gold',top:'gold',cap:'navy',mark:1,medal:'#ffcb3d'}];
const INK='#17120f',SHOE={red:'#d63a30',gold:'#ffbe28'},TOP={blue:['#2f74cc','#22579b'],red:['#d43a32','#9f2a24'],navy:['#263e80','#1a2b5c'],gold:['#f0b020','#b98412']},CAP={blue:['#2f74cc','#22579b','#86b4ea'],red:['#d43a32','#a02a24','#f08a80'],navy:['#2a4590','#1c3069','#6d86cf']};
function capGear(L){if(!L.cap)return'';const[c,d,l]=CAP[L.cap];return`<g stroke-linejoin="round" stroke-linecap="round">
<path d="M150 372Q300 318 470 330L452 368Q300 372 160 424Z" fill="#000" opacity=".28"/>
<path d="M139 350C116 246 178 148 330 130C500 112 628 184 632 338Q632 352 618 346C552 316 420 296 330 304C250 310 180 330 139 350Z" fill="${c}"/>
<path d="M470 142C588 180 630 250 632 338Q632 352 616 344C594 334 572 326 536 318C560 250 530 180 470 142Z" fill="${d}"/>
<path d="M176 256C190 200 236 168 286 158C250 186 222 220 214 262C204 280 172 276 176 256Z" fill="${l}" opacity=".75"/>
<path d="M352 130C300 176 262 236 258 306M352 130C440 160 500 230 508 312" fill="none" stroke="${INK}" stroke-width="5" opacity=".7"/>
<circle cx="232" cy="206" r="5" fill="${INK}" opacity=".7"/><circle cx="446" cy="196" r="5" fill="${INK}" opacity=".7"/>
<path d="M139 350C116 246 178 148 330 130C500 112 628 184 632 338Q632 352 618 346C552 316 420 296 330 304C250 310 180 330 139 350Z" fill="none" stroke="${INK}" stroke-width="10"/>
<path d="M330 132Q352 108 378 131Z" fill="${c}" stroke="${INK}" stroke-width="8"/>
<path d="M343 190L372 226L400 188M372 226L374 270" fill="none" stroke="${INK}" stroke-width="30"/><path d="M343 190L372 226L400 188M372 226L374 270" fill="none" stroke="#fff" stroke-width="17"/>
<path d="M146 346C210 312 360 288 482 306C492 322 470 338 446 340C330 330 214 356 120 410C84 426 60 404 74 384C92 364 118 358 146 346Z" fill="${c}" stroke="${INK}" stroke-width="10"/>
<path d="M120 410C84 426 60 404 74 384C160 350 330 316 478 322C470 336 458 339 446 340C330 330 214 356 120 410Z" fill="${d}"/>
<path d="M146 346C210 312 360 288 482 306C492 322 470 338 446 340C330 330 214 356 120 410C84 426 60 404 74 384C92 364 118 358 146 346Z" fill="none" stroke="${INK}" stroke-width="10"/></g>`}
/* 원 안의 배경. 단계가 오를수록 운동장에서 큰 경기장으로 간다 */
const seg=(y,c)=>{const h=Math.sqrt(152100-(y-640)*(y-640)).toFixed(0);return`<path d="M${420-h} ${y}A390 390 0 0 0 ${420+ +h} ${y}Z" fill="${c}"/>`};
const cloud=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-70 20C-90 20-92-8-66-10C-62-38-22-44-8-22C8-42 46-32 46-6C74-8 76 20 54 20Z" fill="#fff" opacity=".9"/>`;
const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0V-44H9V0Z" fill="#96603c"/><path d="M0-150C-34-150-46-124-44-112C-70-104-70-66-46-58C-34-36 34-36 46-58C70-66 70-104 44-112C46-124 34-150 0-150Z" fill="#6cab52"/><path d="M-44-112C-70-104-70-66-46-58C-34-36 34-36 46-58C10-52-30-62-44-112Z" fill="#54913f"/></g>`;
const sprout=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#4f9a3c"><path d="M-3 0V-34H3V0Z"/><path d="M0-32C-30-30-36-50-34-60C-12-62 0-50 0-32Z"/><path d="M0-32C30-30 36-50 34-60C12-62 0-50 0-32Z" fill="#6bbb52"/></g>`;
const stand_=(a,b)=>{let h=`<path d="M52 ${760}V600Q420 520 788 600V760Z" fill="${a}"/>`;for(let r=0;r<4;r++)for(let i=0;i<17;i++){const x=72+i*43.5+(r%2)*20,q=(x-420)/368;if(x<780)h+=`<circle cx="${x.toFixed(0)}" cy="${(590+r*38+q*q*34).toFixed(0)}" r="11" fill="${b[(i*3+r*5)%b.length]}"/>`}return h};
const lamp=x=>`<path d="M${x-4} 640V400H${x+4}V640Z" fill="#8fa0c4"/><rect x="${x-44}" y="352" width="88" height="52" rx="6" fill="#8fa0c4"/>`+[-28,0,28].map(d=>`<circle cx="${x+d}" cy="378" r="11" fill="#fff7cf"/>`).join('');
const field=(g,c)=>seg(760,g)+`<path d="M116 880L420 790L724 880Q590 1020 420 1030Q250 1020 116 880Z" fill="${c}"/><path d="M420 796L150 876M420 796L690 876" stroke="#fff" stroke-width="7"/><path d="M420 784L442 796L420 808L398 796Z" fill="#fff"/>`;
const SCENE=[
()=>['#dfeaf0',cloud(200,440,.8)+seg(800,'#cdd9cf')],
()=>['#cfeaf7',cloud(690,460,.8)+seg(790,'#a9d98a')+sprout(110,812,1)+sprout(196,900,1.2)+sprout(668,846,1.25)+sprout(738,800,.9)],
()=>['#cfeaf7',cloud(170,430,.8)+tree(130,768,.9)+tree(716,768,1)+seg(766,'#a9d98a')+seg(810,'#d9705f')+'<path d="M80 858H760M126 920H714" stroke="#fff" stroke-width="7"/>'],
()=>['#bfe2f7',cloud(690,420,.9)+tree(104,756,1.1)+tree(208,756,.8)+'<path d="M580 756V640H770V756" fill="none" stroke="#fff" stroke-width="11"/><path d="M612 640V756M644 640V756M676 640V756M708 640V756M740 640V756M580 670H768M580 700H766M580 730H764" stroke="#fff" stroke-width="3" opacity=".8"/>'+seg(756,'#e0b57c')+'<path d="M84 850H756" stroke="#fff" stroke-width="7"/>'],
()=>['#bfe2f7',cloud(170,420,.8)+tree(120,766,.8)+tree(720,766,.9)+field('#8fcb72','#dba870')],
()=>['#bfe2f7',cloud(160,410,.8)+'<path d="M54 764V690H786V764Z" fill="#2f7a55"/><path d="M60 690H780" stroke="#ffd34d" stroke-width="8"/><rect x="590" y="560" width="150" height="100" rx="8" fill="#23423a"/><path d="M620 660V692M710 660V692" stroke="#23423a" stroke-width="10"/><path d="M612 592H718M612 624H718" stroke="#ffd34d" stroke-width="9" stroke-dasharray="16 12"/>'+field('#8fcb72','#dba870')],
()=>['#a9d8f5',cloud(180,390,.8)+stand_('#5b76a8',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#8fcb72','#dba870')],
()=>['#a9d8f5',stand_('#5b76a8',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+'<path d="M92 440Q420 330 748 440" fill="none" stroke="#fff" stroke-width="5"/>'+[[120,430],[190,412],[640,410],[710,428]].map((q,i)=>`<path d="M${q[0]} ${q[1]}L${q[0]+44} ${q[1]-(i<2?10:-12)}L${q[0]+26} ${q[1]+46}Z" fill="${['#e8685c','#ffd34d','#ffd34d','#e8685c'][i]}"/>`).join('')+field('#8fcb72','#dba870')],
()=>['#2b3c74',lamp(120)+lamp(720)+stand_('#3f5596',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#6fae5c','#c79660')],
()=>{let f='';for(const[x,y,c,r]of[[130,450,'#ffd34d',62],[712,440,'#ff8a7a',66],[640,330,'#8fd0ff',44],[210,330,'#a7e58c',44]])for(let i=0;i<10;i++)f+=`<path d="M${(x+Math.sin(i*36*R)*r*.4).toFixed(0)} ${(y-Math.cos(i*36*R)*r*.4).toFixed(0)}L${(x+Math.sin(i*36*R)*r).toFixed(0)} ${(y-Math.cos(i*36*R)*r).toFixed(0)}" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`;return['#22305f',f+stand_('#3f5596',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#6fae5c','#c79660')]}];
const mark=L=>L.mark&&!L.medal?`<path d="M372 762A25 27 0 1 0 372 798" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M372 762A25 27 0 1 0 372 798" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`:'';
const medal=L=>L.medal?`<path d="M338 700L396 838L462 700" fill="none" stroke="${INK}" stroke-width="30" stroke-linejoin="round"/><path d="M338 700L396 838L462 700" fill="none" stroke="#f4f5f5" stroke-width="16" stroke-linejoin="round"/><path d="M338 700L396 838L462 700" fill="none" stroke="#d43a32" stroke-width="6" stroke-linejoin="round"/><circle cx="396" cy="864" r="36" fill="${L.medal}" stroke="${INK}" stroke-width="9"/><path d="M371 868A25 25 0 0 1 396 839" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>${L.cap&&L.medal=='#ffcb3d'?'<path d="M388 852L400 846V882" fill="none" stroke="#17120f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>':''}`:'';
/* 보내 준 그림 그대로 쓰는 캐릭터. kind: run 달리기, stand 서기 / mode: disc 원 배경, scene 운동장 그림, go·jump 움직임 */
function char(kind,st,mode,cls){
 const L=LOOK[st]||LOOK[0],scene=mode=='scene',disc=/disc/.test(mode||''),k=scene?1:.86+.14*st/9;let back='',body,front='';
 if(disc){const s=(SCENE[st]||SCENE[0])();back=`<circle cx="420" cy="640" r="390" fill="${s[0]}"/>${s[1]}`}
 const im=n=>`<image href="c-${n}.webp" width="832" height="1240"/>`;
 if(kind=='stand')body='<image href="c-stand.webp" x="-55" y="150" width="960" height="1050"/>';
 else{body=im('run')+(L.top?im('top-'+L.top):'')+(L.shoe?im('shoe-'+L.shoe):'');front=mark(L)+medal(L)+capGear(L)}
 const sh=scene?'':`<ellipse class="csh" cx="440" cy="1196" rx="230" ry="26" fill="rgba(20,35,29,.18)"/>`;
 return `<svg class="fig chr ${mode||''} ${cls||''}" viewBox="${scene?'0 20 832 1220':'20 10 800 1220'}" ${scene?'preserveAspectRatio="xMidYMid slice"':''} aria-hidden="true">${scene?'<image href="c-scene.webp" width="832" height="1240"/>':''}${back}${sh}<g transform="translate(${(430*(1-k)).toFixed(1)} ${(1196*(1-k)).toFixed(1)}) scale(${k.toFixed(3)})"><g class="cmv">${body}${front}</g></g></svg>`}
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
 const sk='#fcd0a6',sko='#6e2d28',fab='#303337',far_='#212326',[jk,jf]=TOP[L.top]||[fab,far_],edge=1.7;
 const off=(q,d)=>{const n=(u,v)=>{const l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[(v[1]-u[1])/l*d,-(v[0]-u[0])/l*d]},x=n(q[0],q[1]),y=n(q[1],q[2]),m=[(x[0]+y[0])/2,(x[1]+y[1])/2];return[[q[0][0]+x[0],q[0][1]+x[1]],[q[1][0]+m[0],q[1][1]+m[1]],[q[2][0]+y[0],q[2][1]+y[1]]]};
 const tube=(q,w,c,d)=>ln(q,INK,w+edge*2)+ln(q,c,w)+(d?ln(off(q,d+1.1),'#f4f5f5',1.2,'butt')+ln(off(q,d-1.1),'#f4f5f5',1.2,'butt'):'');
 const Leg=(q,far,d)=>{const ang=Math.atan2(q[2][0]-q[1][0],q[2][1]-q[1][1])/R,lying=side&&Math.abs(p.tor)>45&&ang<-40,e=[q[0],q[1],mid(q[1],q[2],.86)];
  const fx=side?'M-7 -4Q-8.500 6 -6 6H12Q15 5 13 1Q9 -2 5 -5Z':'M-7.500 -4Q-9 6 -6.500 6H6.500Q9 6 7.500 -4Z';
  return tube(e,lw,far&&side?far_:fab,d)+`<g transform="translate(${q[2][0].toFixed(1)} ${q[2][1].toFixed(1)}) rotate(${side?(-ang*(lying?1.05:.55)).toFixed(0):0})"><path d="${fx}" fill="${SHOE[L.shoe]||'#566075'}" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/><path d="${side?'M-6 4.200H12.500':'M-6.800 4.200H6.800'}" stroke="#eef0f2" stroke-width="2.200"/>${side?'<path d="M9 -.5Q13 1 12.500 3H8Z" fill="#eef0f2"/>':'<path d="M-4 0Q0 -3 4 0V3H-4Z" fill="#eef0f2"/>'}</g>`};
 const Arm=(q,far,d)=>`<circle cx="${pt(q[2],0,0)[0].toFixed(1)}" cy="${q[2][1].toFixed(1)}" r="5.800" fill="${sk}" stroke="${sko}" stroke-width="1.700"/>`+tube([q[0],q[1],mid(q[1],q[2],.74)],aw,far&&side?jf:jk,d);
 const top=[j.nk[0],j.nk[1]+6*cos(p.tor)],bot=j.hip,nx=cos(p.tor),ny=sin(p.tor);
 const quad=`M${(top[0]-nx*sw/2).toFixed(1)} ${(top[1]-ny*sw/2).toFixed(1)}L${(top[0]+nx*sw/2).toFixed(1)} ${(top[1]+ny*sw/2).toFixed(1)}L${(bot[0]+nx*hw/2).toFixed(1)} ${(bot[1]+ny*hw/2).toFixed(1)}L${(bot[0]-nx*hw/2).toFixed(1)} ${(bot[1]-ny*hw/2).toFixed(1)}Z`;
 const tors=`<path d="${quad}" fill="${INK}" stroke="${INK}" stroke-width="${7+edge*2}" stroke-linejoin="round"/><path d="${quad}" fill="${jk}" stroke="${jk}" stroke-width="7" stroke-linejoin="round"/>`+
  ln([[bot[0]-nx*(hw/2+3),bot[1]-ny*(hw/2+3)],[bot[0]+nx*(hw/2+3),bot[1]+ny*(hw/2+3)]].map(q=>[q[0]+sin(p.tor)*2,q[1]-cos(p.tor)*2]),INK,1.4,'butt')+
  (side?'':ln([top,bot],'#c9ced1',1.6,'butt')+`<path d="M${(top[0]+5).toFixed(1)} ${(top[1]+13).toFixed(1)}q2 3 8 -2" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`+(L.medal?`<path d="M${top[0]-7} ${top[1]-4}L${top[0]} ${top[1]+14}L${top[0]+7} ${top[1]-4}" fill="none" stroke="#f4f5f5" stroke-width="3.500"/><circle cx="${top[0].toFixed(1)}" cy="${(top[1]+17).toFixed(1)}" r="5.500" fill="${L.medal}" stroke="${INK}" stroke-width="1.500"/>`:''));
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
 html:(k,s,cls,anim)=>{const d=draw(k,A[k]&&A[k].once?.3:.12,s);return`<svg class="fig ${cls||''}" viewBox="0 0 200 194" data-fig="${k}" data-st="${s}" ${anim?'data-live="1"':''} aria-hidden="true"><g>${d[0]}</g><g transform="${d[1]}"><image href="c-head.webp" x="130" y="176" width="512" height="504"/>${capGear(LOOK[s]||LOOK[0])}</g><g>${d[2]}</g></svg>`},
 scan:root=>{root.querySelectorAll('svg[data-live]').forEach(e=>{e._k=e.dataset.fig;e._s=+e.dataset.st;if(!still)live.add(e)});if(live.size&&!raf)raf=requestAnimationFrame(loop)}};
})();
