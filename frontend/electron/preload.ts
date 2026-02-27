// electron/preload.ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {

  dashboard: {
  getStats: () => ipcRenderer.invoke('db:dashboard:getStats'),
 
  interventi: {
    getAll: () => ipcRenderer.invoke('db:interventi:getAll'),
    add: (i: any) => ipcRenderer.invoke('db:interventi:add', i),
    update: (i: any) => ipcRenderer.invoke('db:interventi:update', i),
    toggleStato: (id: number) => ipcRenderer.invoke('db:interventi:toggleStato', id),
    delete: (id: number) => ipcRenderer.invoke('db:interventi:delete', id),
  },
},

  // Categorie
  categorie: {
    getAll: () => ipcRenderer.invoke('db:categorie:getAll'),
    add: (nome: string) => ipcRenderer.invoke('db:categorie:add', nome),
    delete: (id: number) => ipcRenderer.invoke('db:categorie:delete', id),
  },

  // Componenti
  componenti: {
    getAll: () => ipcRenderer.invoke('db:componenti:getAll'),
    getById: (id: number) => ipcRenderer.invoke('db:componenti:getById', id),
    search: (query: string) => ipcRenderer.invoke('db:componenti:search', query),
    getByCategoria: (cat: string) => ipcRenderer.invoke('db:componenti:getByCategoria', cat),
    add: (comp: any) => ipcRenderer.invoke('db:componenti:add', comp),
    update: (comp: any) => ipcRenderer.invoke('db:componenti:update', comp),
    delete: (id: number) => ipcRenderer.invoke('db:componenti:delete', id),
    updateQuantita: (id: number, qta: number) => ipcRenderer.invoke('db:componenti:updateQuantita', id, qta),
    importExcel: () => ipcRenderer.invoke('db:componenti:importExcel'),
  },

  // Assemblaggi
  assemblaggi: {
    getAll: () => ipcRenderer.invoke('db:assemblaggi:getAll'),
    create: (assemblaggio: any) => ipcRenderer.invoke('db:assemblaggi:create', assemblaggio),
    update: (assemblaggio: any) => ipcRenderer.invoke('db:assemblaggi:update', assemblaggio),
    delete: (id: number) => ipcRenderer.invoke('db:assemblaggi:delete', id),
    selectImage: () => ipcRenderer.invoke('db:assemblaggi:selectImage'),
    getImageBase64: (path: string) => ipcRenderer.invoke('db:assemblaggi:getImageBase64', path),
  },

  // Clienti
  clienti: {
    getAll: () => ipcRenderer.invoke('db:clienti:getAll'),
    getById: (id: number) => ipcRenderer.invoke('db:clienti:getById', id),
    search: (query: string) => ipcRenderer.invoke('db:clienti:search', query),
    add: (cliente: any) => ipcRenderer.invoke('db:clienti:add', cliente),
    update: (cliente: any) => ipcRenderer.invoke('db:clienti:update', cliente),
    delete: (id: number) => ipcRenderer.invoke('db:clienti:delete', id),
  },

  // Vendite
  vendite: {
    getAll: () => ipcRenderer.invoke('db:vendite:getAll'),
    getByCliente: (clienteId: number) => ipcRenderer.invoke('db:vendite:getByCliente', clienteId),
    create: (vendita: any) => ipcRenderer.invoke('db:vendite:create', vendita),
    update: (vendita: any) => ipcRenderer.invoke('db:vendite:update', vendita), 
    delete: (id: number) => ipcRenderer.invoke('db:vendite:delete', id),
  },

  movimenti: {
    getAll: (limit?: number) => ipcRenderer.invoke('db:movimenti:getAll', limit),
    getByEntita: (entita: string, entitaId: number) => ipcRenderer.invoke('db:movimenti:getByEntita', entita, entitaId),
    search: (query: string) => ipcRenderer.invoke('db:movimenti:search', query),
  },

  todos: {
  getAll: () => ipcRenderer.invoke('db:todos:getAll'),
  add: (todo: any) => ipcRenderer.invoke('db:todos:add', todo),
  update: (todo: any) => ipcRenderer.invoke('db:todos:update', todo),
  toggleStato: (id: number, stato: string) => ipcRenderer.invoke('db:todos:toggleStato', id, stato),
  delete: (id: number) => ipcRenderer.invoke('db:todos:delete', id),
 },
  listaSpesa: {
    getAll: () => ipcRenderer.invoke('db:listaSpesa:getAll'),
    add: (item: any) => ipcRenderer.invoke('db:listaSpesa:add', item),
    toggle: (id: number, completato: boolean) => ipcRenderer.invoke('db:listaSpesa:toggle', id, completato),
    delete: (id: number) => ipcRenderer.invoke('db:listaSpesa:delete', id),
    generaDaScorte: () => ipcRenderer.invoke('db:listaSpesa:generaDaScorte'),
    svuotaCompletati: () => ipcRenderer.invoke('db:listaSpesa:svuotaCompletati'),
  },

  auth: {
  login: (username: string, password: string) => ipcRenderer.invoke('db:auth:login', username, password),
  cambiaPassword: (userId: number, vecchia: string, nuova: string) => ipcRenderer.invoke('db:auth:cambiaPassword', userId, vecchia, nuova),
  setCurrentUser: (user: any) => ipcRenderer.invoke('db:auth:setCurrentUser', user),
},
  utenti: {
    getAll: () => ipcRenderer.invoke('db:utenti:getAll'),
    add: (utente: any) => ipcRenderer.invoke('db:utenti:add', utente),
    update: (utente: any) => ipcRenderer.invoke('db:utenti:update', utente),
    resetPassword: (userId: number, password: string) => ipcRenderer.invoke('db:utenti:resetPassword', userId, password),
    delete: (id: number) => ipcRenderer.invoke('db:utenti:delete', id),
  },

  fornitori: {
    getAll: () => ipcRenderer.invoke('db:fornitori:getAll'),
    add: (f: any) => ipcRenderer.invoke('db:fornitori:add', f),
    update: (f: any) => ipcRenderer.invoke('db:fornitori:update', f),
    delete: (id: number) => ipcRenderer.invoke('db:fornitori:delete', id),
    search: (query: string) => ipcRenderer.invoke('db:fornitori:search', query),
  },

  interventi: {
    getAll: () => ipcRenderer.invoke('db:interventi:getAll'),
    add: (i: any) => ipcRenderer.invoke('db:interventi:add', i),
    update: (i: any) => ipcRenderer.invoke('db:interventi:update', i),
    toggleStato: (id: number) => ipcRenderer.invoke('db:interventi:toggleStato', id),
    delete: (id: number) => ipcRenderer.invoke('db:interventi:delete', id),
  },

  cespiti: {
    getAll: () => ipcRenderer.invoke('db:cespiti:getAll'),
    add: (c: any) => ipcRenderer.invoke('db:cespiti:add', c),
    update: (c: any) => ipcRenderer.invoke('db:cespiti:update', c),
    delete: (id: number) => ipcRenderer.invoke('db:cespiti:delete', id),
    importa: (lista: any[]) => ipcRenderer.invoke('db:cespiti:importa', lista),
  },

});
