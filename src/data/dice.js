export const COLORS = {
  red:    { name: '红', label: '攻击', hex: 0xc2453f, css: '#c2453f' },
  blue:   { name: '蓝', label: '防御', hex: 0x4d80b8, css: '#4d80b8' },
  green:  { name: '绿', label: '技巧', hex: 0x5c9e70, css: '#5c9e70' },
  purple: { name: '紫', label: '万能', hex: 0x8a6bb5, css: '#8a6bb5' }
};

export function createDiceSet() {
  return [
    { color: 'red',   faces: 6, blocked: false },
    { color: 'blue',  faces: 6, blocked: false },
    { color: 'green', faces: 6, blocked: false }
  ];
}
