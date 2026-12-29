// Memuat skrip dashboard di node untuk uji
global.window = global; global.JSZip = require(require('path').join(__dirname, '../js/vendor/jszip.min.js'));
['js/data/profil.js','js/data/aria.js','js/mesin/inti.js','js/mesin/pustaka.js','js/mesin/indeks.js','js/mesin/rujukan.js','js/mesin/registri.js','js/mesin/kontrak.js','js/mesin/mutu.js','js/mesin/rps.js','js/mesin/pdf.js','js/mesin/prompt.js','js/mesin/prompt-mutu.js','js/mesin/keuangan.js','js/mesin/proyek.js','js/mesin/ekspor.js','js/mesin/konsep.js','js/mesin/instrumen.js','js/mesin/telaah.js','js/mesin/kualitatif.js','js/mesin/scite.js'].forEach((f)=>{ try { require(require('path').join(__dirname, '..', f)); } catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
module.exports = global.MAS;
