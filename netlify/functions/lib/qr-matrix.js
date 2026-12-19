'use strict';
const QRCode = require('qrcode');

function generateModules(url, minVersion = 1) {
  if (typeof url !== 'string' || url.length === 0) throw new TypeError('url must be a non-empty string');
  const qr = QRCode.create(url, { errorCorrectionLevel: 'H' });
  if (qr.version >= minVersion) return qr.modules;
  return QRCode.create(url, { errorCorrectionLevel: 'H', version: minVersion }).modules;
}

function generateMatrix(url) {
  const modules = generateModules(url);
  const N = modules.size;
  const matrix = [];
  for (let row = 0; row < N; row++) {
    const rowArr = [];
    for (let col = 0; col < N; col++) {
      rowArr.push(!!modules.get(row, col));
    }
    matrix.push(rowArr);
  }
  return matrix;
}

module.exports = { generateMatrix, generateModules };
