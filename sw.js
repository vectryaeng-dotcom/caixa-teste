// Guarda as telas do app no aparelho. Os dados da planilha não passam por aqui.
// Os apps da Vectrya dividem o mesmo endereço: cada um só mexe na caixa com o nome da sua pasta.
const MINHA = 'gestao|' + self.registration.scope + '|', CAIXA = MINHA + '1', ESPERA_MS = 1500
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(MINHA) && k !== CAIXA).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('state')) return // a volta do login não é guardada
  const guardado = () => caches.open(CAIXA).then((c) => c.match(e.request))
  const buscar = (opcoes) => fetch(e.request, opcoes).then(async (r) => {
    if (r.ok) { const copia = r.clone(); await caches.open(CAIXA).then((c) => c.put(e.request, copia)).catch(() => {}) }
    return r
  })
  // Os arquivos de assets/ mudam de nome a cada versão: o que já está no aparelho serve na hora.
  if (u.pathname.includes('/assets/')) return e.respondWith(guardado().then((c) => c || buscar()))
  // O resto vem da internet para receber versões novas, mas não espera uma conexão lenta.
  // 'no-cache' confere com o site: sem isso, o navegador repete a página antiga por 10 minutos.
  const rede = buscar({ cache: 'no-cache' })
  e.waitUntil(rede.catch(() => {}))
  e.respondWith(Promise.race([
    rede,
    new Promise((pronto) => setTimeout(() => guardado().then((c) => c && pronto(c)), ESPERA_MS)),
  ]).catch(async () => (await guardado()) || Response.error()))
})
