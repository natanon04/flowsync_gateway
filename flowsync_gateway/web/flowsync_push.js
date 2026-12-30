/* Cache the app shell independently from notification permission. Business API
   responses are never cached by this service worker. */
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('flowsync-push-sw.js', document.baseURI),
      {scope: new URL('./', document.baseURI).pathname})
      .catch(error => console.warn('FlowSync offline shell unavailable', error.name));
  });
}
/* Called only by an explicit user gesture. No automatic permission requests. */
window.flowsyncPushPermission = function () {
  if (!window.isSecureContext || !('serviceWorker' in navigator) ||
      !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return ['granted', 'denied', 'default'].includes(Notification.permission)
    ? Notification.permission : 'unknown';
};
window.flowsyncEnablePush = async function (publicKey) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    throw new Error('Web Push ยังใช้ไม่ได้ในบริบทนี้ บน iPhone ให้เพิ่มเว็บลง Home Screen ก่อน');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('ยังไม่ได้รับสิทธิ์แจ้งเตือนจากอุปกรณ์');
  const registration = await navigator.serviceWorker.register(new URL('flowsync-push-sw.js', document.baseURI), {scope: new URL('./', document.baseURI).pathname});
  await navigator.serviceWorker.ready;
  const padding = '='.repeat((4 - publicKey.length % 4) % 4);
  const decoded = atob((publicKey + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const applicationServerKey = Uint8Array.from(decoded, c => c.charCodeAt(0));
  let subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const existingKey = subscription.options && subscription.options.applicationServerKey;
    if (!existingKey) {
      throw new Error('ตรวจสอบการลงทะเบียนแจ้งเตือนเดิมไม่ได้ กรุณาติดต่อผู้ดูแลก่อนลงทะเบียนอีกครั้ง');
    }
    const existingBytes = new Uint8Array(existingKey);
    if (existingBytes.length !== applicationServerKey.length ||
        !existingBytes.every((byte, index) => byte === applicationServerKey[index])) {
      throw new Error('การลงทะเบียนแจ้งเตือนเดิมไม่ตรงกับบริการปัจจุบัน กรุณาติดต่อผู้ดูแล');
    }
  } else {
    subscription = await registration.pushManager.subscribe({userVisibleOnly:true, applicationServerKey});
  }
  return JSON.stringify(subscription.toJSON());
};
