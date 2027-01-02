# Sohbeti yerelde dener: kilit, okunmamış, okundu tiki, ilan kartı, gelen mesaj şeridi. Uydurma veri kullanır, canlı veriye dokunmaz.
from playwright.sync_api import sync_playwright
import subprocess,time,json,os,sys,tempfile
K=os.path.dirname(os.path.abspath(__file__));O=sys.argv[1] if len(sys.argv)>1 else tempfile.gettempdir();N=int(time.time()*1000);D=60000
d='d:ben~u1'
S={'venues':{'x':{'name':'Örnek','cat':'kafe','at':1}},'members':{'ben':{'nick':'Mehmet','at':1},'u1':{'nick':'Sedat','dm':True,'at':1},'u2':{'nick':'Elif','dm':True,'at':1},'u3':{'nick':'Kaan','at':1}},
'groups':{'g1':{'name':'Halı saha ve spor','desc':'Maç','uid':'u2','at':1},'g2':{'name':'Aileler ve çocuklar','desc':'Okul','uid':'u2','at':1}},'joins':{'g1~ben':{'group':'g1','uid':'ben','at':1},'g1~u2':{'group':'g1','uid':'u2','at':1}},
'ads':{'a1':{'kind':'ikinciel','title':'Üçlü koltuk, tertemiz','price':450,'area':'JVC','text':'Taşınıyorum.','uid':'u3','at':N-D,'sub':'mobilya','cond':'iyi'},'a2':{'kind':'isveren','title':'Garson aranıyor','sec':'garson','wt':'tam','wp':'fark','price':3500,'text':'.','uid':'u2','at':N-D}},
'msgs':{**{f's{i}':{'room':d,'uid':['ben','u1'][i%2],'text':f'Eski mesaj {i}, biraz uzunca bir yazı olsun','at':N-900*D+i*D} for i in range(30)},'m1':{'room':d,'uid':'ben','text':'Selam','at':N-90*D},'m2':{'room':d,'uid':'ben','text':'Geliyo mu mesaj','at':N-89*D},
 'm3':{'room':d,'uid':'u1','text':'Selam','at':N-9*D},'m4':{'room':d,'uid':'u1','text':'Geliyor ama düzenlenmesi gereken şeyler var','at':N-8*D},'e1':{'room':'d:ben~u2','uid':'ben','text':'Başvurmak istiyorum.','ad':'a2','adt':'Garson aranıyor','at':N-50*D},'g':{'room':'g:g1','uid':'u2','text':'Akşam 21:00 kim var?','at':N-20*D}},
'okundu':{d+'~u1':{'room':d,'uid':'u1','at':N-89*D},d+'~ben':{'room':d,'uid':'ben','at':N-89*D}},'posts':{},'reviews':{}}
sv=subprocess.Popen(['python3','-m','http.server','8197','-d',K+'/../www'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1);ok=True
def bak(ad,a,b=True):
    global ok;ok&=a==b;print('ok  ' if a==b else 'HATA',ad,'' if a==b else (a,b))
try:
 with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='Asia/Dubai',color_scheme='dark' if 'koyu' in sys.argv else 'light');g=c.new_page();g.set_default_timeout(5000);er=[];g.on('pageerror',lambda x:er.append(str(x)));W=g.wait_for_timeout;E=g.evaluate
    g.route('**/config.js',lambda r:r.fulfill(content_type='text/javascript',body='window.BIZ_CONFIG={}'));g.route('**/seed.json',lambda r:r.fulfill(content_type='application/json',body=json.dumps(S)))
    g.route('**/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=open(K+'/../www/app.js').read().rstrip()[:-1]+'\n;Object.assign(window,{show,raw,unread,deg:(c,i,d)=>B.db.change(c,i,d),odalar:()=>RAW.msgs})}'))   # denemeden çağırabilmek için
    sh=lambda n:(W(450),g.screenshot(path=f'{O}/msj{n}.png'))
    g.goto('http://localhost:8197/');g.click('[data-a=guest]');W(900);g.add_style_tag(content='#note{display:none}');sh(1)
    bak('ana ekranda mesaj sayısı',E("document.querySelector('#n-msg').textContent"),'3')
    g.click('.bell[data-a=mesaj]');W(900);bak('mesaj simgesi Sohbet açar',E("!document.querySelector('#s-sohbet').hidden"));bak('okunmamış kişi',E("document.querySelector('#inbox .yn')?.textContent"),'1 okunmamış');bak('okunmamış satır',E("document.querySelectorAll('#inbox .yeni').length"),1);sh(2)
    E("scrollTo(0,120)");y=E('scrollY');g.click('#inbox [data-v=u1]');W(900);sh(3)
    bak('ayraç',E("!!document.querySelector('.yn0')"));bak('okundu tikleri',E("[...document.querySelectorAll('#live .tik')].every(x=>x.classList.contains('ok'))"))
    bak('arka sayfa kilitli',E("getComputedStyle(document.body).position"),'fixed');bak('başlık üstte',E("Math.round(document.querySelector('#dlg .top').getBoundingClientRect().top)"),0)
    bak('en alttaki mesajda',E("(n=>n.scrollHeight-n.scrollTop-n.clientHeight<3)(document.querySelector('#live'))"))
    # klavye: görünen alan küçülünce pencere de küçülür, yazma yeri görünür kalır
    g.focus('#i-m');g.set_viewport_size({'width':390,'height':480});W(500);bak('klavyede yazma yeri dipte',E("Math.round(innerHeight-document.querySelector('.cmp').getBoundingClientRect().bottom)"),0);bak('klavyede son mesaj görünür',E("(n=>n.scrollHeight-n.scrollTop-n.clientHeight<3)(document.querySelector('#live'))"));bak('klavyede başlık görünür',E("document.querySelector('#dlg .top').getBoundingClientRect().top"),0);sh(4)
    g.fill('#i-m','Düzelttim, bir bak');g.click('.snd');W(500);bak('yeni mesaj tek tik',E("[...document.querySelectorAll('#live .tik')].pop().classList.contains('ok')"),False)
    E("([r,t])=>deg('okundu',r+'~u1',{room:r,uid:'u1',at:t})",[d,N+10**9]);W(300);bak('okuyunca çift tik',E("[...document.querySelectorAll('#live .tik')].pop().classList.contains('ok')"));g.set_viewport_size({'width':390,'height':844});sh(5)
    bak('okuduğum yazıldı',E("raw('okundu','d:ben~u1~ben').at>0&&unread('d:ben~u1')"),0)
    E("([t])=>deg('msgs','yeni1',{room:'d:ben~u2',uid:'u2',text:'Yarın görüşmeye gelebilir misin?',at:t})",[N+10**6]);W(400);bak('sohbetteyken şerit',E("[document.querySelector('#mb').hidden,document.querySelector('#mb').dataset.v]"),[False,'u2']);sh(6)
    g.click('#mb');W(700);bak('şerit sohbeti açar',E("document.querySelector('#dt').textContent"),'Elif');bak('ilan kartı balonda',E("document.querySelectorAll('#live .ilk').length"),1);sh(7)
    g.click('#dlg [data-a=close]');W(600);bak('sayfa eski yerinde',E('scrollY'),y);bak('kilit açıldı',E("document.body.style.position"),'')
    E("location.hash='ilanlar'");W(600);E("show('ad','a1')");W(500);g.click('#live [data-a=dm]');W(600);bak('hazır mesaj',E("document.querySelector('#i-m').value"),'Merhaba, “Üçlü koltuk, tertemiz” ilanın için yazıyorum. Hâlâ satılık mı?');bak('ilan bağlı',E("!!document.querySelector('#ilk .ilk')"));sh(8)
    g.click('#ilk .chips button:nth-child(2)');bak('kısa yol',E("document.querySelector('#i-m').value.endsWith('Son fiyat ne olur?')"));g.click('.snd');W(500);bak('ilanla gitti',E("odalar().find(m=>m.room==='d:ben~u3').ad"),'a1');sh(9)
    g.click('#live .ilk');W(500);bak('kart ilanı açar',E("document.querySelector('#dt').textContent"),'Üçlü koltuk, tertemiz');bak('ilan sayfası normal kayar',E("getComputedStyle(document.body).position"),'static')
    E("document.querySelector('#dlg').close()");W(300);E("show('chat','g1')");W(700);sh(10);bak('grupta tik yok',E("document.querySelectorAll('#live .tik').length"),0)
    bak('sayfa hatası',er,[]);print('SONUÇ','hepsi tamam' if ok else 'HATA VAR');b.close()
finally:sv.kill()
