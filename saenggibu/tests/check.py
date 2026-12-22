#!/usr/bin/env python3
"""생기발랄 배포 전 자동 검사. 하나라도 실패하면 종료코드 1 (배포 금지).
사용: python3 tests/check.py   (saenggibu 폴더에서)
가짜 구글 시트로 실제 선생님처럼 돌려 봅니다. 학교 데이터·인터넷 필요 없음."""
import asyncio, json, os, sys, re
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
SHEET='https://script.google.com/macros/s/FAKE/exec'
DUTIES=[{'teacher':'가교사','field':'창체동아리','sub':'보드게임반','cls':'','homeroom':''},
        {'teacher':'나교사','field':'스포츠동아리','sub':'보드게임','cls':'1-*','homeroom':''},
        {'teacher':'다교사','field':'교과세특','sub':'도덕','cls':'1-*,2-*','homeroom':'1-1'}]
def row(i,hak,name,f,sub): return {'id':i,'date':'12/15','hak':hak,'name':name,'field':f,'sub':sub,'text':'오류','after':'','memo':'','from':'수정','trail':'','done':'','hr':'','admin':''}
ROWS=[row('r1','20101','가나','창체동아리','보드게임반'),row('r2','10105','다라','스포츠동아리','보드게임')]
CLUBS=[['보드게임반','1','1','1','가나'],['배드민턴','2','1','2','다라']]
LIST={'ok':True,'rows':ROWS,'meta':{'fields':['창체동아리','스포츠동아리','교과세특'],'subs':{'스포츠동아리':['보드게임','배드민턴']}},'who':[],'duties':DUTIES,'seen':[],'rounds':[],'sched':[],'subtitle':'','adminOk':False,'link':''}
fails=[]; posts=[]
def ok(cond,msg):
    print(('  통과 ' if cond else '  실패 ')+msg)
    if not cond: fails.append(msg)
