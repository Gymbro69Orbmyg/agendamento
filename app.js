/**
 * ╔══════════════════════════════════════════╗
 * ║   MIMIKYU TAROT — LÓGICA PRINCIPAL       ║
 * ╚══════════════════════════════════════════╝
 * Depende de: config.js  firebase.js
 */

// ── ESTADO GLOBAL ─────────────────────────
let allBookings    = [];
let selectedServices = [];   // array de IDs
let selectedDate   = '';
let selectedTime   = '';
let currentStep    = 1;
let contactType    = '';
let calendarMonth;           // Date com dia=1 do mês exibido

// ── INICIALIZAÇÃO ─────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  calendarMonth = new Date();
  calendarMonth.setDate(1);

  renderHomeServices();
  renderFAQ();
  renderFooter();
  setupContactTypeBtns();

  // Escuta agendamentos em tempo real (Firebase ou local)
  dbEscutarAgendamentos(lista => {
    allBookings = lista;
    // Se o usuário já está no step 3, atualiza os horários
    if (currentStep === 3 && selectedDate) renderTimes();
  });
});

// ═══════════════════════════════════════════
//   HOME — SERVIÇOS
// ═══════════════════════════════════════════
function renderHomeServices() {
  const grid = document.getElementById('homeServicesGrid');
  if (!grid) return;

  const sorted = [...CONFIG.services].sort(
    (a, b) => (b.highlighted ? 1 : 0) - (a.highlighted ? 1 : 0)
  );

  grid.innerHTML = sorted.map(s => `
    <div class="service-card" onclick="openModal('${s.id}')">
      ${s.highlighted ? '<div class="badge-popular">Popular</div>' : ''}
      <div class="service-card-img-wrap">
        <img src="${s.image}" alt="${s.name}"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
        <div class="service-card-icon-fallback" style="display:none">${s.icon || ''}</div>
      </div>
      <div class="service-card-info">
        <div class="service-card-name">${s.name}</div>
        <div class="service-card-desc">${s.description}</div>
        <div class="service-card-price">${s.priceLabel}</div>
      </div>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════
//   MODAL DE SERVIÇO
// ═══════════════════════════════════════════
function openModal(id) {
  const s = CONFIG.services.find(x => x.id === id);
  if (!s) return;

  // Imagem com fallback para ícone
  const img     = document.getElementById('modalImg');
  const imgIcon = document.getElementById('modalImgIcon');
  img.src       = s.image;
  img.alt       = s.name;
  img.style.display    = '';
  imgIcon.textContent  = s.icon || '';
  imgIcon.style.display = 'none';
  img.onerror = () => {
    img.style.display     = 'none';
    imgIcon.style.display = 'flex';
  };

  document.getElementById('modalName').textContent  = s.name;
  document.getElementById('modalPrice').textContent = s.priceLabel;
  document.getElementById('modalDesc').textContent  = s.details || s.description;

  const alreadySelected = selectedServices.includes(s.id);
  const btn     = document.getElementById('modalBtn');
  const addMore = document.getElementById('modalAddMore');

  // Botão principal
  btn.textContent = alreadySelected ? 'Selecionado ✓' : 'Agendar este serviço';
  btn.onclick = () => scheduleThisService(s.id);

  // "Adicionar outro serviço" — aparece se já tem serviço(s) selecionado(s) mas não este
  if (selectedServices.length > 0 && !alreadySelected) {
    addMore.style.display = '';
    addMore.onclick = () => addServiceAndContinue(s.id);
  } else {
    addMore.style.display = 'none';
  }

  document.getElementById('serviceModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('serviceModal').classList.remove('active');
  document.body.style.overflow = '';
}

// Agendar apenas este (reseta seleção anterior)
function scheduleThisService(id) {
  selectedServices = [id];
  closeModal();
  showPage('page-schedule');
  currentStep = 1;
  renderCurrentStep();
}

// Adicionar a uma seleção já existente e continuar
function addServiceAndContinue(id) {
  if (!selectedServices.includes(id)) selectedServices.push(id);
  closeModal();
  showPage('page-schedule');
  currentStep = 1;
  renderCurrentStep();
}

// ═══════════════════════════════════════════
//   FAQ
// ═══════════════════════════════════════════
function renderFAQ() {
  const list = document.getElementById('faqList');
  if (!list) return;

  list.innerHTML = CONFIG.faq.map((item, i) => `
    <div class="faq-item">
      <div class="faq-q" onclick="toggleFaq(${i})">
        <span>${item.q}</span>
        <span class="faq-arrow" id="faqArrow${i}">&#8250;</span>
      </div>
      <div class="faq-a" id="faqA${i}" style="display:none">${item.a}</div>
    </div>
  `).join('');
}

function toggleFaq(i) {
  const a     = document.getElementById('faqA' + i);
  const arrow = document.getElementById('faqArrow' + i);
  const open  = a.style.display !== 'none';
  a.style.display     = open ? 'none' : 'block';
  arrow.style.transform = open ? '' : 'rotate(90deg)';
}

// ═══════════════════════════════════════════
//   FOOTER
// ═══════════════════════════════════════════
function renderFooter() {
  const links = document.getElementById('footerLinks');
  if (!links) return;

  const items = [];
  if (CONFIG.owner.whatsappNumber)
    items.push(`<a href="https://wa.me/${CONFIG.owner.whatsappNumber}" target="_blank" class="footer-link">WhatsApp</a>`);
  if (CONFIG.owner.tiktokUrl)
    items.push(`<a href="${CONFIG.owner.tiktokUrl}" target="_blank" class="footer-link">TikTok</a>`);
  if (CONFIG.owner.instagramUrl)
    items.push(`<a href="${CONFIG.owner.instagramUrl}" target="_blank" class="footer-link">Instagram</a>`);

  links.innerHTML = items.join('');
}

// ═══════════════════════════════════════════
//   NAVEGAÇÃO ENTRE PÁGINAS
// ═══════════════════════════════════════════
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

function goHome() {
  showPage('page-home');
}

function startFlow() {
  selectedServices = [];
  selectedDate     = '';
  selectedTime     = '';
  currentStep      = 1;
  contactType      = '';
  showPage('page-schedule');
  renderCurrentStep();
}

function goToSchedule() {
  showPage('page-schedule');
  renderCurrentStep();
}

// ═══════════════════════════════════════════
//   CONTROLE DE STEPS
// ═══════════════════════════════════════════
function updateProgress() {
  document.getElementById('stepNum').textContent       = currentStep;
  document.getElementById('progressFill').style.width  = (currentStep * 25) + '%';
}

function renderCurrentStep() {
  updateProgress();
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('step' + i);
    if (el) el.style.display = i === currentStep ? '' : 'none';
  }
  if (currentStep === 1) renderStep1();
  if (currentStep === 2) renderCalendar();
  if (currentStep === 3) renderTimes();
  window.scrollTo(0, 0);
}

function nextStep() {
  if (!validateStep(currentStep)) return;
  if (currentStep === 4) { goToSummary(); return; }
  currentStep++;
  renderCurrentStep();
}

function prevStep() {
  if (currentStep === 1) { goHome(); return; }
  currentStep--;
  renderCurrentStep();
}

function validateStep(step) {
  const err = document.getElementById('err' + step);
  if (err) err.textContent = '';

  if (step === 1 && selectedServices.length === 0) {
    if (err) err.textContent = 'Escolha pelo menos um serviço.';
    return false;
  }
  if (step === 2 && !selectedDate) {
    if (err) err.textContent = 'Escolha uma data.';
    return false;
  }
  if (step === 3 && !selectedTime) {
    if (err) err.textContent = 'Escolha um horário.';
    return false;
  }
  if (step === 4) {
    const name    = document.getElementById('inputName').value.trim();
    const contact = document.getElementById('inputContact').value.trim();
    if (!name)        { if (err) err.textContent = 'Informe seu nome.';             return false; }
    if (!contactType) { if (err) err.textContent = 'Escolha o meio de contato.';   return false; }
    if (!contact)     { if (err) err.textContent = 'Informe seu contato.';         return false; }
  }
  return true;
}

// ═══════════════════════════════════════════
//   STEP 1 — ESCOLHA DE SERVIÇOS
// ═══════════════════════════════════════════
function renderStep1() {
  const grid = document.getElementById('servicesPickGrid');
  if (!grid) return;

  const sorted = [...CONFIG.services].sort(
    (a, b) => (b.highlighted ? 1 : 0) - (a.highlighted ? 1 : 0)
  );

  grid.innerHTML = sorted.map(s => `
    <div class="pick-service-card ${selectedServices.includes(s.id) ? 'selected' : ''}"
         onclick="toggleServicePick('${s.id}')">
      ${s.highlighted ? '<div class="badge-popular">Popular</div>' : ''}
      <div class="pick-service-name">${s.name}</div>
      <div class="pick-service-price">${s.priceLabel}</div>
      <div class="pick-check">&#10003;</div>
    </div>
  `).join('');
}

function toggleServicePick(id) {
  const idx = selectedServices.indexOf(id);
  if (idx === -1) selectedServices.push(id);
  else selectedServices.splice(idx, 1);
  renderStep1();
}

// ═══════════════════════════════════════════
//   STEP 2 — CALENDÁRIO
// ═══════════════════════════════════════════
const MONTH_NAMES = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];
const DAY_NAMES = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

function renderCalendar() {
  const year  = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  document.getElementById('calMonth').textContent = MONTH_NAMES[month] + ' ' + year;

  const today     = new Date(); today.setHours(0,0,0,0);
  const firstDay  = new Date(year, month, 1).getDay();
  const daysTotal = new Date(year, month + 1, 0).getDate();

  let html = DAY_NAMES.map(d => `<div class="cal-day-header">${d}</div>`).join('');

  for (let i = 0; i < firstDay; i++) html += '<div></div>';

  for (let d = 1; d <= daysTotal; d++) {
    const dateStr  = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const thisDate = new Date(year, month, d);
    const isPast   = thisDate < today;
    const isSel    = selectedDate === dateStr;

    html += `<div class="cal-day ${isPast ? 'past' : ''} ${isSel ? 'selected' : ''}"
      onclick="${isPast ? '' : `selectDate('${dateStr}')`}">${d}</div>`;
  }

  document.getElementById('calGrid').innerHTML = html;
}

function prevMonth() {
  calendarMonth.setMonth(calendarMonth.getMonth() - 1);
  renderCalendar();
}
function nextMonth() {
  calendarMonth.setMonth(calendarMonth.getMonth() + 1);
  renderCalendar();
}
function selectDate(d) {
  selectedDate = d;
  selectedTime = '';
  renderCalendar();
  const err = document.getElementById('err2');
  if (err) err.textContent = '';
}

// ═══════════════════════════════════════════
//   STEP 3 — HORÁRIOS
// ═══════════════════════════════════════════
function renderTimes() {
  const grid  = document.getElementById('timeGrid');
  const label = document.getElementById('selectedDateLabel');

  if (label && selectedDate) {
    const [y, m, d] = selectedDate.split('-');
    label.textContent = `${d}/${m}/${y}`;
  }

  const now = new Date();
  const [selY, selM, selD] = selectedDate.split('-').map(Number);
  const isToday = now.getFullYear() === selY
               && (now.getMonth()+1) === selM
               && now.getDate() === selD;

  grid.innerHTML = CONFIG.availableTimes.map(t => {
    const [h] = t.split(':').map(Number);
    // Horário já passou: se for hoje e já passou da hora
    const isPast   = isToday && now.getHours() >= h;
    // Horário ocupado: já tem agendamento confirmado para essa data/hora
    const isBooked = dbVerificarOcupado(allBookings, selectedDate, t);
    const disabled = isPast || isBooked;
    const isSel    = selectedTime === t;

    return `<div class="time-slot ${disabled ? 'disabled' : ''} ${isSel ? 'selected' : ''}"
      onclick="${disabled ? '' : `selectTime('${t}')`}">
      ${t}
      ${isBooked ? '<br><small>Ocupado</small>'  : ''}
      ${isPast   ? '<br><small>Encerrado</small>' : ''}
    </div>`;
  }).join('');
}

function selectTime(t) {
  selectedTime = t;
  renderTimes();
  const err = document.getElementById('err3');
  if (err) err.textContent = '';
}

// ═══════════════════════════════════════════
//   STEP 4 — DADOS DO CLIENTE
//   (1 campo nome + seletor de rede + 1 campo contato)
// ═══════════════════════════════════════════
function setupContactTypeBtns() {
  const labels       = { whatsapp:'Número do WhatsApp', instagram:'Usuário do Instagram', tiktok:'Usuário do TikTok' };
  const placeholders = { whatsapp:'Ex: 55 11 99999-0000', instagram:'@usuario', tiktok:'@usuario' };

  document.querySelectorAll('.contact-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.contact-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      contactType = btn.dataset.type;

      document.getElementById('contactInputLabel').textContent  = labels[contactType]       || 'Seu contato';
      document.getElementById('inputContact').placeholder        = placeholders[contactType] || '';
      document.getElementById('inputContact').focus();
    });
  });
}

// ═══════════════════════════════════════════
//   RESUMO
// ═══════════════════════════════════════════
function goToSummary() {
  const name    = document.getElementById('inputName').value.trim();
  const contact = document.getElementById('inputContact').value.trim();

  const serviceNames = selectedServices
    .map(id => CONFIG.services.find(s => s.id === id)?.name)
    .filter(Boolean).join(', ');
  const total = selectedServices.reduce(
    (sum, id) => sum + (CONFIG.services.find(s => s.id === id)?.price || 0), 0
  );

  const [y, m, d] = selectedDate.split('-');

  document.getElementById('sumService').textContent = serviceNames;
  document.getElementById('sumDate').textContent    = `${d}/${m}/${y}`;
  document.getElementById('sumTime').textContent    = selectedTime;
  document.getElementById('sumName').textContent    = name;
  document.getElementById('sumContact').textContent = contactType.toUpperCase() + ': ' + contact;
  document.getElementById('sumPrice').textContent   = 'R$' + total;

  showPage('page-summary');
}

// ═══════════════════════════════════════════
//   FINALIZAR — salva no banco de dados
// ═══════════════════════════════════════════
async function finalizar() {
  const btn = document.getElementById('confirmBtn');
  btn.disabled    = true;
  btn.textContent = 'Salvando...';

  const name    = document.getElementById('inputName').value.trim();
  const contact = document.getElementById('inputContact').value.trim();
  const total   = selectedServices.reduce(
    (sum, id) => sum + (CONFIG.services.find(s => s.id === id)?.price || 0), 0
  );

  const agendamento = {
    servicos:      selectedServices,
    servicosNomes: selectedServices
      .map(id => CONFIG.services.find(s => s.id === id)?.name)
      .filter(Boolean),
    data:         selectedDate,
    hora:         selectedTime,
    nome:         name,
    tipoContato:  contactType,
    contato:      contact,
    total,
  };

  try {
    await dbCriarAgendamento(agendamento);
    showPage('page-done');
  } catch (e) {
    btn.disabled    = false;
    btn.textContent = 'Confirmar ✓';
    alert('Erro ao salvar. Tente novamente.');
    console.error(e);
  }
}
