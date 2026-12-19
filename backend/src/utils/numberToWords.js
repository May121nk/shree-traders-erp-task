const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const rem = n % 10;
  return rem ? `${TENS[ten]} ${ONES[rem]}` : TENS[ten];
}

function threeDigitsToWords(n) {
  if (n === 0) return '';
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rem) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function integerToIndianWords(num) {
  if (num === 0) return 'Zero';
  const parts = [];

  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;

  if (crore) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (num) parts.push(threeDigitsToWords(num));

  return parts.join(' ').trim();
}

function amountToIndianWords(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 'Indian Rupees Zero Only';
  }

  const rounded = Math.round(numeric * 100);
  const rupees = Math.floor(rounded / 100);
  const paise = rounded % 100;

  const rupeeWords = integerToIndianWords(rupees);
  const rupeeLabel = rupees === 1 ? 'Rupee' : 'Rupees';

  if (paise > 0) {
    const paiseWords = twoDigitsToWords(paise);
    return `Indian ${rupeeLabel} ${rupeeWords} and ${paiseWords} Paise Only`;
  }

  return `Indian ${rupeeLabel} ${rupeeWords} Only`;
}

module.exports = { amountToIndianWords };