async def main():
    # 1) 문법
    html=open(os.path.join(ROOT,'index.html'),encoding='utf8').read()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1280,'height':900})).new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        def h(r):
            u=r.request.url
            if u.startswith('https://script.google.com'):
                if r.request.method=='POST': posts.append(r.request.post_data or ''); return r.fulfill(status=200,body='{"ok":true}',headers={'access-control-allow-origin':'*'})
                if 'key=KEY' not in u: return r.fulfill(status=200,body=json.dumps({'ok':False,'msg':'암호가 맞지 않습니다.'}),headers={'access-control-allow-origin':'*'})
                body=dict(LIST)
                if 'roster=1' in u: body.update({'roster':[],'clubs':CLUBS})
                return r.fulfill(status=200,body=json.dumps(body),headers={'access-control-allow-origin':'*','content-type':'application/json'})
            if 'x.test/' not in u: return r.abort()
            f=os.path.join(ROOT,u.split('x.test/')[1].split('?')[0].split('#')[0] or 'index.html')
            return r.fulfill(path=f) if os.path.exists(f) else r.fulfill(status=404,body='')
        await pg.route('**/*',h)
        link=SHEET.replace(':','%3A').replace('/','%2F')
        await pg.goto('https://x.test/index.html#link='+link+'~KEY'); await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{ S.settings.teacher='가교사'; save(); }")
        await pg.reload(); await pg.wait_for_timeout(2000)
        print('[1] 모든 탭')
        for t in ['write','search','req','check','sched','set']:
            await pg.click('[data-tab="%s"]'%t); await pg.wait_for_timeout(300)
        ok(not errs,'탭을 모두 열어도 화면 오류 없음 '+('' if not errs else str(errs[:2])))
        print('[2] 담당 선생님 찾기(창체/스포츠 분리, 반 무관)')
        r=await pg.evaluate("""()=>({a:responsible({field:'창체동아리',sub:'보드게임반',g:1,c:1,n:1}),b:responsible({field:'스포츠동아리',sub:'보드게임',g:2,c:1,n:1}),c:responsible({field:'스포츠동아리',sub:'보드게임',g:1,c:2,n:1}),d:responsible({field:'교과세특',sub:'도덕',g:2,c:3,n:1}),e:responsible({field:'교과세특',sub:'도덕',g:3,c:1,n:1}),f:responsible({field:'창체동아리',sub:'보드게임반',g:3,c:3,n:9})})""")
        ok(r['a']==['가교사'],'창체 보드게임반 → 가교사'); ok(r['b']==['나교사'] and r['c']==['나교사'],'스포츠 보드게임 → 나교사(반 무관)')
        ok(r['d']==['다교사'],'교과세특 도덕 2학년 → 다교사'); ok(r['e']==[],'교과세특 도덕 3학년 → 담당 없음(반 제한 유지)'); ok(r['f']==['가교사'],'다른 반 학생도 동아리 담당에게')
        print('[3] 요청 보내기 목록 분리')
        await pg.click('[data-tab="req"]'); await pg.wait_for_timeout(300)
        s=await pg.evaluate("""()=>{ const g=f=>[...document.createRange().createContextualFragment(rqSubSelHTML(f)).querySelectorAll('option')].map(o=>o.textContent.split(' → ')[0]); return {c:g('창체동아리'),s:g('스포츠동아리')}; }""")
        ok('보드게임반' in s['c'] and '보드게임' not in s['c'],'창체 목록: 보드게임반만, 스포츠 보드게임은 없음')
        ok('보드게임' in s['s'] and '보드게임반' not in s['s'],'스포츠 목록: 보드게임만, 보드게임반은 없음')
        print('[4] 알림(내 담당 기준)')
        async def inbox(duties):
            await pg.evaluate("d=>{ S.settings.duties=d; S.reqInit=true; S.reqSeen={}; }",duties)
            await pg.evaluate("()=>fetchReqs(true)"); await pg.wait_for_timeout(600)
            return await pg.evaluate("()=>inbox().map(r=>r.id)")
        ok(await inbox([{'field':'창체동아리','sub':'보드게임반','cls':'3-*'}])==['r1'],'창체 보드게임반 담당 → r1만 받음(반 달라도)')
        ok(await inbox([{'field':'스포츠동아리','sub':'보드게임','cls':''}])==['r2'],'스포츠 보드게임 담당 → r2만 받음')
        ok(await inbox([{'field':'스포츠동아리','sub':'농구','cls':''}])==[],'다른 동아리 담당 → 안 받음')
        ok(await inbox([{'field':'창체동아리','sub':'보드게임','cls':''}])==['r1','r2'],'분야 이름이 달라도(창체↔스포츠) 동아리 이름이 똑같으면 담당에게')
        ok(await inbox([{'field':'창체동아리','sub':'보드게임반','cls':''}])==['r1'],'보드게임반 담당은 스포츠 보드게임 요청을 안 받음')
        print('[4b] 동아리 이름 없는 요청은 전원에게 뿌리지 않음')
        r=await pg.evaluate("""()=>{ const q={field:'창체동아리',sub:'',g:2,c:3,n:4,name:'가'}; const dA={field:'창체동아리',sub:'과학이야기',cls:''}, dB={field:'창체동아리',sub:'독서반',cls:''}, dAll={field:'창체동아리',sub:'',cls:''};
          S.schoolClubs=[]; const a=[dutyHit(dA,q),dutyHit(dB,q),dutyHit(dAll,q)];
          S.schoolClubs=[['과학이야기','2','3','4','가']]; const b=[dutyHit(dA,q),dutyHit(dB,q),dutyHit(dAll,q)]; S.schoolClubs=[]; return {a,b}; }""")
        ok(r['a']==[False,False,True],'명단에 없는 학생·이름 없는 요청 → 특정 동아리 담당에게는 안 감(전부 담당만)')
        ok(r['b']==[True,False,True],'동아리 명단에 있는 학생 → 그 동아리 담당에게만')
        await pg.evaluate("()=>{ S.settings.teacher='가교사'; }")
        before=len(posts)
        await pg.evaluate("()=>sendReqs([{hak:'20304',name:'가',field:'창체동아리',sub:'',text:'동아리이름없음',after:'',memo:''}])"); await pg.wait_for_timeout(400)
        ok(not any('동아리이름없음' in x for x in posts[before:]),'동아리 이름 없이는 요청이 전송되지 않음')
        print('[4c] 같은 동아리를 학년으로 나눠 맡은 경우')
        r=await pg.evaluate("""()=>{ const keep=S.reqDuties; S.reqDuties=[{teacher:'일',field:'스포츠동아리',sub:'배드민턴',cls:'1-*'},{teacher:'삼',field:'스포츠동아리',sub:'배드민턴',cls:'3-*'},{teacher:'보',field:'창체동아리',sub:'보드게임반',cls:'3-*'}];
          const f=(a,b,g)=>responsible({field:a,sub:b,g,c:1,n:7}); const o=[f('스포츠동아리','배드민턴',1),f('스포츠동아리','배드민턴',3),f('스포츠동아리','배드민턴',2),f('창체동아리','보드게임반',1)]; S.reqDuties=keep; return o; }""")
        ok(r==[['일'],['삼'],['일','삼'],['보']],'1학년→1학년 담당만, 3학년→3학년 담당만, 맡은 분 없는 학년→둘 다, 담당 한 명→반 무관')
        print('[4d] 요청자 표시·회수')
        pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
        await pg.evaluate("()=>{ S.settings.teacher='수정'; UI.tab='req'; S.settings.duties=[{field:'창체동아리',sub:'보드게임반',cls:''}]; return fetchReqs(true); }"); await pg.wait_for_timeout(400)
        h=await pg.evaluate("()=>{ UI.rqTab='all'; go('req'); return document.querySelector('#main').innerHTML; }")
        ok('요청자 수정' in h,'고칠 것 목록에 요청자 이름이 보임')
        ok(await pg.evaluate("()=>!!document.querySelector('[data-rqrecall=r1]')"),'내가 보낸 미반영 요청에 회수 단추')
        n=len(posts); await pg.evaluate("()=>document.querySelector('[data-rqrecall=r1]').click()"); await pg.wait_for_timeout(500)
        ok(any('"action":"done"' in x and '회수' in x and '"id":"r1"' in x for x in posts[n:]),'회수가 시트로 전송됨')
        ok(await pg.evaluate("()=>!inbox().some(r=>r.id==='r1') && rowStatus({memo:'[1차] / 오류 아님 - 보낸 사람이 회수(수정)',doneAt:'12/22'})==='확인'"),'회수한 요청은 고칠 것에서 사라지고 끝난 것으로 처리')
        print('[4e] 학교 연결 끊김')
        await pg.evaluate("()=>{ S.settings.sheetKey='WRONG'; return fetchReqs(true); }"); await pg.wait_for_timeout(800)
        ok(await pg.evaluate("()=>S.settings.sheetKey==='KEY' && !document.querySelector('#connBad')"),'암호가 바뀌면 마지막 성공 암호로 스스로 복구')
        await pg.evaluate("()=>{ S.settings.sheetKey='WRONG'; S.settings.goodKey=''; return fetchReqs(true); }"); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("()=>!!document.querySelector('#connBad')"),'복구할 수 없으면 화면 맨 위에 빨간 안내')
        n=len(posts); await pg.evaluate("()=>sendReqs([{hak:'20304',name:'가',field:'교과세특',sub:'도덕',text:'끊긴상태',after:'',memo:''}])")
        ok(len(posts)==n,'끊긴 상태에서는 보낸 척하지 않음')
        await pg.screenshot(path='/tmp/conn.png')
        await pg.fill('#connLink','https://x.test/#link='+link+'~KEY'); await pg.click('#connGo'); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("()=>S.settings.sheetKey==='KEY' && !document.querySelector('#connBad') && S.reqs.length>0"),'링크를 붙여넣으면 다시 연결되고 요청이 들어옴')
        await pg.evaluate("()=>{ S.settings.teacher='수정'; UI.rqTab='sent'; go('req'); }"); await pg.screenshot(path='/tmp/req.png')
        print('[5] 담당 추가 화면')
        await pg.evaluate("()=>{ S.settings.duties=[]; }")
        await pg.click('[data-tab="set"]'); await pg.evaluate("()=>{ UI.dutyOpen=true; render(); }"); await pg.wait_for_timeout(300)
        await pg.evaluate("()=>{ const F=document.querySelector('#dField'); F.value='스포츠동아리'; F.dispatchEvent(new Event('change',{bubbles:true})); }")
        ok(await pg.evaluate("()=>document.querySelector('#dClsBox').style.display")=='none','동아리 고르면 반 선택 칸이 숨음')
        await pg.evaluate("()=>{ const e=document.querySelector('#dSubSel'); e.value='배드민턴'; }"); await pg.click('#dAdd'); await pg.wait_for_timeout(300)
        ok(await pg.evaluate("()=>JSON.stringify(myDuties())")=='[{"field":"스포츠동아리","sub":"배드민턴","cls":""}]','동아리 담당이 반 없이 저장됨')
        await pg.evaluate("()=>{ const F=document.querySelector('#dField'); F.value='교과세특'; F.dispatchEvent(new Event('change',{bubbles:true})); const e=document.querySelector('#dSubSel'); e.value='도덕'; }"); await pg.click('#dAdd'); await pg.wait_for_timeout(200)
        ok(await pg.evaluate("()=>myDuties().length")==1,'교과세특은 반을 안 고르면 추가 안 됨')
        print('[5b] 선생님 연결 현황(접속 기록이 빠져도 담당 저장 시각으로 표시)')
        h=await pg.evaluate("""()=>{ const d=new Date(Date.now()+9*3600000-120000).toISOString(); const at=d.slice(0,10)+' '+String(+d.slice(11,13))+':'+d.slice(14,16);
          S.reqSeenT=[{teacher:'접속있음',last:d.slice(0,10)+' '+d.slice(11,16),first:''}];
          S.reqDuties=[{teacher:'이인숙',field:'교과세특',sub:'수학',at:at,cls:'1-3',homeroom:''},{teacher:'기록없음',field:'교과세특',sub:'국어',at:'',cls:'1-1',homeroom:''}]; S.reqWho=[]; return teamHTML(); }""")
        rows={m.group(1):m.group(0) for m in re.finditer(r'<tr><td class="l"><b>([^<]+)</b>.*?</tr>',h)}
        ok('연결 기록 없음' not in rows.get('이인숙',''),'접속 기록이 없어도 담당을 저장한 선생님은 연결 기록 없음으로 안 나옴')
        ok('연결 기록 없음' not in rows.get('접속있음',''),'접속 기록 있는 선생님은 정상 표시')
        ok('연결 기록 없음' in rows.get('기록없음',''),'아무 기록도 없는 선생님만 연결 기록 없음')
        print('[6] 요청 전송')
        await pg.evaluate("()=>sendReqs([{hak:'20103',name:'시험',field:'창체동아리',sub:'보드게임반',text:'시험요청',after:'',memo:''}])"); await pg.wait_for_timeout(600)
        ok(any('시험요청' in x and '"action":"request"' in x for x in posts),'수정 요청이 시트로 전송됨')
        ok(not errs,'전 과정에서 화면 오류 없음 '+('' if not errs else str(errs[:2])))
        await b.close()
    print('\n결과:', '모두 통과' if not fails else '실패 %d건'%len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
