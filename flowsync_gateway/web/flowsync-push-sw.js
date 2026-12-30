const CACHE='flowsync-shell-dev-v3';
const CORE=['./','index.html','flutter_bootstrap.js','flowsync_push.js','main.dart.js','assets/FontManifest.json','assets/AssetManifest.bin.json','assets/assets/fonts/NotoSansThai.ttf','canvaskit/canvaskit.js','canvaskit/canvaskit.wasm','canvaskit/chromium/canvaskit.js','canvaskit/chromium/canvaskit.wasm'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE);const response=await fetch(new URL('assets/FontManifest.json',self.registration.scope));if(!response.ok)throw new Error('Font manifest unavailable');const fonts=await response.json();await cache.addAll(fonts.flatMap(f=>f.fonts.map(font=>'assets/'+font.asset)));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys()){if(key.startsWith('flowsync-shell-')&&key!==CACHE)await caches.delete(key);}await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/api/'))return;
 const scope=self.registration.scope;
 const shell=request.mode==='navigate'||CORE.some(path=>new URL(path,scope).pathname===url.pathname)||['assets/','canvaskit/','icons/'].some(path=>url.pathname.startsWith(new URL(path,scope).pathname));
 if(!shell)return;
 event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;}).catch(async()=>{const saved=await caches.match(request);if(saved)return saved;if(request.mode==='navigate')return caches.match(new URL('./',self.registration.scope));throw new Error('ยังไม่มีไฟล์นี้ใน cache ออฟไลน์');}));
});
self.addEventListener('push',event=>{
 let data;try{data=event.data.json();}catch(_){data=null;}
 if(!data||typeof data!=='object'||Array.isArray(data))data={};
 const text=(value,fallback)=>typeof value==='string'&&value.trim()?value:fallback;
 const incidentId=typeof data.incident_id==='string'?data.incident_id:null;
 const notificationId=typeof data.notification_id==='string'?data.notification_id:null;
 const kind=typeof data.kind==='string'?data.kind:null;
 event.waitUntil(self.registration.showNotification(text(data.title,'FlowSync'),{body:text(data.body,'มีข้อมูลใหม่ กรุณาเปิดแอปตรวจสถานะล่าสุด'),tag:'flowsync-'+(incidentId||notificationId||'update'),data:{incident_id:incidentId,notification_id:notificationId,kind},renotify:true}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL('./',self.registration.scope);if(['record_cancelled','record_revised'].includes(event.notification.data?.kind))target.searchParams.set('page','history');else if(event.notification.data?.kind==='calibration_required')target.searchParams.set('page','work');else if(event.notification.data?.incident_id && !String(event.notification.data?.kind||'').startsWith('routine'))target.searchParams.set('incident',event.notification.data.incident_id);
 // Never navigate an existing page: a form may have unsaved edits or an
 // in-flight local draft write. Opening a separate window preserves its state.
 event.waitUntil(self.clients.openWindow(target.href));
});
