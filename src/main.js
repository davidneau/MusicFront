import { createApp } from 'vue'
import './styles/theme.css' // avant App : les styles des composants passent par-dessus
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'
import './registerServiceWorker'

// Mode léger (fin de theme.css) : appli télé, navigateur de télé ou appareil à 2 Go de mémoire ou moins.
// Le décor ne bouge plus et les flous ne sont plus recalculés : la vidéo ne saccade plus.
// Pour forcer : localStorage.modeLeger = '1' (activé) ou '0' (désactivé), puis recharger.
function modeLeger() {
  const choix = localStorage.getItem('modeLeger')
  if (choix === '1' || choix === '0') return choix === '1'
  return Boolean(window.Capacitor?.isNativePlatform?.())
    || /\b(Android TV|GoogleTV|AFT[A-Z]|BRAVIA|SMART-TV|SmartTV|Web0S|webOS|Tizen|HbbTV|CrKey)\b/i.test(navigator.userAgent)
    || (navigator.deviceMemory !== undefined && navigator.deviceMemory <= 2)
}
if (modeLeger()) document.documentElement.classList.add('ms-lite')

createApp(App).use(router).use(createPinia()).mount('#app')

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister())
  })

  caches.keys().then((keys) => {
    keys.forEach((k) => caches.delete(k))
  }) 

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('Service Worker enregistré :', reg))
      .catch(err => console.error('Erreur Service Worker :', err))
  });
  window.addEventListener('update', () => {
    // 🔥 important : force reload propre
    window.location.reload()
  })
}