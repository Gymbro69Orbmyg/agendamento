/**
 * ╔══════════════════════════════════════════════════════╗
 * ║   MIMIKYU TAROT — BANCO DE DADOS (Firebase)          ║
 * ║                                                        ║
 * ║   Esse arquivo conecta o site a um banco de dados     ║
 * ║   gratuito na nuvem (Firebase Realtime Database).     ║
 * ║   É necessário porque o site é estático (GitHub       ║
 * ║   Pages) e não tem servidor próprio.                  ║
 * ║                                                        ║
 * ║   COMO CONFIGURAR (gratuito, ~5 minutos):              ║
 * ║   1. Acesse https://console.firebase.google.com        ║
 * ║   2. Crie um projeto novo (qualquer nome)               ║
 * ║   3. No menu lateral: Build > Realtime Database         ║
 * ║      → Criar banco de dados → modo "teste"              ║
 * ║   4. No menu lateral: ⚙️ Configurações do projeto       ║
 * ║      → role até "Seus apps" → ícone </> (Web)            ║
 * ║      → copie o objeto firebaseConfig e cole abaixo       ║
 * ║   5. Em Realtime Database > Regras, cole:                ║
 * ║      {                                                    ║
 * ║        "rules": {                                         ║
 * ║          "agendamentos": { ".read": true, ".write": true }║
 * ║        }                                                   ║
 * ║      }                                                     ║
 * ║                                                              ║
 * ║   Enquanto não configurar, o site funciona normalmente,      ║
 * ║   mas os agendamentos ficam salvos só neste navegador        ║
 * ║   (modo local de emergência) — a tela de admin nesse caso    ║
 * ║   só mostra o que foi agendado neste mesmo aparelho.          ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── COLE AQUI A CONFIGURAÇÃO DO SEU PROJETO FIREBASE ──
const firebaseConfig = {
  apiKey:            "",
  authDomain:        "",
  databaseURL:        "",
  projectId:          "",
  storageBucket:      "",
  messagingSenderId:  "",
  appId:              "",
};

const FIREBASE_ENABLED = !!firebaseConfig.databaseURL;

let _fbApp = null;
let _fbDb  = null;

function fbInit() {
  if (!FIREBASE_ENABLED) return false;
  if (_fbApp) return true;
  try {
    _fbApp = firebase.initializeApp(firebaseConfig);
    _fbDb  = firebase.database();
    return true;
  } catch (e) {
    console.warn('Firebase não inicializou, usando modo local.', e);
    return false;
  }
}

// ══════════════════════════════════════════════
//   API DE AGENDAMENTOS
//   (usa Firebase se configurado, senão localStorage)
// ══════════════════════════════════════════════

const LOCAL_KEY = 'mimikyuAgendamentos';

function _readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); }
  catch (e) { return {}; }
}
function _writeLocal(data) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); }
  catch (e) { /* ignora */ }
}

/**
 * Salva um novo agendamento.
 * Retorna uma Promise que resolve com o id criado.
 */
function dbCriarAgendamento(agendamento) {
  agendamento.status = 'agendado'; // agendado | cancelado | concluido
  agendamento.criadoEm = Date.now();

  if (fbInit()) {
    const ref = _fbDb.ref('agendamentos').push();
    agendamento.id = ref.key;
    return ref.set(agendamento).then(() => agendamento.id);
  }

  // modo local
  const all = _readLocal();
  const id = 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  agendamento.id = id;
  all[id] = agendamento;
  _writeLocal(all);
  return Promise.resolve(id);
}

/**
 * Escuta agendamentos em tempo real.
 * callback recebe um array de agendamentos sempre que algo muda.
 */
function dbEscutarAgendamentos(callback) {
  if (fbInit()) {
    _fbDb.ref('agendamentos').on('value', snap => {
      const val = snap.val() || {};
      callback(Object.values(val));
    });
    return;
  }

  // modo local: sem evento em tempo real entre abas diferentes,
  // então simulamos lendo de novo a cada poucos segundos
  const tick = () => callback(Object.values(_readLocal()));
  tick();
  setInterval(tick, 3000);
}

/**
 * Atualiza o status de um agendamento (cancelado / concluído).
 */
function dbAtualizarStatus(id, status) {
  if (fbInit()) {
    return _fbDb.ref('agendamentos/' + id).update({ status });
  }
  const all = _readLocal();
  if (all[id]) {
    all[id].status = status;
    _writeLocal(all);
  }
  return Promise.resolve();
}

/**
 * Verifica se um horário específico está ocupado
 * (considera só agendamentos com status "agendado").
 */
function dbVerificarOcupado(lista, data, hora) {
  return lista.some(a => a.status === 'agendado' && a.data === data && a.hora === hora);
}

if (typeof module !== 'undefined') {
  module.exports = { dbCriarAgendamento, dbEscutarAgendamentos, dbAtualizarStatus, dbVerificarOcupado };
}
