# Uygulamayı yerelde açıp ana işleri dener: puan, indirim, galeri, geri kaydırma. Canlı veriye dokunmaz. Görüntüler geçici klasöre yazılır.
from playwright.sync_api import sync_playwright
import subprocess,time,json,base64,io,os,tempfile
from PIL import Image
def im(c):
    b=io.BytesIO();Image.new('RGB',(800,600),c).save(b,'JPEG');return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
P=[im(c) for c in('#a33','#3a3','#33a')]
sv=subprocess.Popen(['python3','-m','http.server','8196','-d',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','www')],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Asia/Dubai');g=c.new_page();g.set_default_timeout(6000);er=[];g.on('pageerror',lambda x:er.append(str(x)));W=g.wait_for_timeout
    g.route('**/config.js',lambda r:r.fulfill(content_type='text/javascript',body='window.BIZ_CONFIG={}'));g.goto('http://localhost:8196/');g.click('[data-a=guest]');W(600)
    g.evaluate("show('fVenue','mercan')");W(300);g.evaluate("document.querySelector('#i-gr').form.requestSubmit()");W(600)
    g.evaluate("(()=>{const f=[...document.querySelectorAll('form')].find(f=>f.offsetParent&&/Takma ad/.test(f.innerText));const i=f.querySelectorAll('input');i[0].value='Deneme';f.querySelector('input[type=checkbox]').checked=true;f.requestSubmit()})()");W(900)
    def duz(v,gr,gc,ea=None,foto=0):
        g.evaluate(f"show('fVenue','{v}')");W(350);g.fill('#i-gr',gr);g.fill('#i-gc',gc)
        if ea is not None:g.fill('#i-ea',ea)
        g.evaluate("document.querySelector('#i-gr').form.requestSubmit()");W(600)
    def toast():return g.evaluate("document.querySelector('#toast').innerText")
    duz('mercan','9','1');print('hatalı puan:',toast());g.evaluate("close&&document.querySelector('#dlg').close()");W(300)
    duz('mercan','4,6','1.250','Kahvaltı tabağı, Menemen');print(toast());duz('gunaydin','4.3','900');duz('ruya','4,8','3000');duz('mercan','4,6','1.250')
    D=lambda:json.loads(g.evaluate("localStorage['biz-docs']"))
    print('mercan',{k:D()['venues']['mercan'].get(k) for k in('gr','gc','gt','eat')})
    d=D();d['venues']['mercan']['photos']=P;g.evaluate("x=>localStorage['biz-docs']=x",json.dumps(d));g.reload();W(1200)
    # indirim
    g.evaluate("show('venue','mercan')");W(700);g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz1.png'))
    g.click('#live summary:text("Yönetim")');g.click('#live [data-a=fDeal]');g.fill('#i-n','%15 indirim');g.evaluate("document.querySelector('#i-n').form.requestSubmit()");W(900)
    print('indirim',len(D().get('deals',{})));
    if not g.query_selector('details[data-yon][open]'):g.click('#live summary:text("Yönetim")')
    q=g.locator('#live [data-c=deals]');q.scroll_into_view_if_needed();g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz2.png'));q.click();W(200);q.click();W(700);print('silindi, kalan',[k for k,v in D().get('deals',{}).items() if v],toast())
    # yorum -> bizimkiler
    g.evaluate("document.querySelector('#dlg').scrollTop=0");W(200);g.click('[data-a=puver]');W(900);g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz3.png'))
    g.evaluate("(()=>{const f=document.querySelector('#form form');f.querySelectorAll('[data-a=star]')[4]?.click()})()");g.fill('#i-x','Kahvaltı güzeldi');g.evaluate("document.querySelector('#form form').requestSubmit()");W(900);print('yorum',toast())
    # kayan foto
    g.evaluate("show('venue','mercan')");W(500);S="Math.round(document.querySelector('.gal>div').scrollLeft)";a=g.evaluate(S);W(9000);print('galeri',a,'->',g.evaluate(S),'nokta',g.evaluate("[...document.querySelectorAll('.nok i')].map(x=>+x.classList.contains('on'))"))
    g.evaluate("document.querySelector('#dlg').scrollTop=330");W(300);g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz4.png'));print('üst şerit',g.evaluate("(()=>{const r=document.querySelector('#dlg .top').getBoundingClientRect();return [r.left,r.right,r.top]})()"),'odak',g.evaluate("document.activeElement.outerHTML.slice(0,60)"))
    # kenardan geri
    cdp=c.new_cdp_session(g)
    def kay(x0,x1,y=600):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y}]})
        for i in range(1,9):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/8,'y':y}]});W(15)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});W(500)
    O="[document.querySelector('#dlg').open,document.querySelector('#dt').textContent]"
    kay(200,40);print('ortadan (kapanmamalı)',g.evaluate(O));kay(5,220);print('soldan',g.evaluate(O))
    g.evaluate("show('venue','mercan')");W(400);g.evaluate("show('venue','ruya')");W(500);kay(385,150);print('sağdan, öncekine',g.evaluate(O),g.evaluate("document.querySelector('.vn')?.textContent"))
    g.evaluate("show('fVenue','mercan')");W(400);g.fill('#i-x','yeni yazı');kay(5,220);print('yarım form',g.evaluate(O),toast());g.evaluate("document.querySelector('#dlg').close()");W(300)
    g.evaluate("location.hash='kesfet'");W(700);g.locator('#top .segm').scroll_into_view_if_needed();W(300);g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz5.png'));g.click('#top [data-a=put][data-v=biz]');W(300);print('biz',g.evaluate("[...document.querySelectorAll('#top .sira h3')].map(x=>x.textContent)"));g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz6.png'));g.click('#top [data-a=put][data-v=google]');W(200);print('google',g.evaluate("[...document.querySelectorAll('#top .sira h3')].map(x=>x.textContent)"));g.click('#top [data-a=puall]');W(600);print('tümü',g.evaluate("[...document.querySelectorAll('#venues h3')].slice(0,4).map(x=>x.textContent)"));g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz7.png'));kay(5,220,500);print('liste geri',g.evaluate("document.querySelector('#all').hidden"))
    g.evaluate("location.hash='yonetim'");W(400);g.screenshot(path=os.path.join(tempfile.gettempdir(),'biz8.png'));print('hata',er);b.close()
finally:sv.kill()
