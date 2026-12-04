const dateInput = document.getElementById('date');
const propInput = document.getElementById('property');
const form = document.getElementById('controls');
const copyBtn = document.getElementById('copyBtn');
const copyStatus = document.getElementById('copyStatus');
const tgMessage = document.getElementById('tgMessage');
const jsonOut = document.getElementById('jsonOut');
const kpiOcc = document.getElementById('kpiOcc');
const kpiOccSub = document.getElementById('kpiOccSub');
const kpiMove = document.getElementById('kpiMove');
const kpiRev = document.getElementById('kpiRev');
const kpiRevSub = document.getElementById('kpiRevSub');
const kpiBook = document.getElementById('kpiBook');
const kpiAlert = document.getElementById('kpiAlert');

function todayWib() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function fmtRupiah(n) {
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

let lastText = '';

async function loadReport() {
  const d = dateInput.value || todayWib();
  const prop = propInput.value.trim() || 'Villa Senja';
  tgMessage.textContent = 'Menghitung laporan…';
  try {
    const res = await fetch(`/api/report?date=${encodeURIComponent(d)}&property=${encodeURIComponent(prop)}`);
    const data = await res.json();
    if (!res.ok || !data.ok) {
      tgMessage.textContent = data.error || 'Gagal memuat laporan.';
      return;
    }
    const r = data.report;
    lastText = data.formattedText;
    tgMessage.textContent = data.formattedText;
    kpiOcc.textContent = `${r.occupancyPct}%`;
    kpiOccSub.textContent = `${r.occupied} dari ${r.roomCount} kamar terisi`;
    kpiMove.textContent = `${r.checkIns} / ${r.checkOuts}`;
    kpiRev.textContent = fmtRupiah(r.revenueYesterday);
    kpiRevSub.textContent =
      r.revenueDeltaPct === null
        ? 'Minggu lalu: Rp 0'
        : `${r.revenueDeltaPct >= 0 ? '↑' : '↓'} ${Math.abs(r.revenueDeltaPct)}% vs minggu lalu`;
    kpiBook.textContent = `${r.newBookings} baru`;
    kpiAlert.textContent =
      r.overduePayments > 0
        ? `${r.overduePayments} pembayaran tertunda >24 jam`
        : 'Tidak ada pembayaran tertunda';
    jsonOut.textContent = JSON.stringify(r, null, 2);
  } catch {
    tgMessage.textContent = 'Gagal menghubungi API laporan.';
  }
}

dateInput.value = todayWib();
form.addEventListener('submit', (e) => {
  e.preventDefault();
  void loadReport();
});
copyBtn.addEventListener('click', async () => {
  if (!lastText) return;
  try {
    await navigator.clipboard.writeText(lastText);
    copyStatus.textContent = 'Tersalin!';
    setTimeout(() => {
      copyStatus.textContent = '';
    }, 1800);
  } catch {
    copyStatus.textContent = '';
  }
});

void loadReport();
