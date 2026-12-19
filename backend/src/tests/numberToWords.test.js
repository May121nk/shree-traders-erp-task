const { amountToIndianWords } = require('../utils/numberToWords');

describe('numberToWords', () => {
  test('formats zero rupees', () => {
    expect(amountToIndianWords(0)).toBe('Indian Rupees Zero Only');
  });

  test('formats single rupee', () => {
    expect(amountToIndianWords(1)).toBe('Indian Rupee One Only');
  });

  test('formats thousands and paise accurately', () => {
    expect(amountToIndianWords(12450.5)).toBe(
      'Indian Rupees Twelve Thousand Four Hundred Fifty and Fifty Paise Only'
    );
  });

  test('uses Indian Lakh and Crore numbering system', () => {
    expect(amountToIndianWords(125000)).toBe(
      'Indian Rupees One Lakh Twenty Five Thousand Only'
    );
    expect(amountToIndianWords(10203040)).toBe(
      'Indian Rupees One Crore Two Lakh Three Thousand Forty Only'
    );
  });
});
