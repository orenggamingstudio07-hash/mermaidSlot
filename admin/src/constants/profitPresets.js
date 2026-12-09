export const PROFIT_MODES = [
  {
    value: 'PROFIT_GUARD',
    label: 'Profit Guard (Recommended)',
    desc: 'Actively defends target house margin and scales down big wins when margin dips.',
  },
  {
    value: 'AGGRESSIVE_PROFIT',
    label: 'Strict Profit Lock',
    desc: 'Strictly caps payouts whenever actual house profit drops below target margin.',
  },
  {
    value: 'BALANCED',
    label: 'Balanced RTP',
    desc: 'Allows natural casino variance while steering long-term RTP to target.',
  },
  {
    value: 'GENEROUS_PROMO',
    label: 'VIP / Promo Mode',
    desc: 'Boosts feature & big-win excitement for player retention within max win cap.',
  },
];

export const QUICK_PROFIT_PRESETS = [
  {
    id: 'strict',
    label: 'Strict House (25%)',
    sub: '75% RTP • Strict Profit Lock',
    targetProfitMarginPercent: 25,
    profitMode: 'AGGRESSIVE_PROFIT',
    hitFrequencyPercent: 22,
    featureTriggerChancePercent: 2.5,
    wildMultiplierChancePercent: 20,
    maxWinMultiplierCap: 50,
  },
  {
    id: 'standard',
    label: 'Standard Casino (12%)',
    sub: '88% RTP • Profit Guard',
    targetProfitMarginPercent: 12,
    profitMode: 'PROFIT_GUARD',
    hitFrequencyPercent: 28,
    featureTriggerChancePercent: 4.5,
    wildMultiplierChancePercent: 30,
    maxWinMultiplierCap: 100,
  },
  {
    id: 'balanced',
    label: 'Balanced Player (8%)',
    sub: '92% RTP • Balanced',
    targetProfitMarginPercent: 8,
    profitMode: 'BALANCED',
    hitFrequencyPercent: 33,
    featureTriggerChancePercent: 6,
    wildMultiplierChancePercent: 38,
    maxWinMultiplierCap: 150,
  },
  {
    id: 'promo',
    label: 'VIP Promo (4%)',
    sub: '96% RTP • Generous Promo',
    targetProfitMarginPercent: 4,
    profitMode: 'GENEROUS_PROMO',
    hitFrequencyPercent: 40,
    featureTriggerChancePercent: 8.5,
    wildMultiplierChancePercent: 48,
    maxWinMultiplierCap: 250,
  },
];
