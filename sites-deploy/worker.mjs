/* YKS Birebir Takip — Freebuff Sites Worker girişi.
   Uygulama tamamen istemci tarafında çalışır (localStorage + IndexedDB);
   sunucu tarafı yalnızca dist/ altındaki statik varlıkları sunar. */
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
