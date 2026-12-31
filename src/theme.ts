// Design tokens from docs/source/DESIGN.md v2.0 (warm ivory, forest green, warm orange).
export interface Theme {
  bg: string; surface: string; surfaceRaised: string; surfaceSoft: string;
  text: string; text2: string; text3: string; border: string;
  primary: string; primaryPressed: string; primaryTint: string;
  positive: string; positiveTint: string; negative: string; negativeTint: string;
  warning: string; danger: string; onPrimary: string; hero: string; dark: boolean;
}
export const light: Theme = {
  bg: '#F7F3EA', surface: '#FFFCF6', surfaceRaised: '#FFFFFF', surfaceSoft: '#F0EEE5',
  text: '#172820', text2: '#69766E', text3: '#89938B', border: '#E7E1D6',
  primary: '#086143', primaryPressed: '#064D36', primaryTint: '#E1EFE7',
  positive: '#08744D', positiveTint: '#E2F1E8', negative: '#C35D1D', negativeTint: '#FBEBDD',
  warning: '#946116', danger: '#B64032', onPrimary: '#FFFFFF', hero: '#086143', dark: false,
};
export const dark: Theme = {
  bg: '#101A15', surface: '#19261F', surfaceRaised: '#223229', surfaceSoft: '#24352B',
  text: '#F2F5EF', text2: '#B2BEB5', text3: '#87968C', border: '#34453A',
  primary: '#42A77A', primaryPressed: '#55B78A', primaryTint: '#203B2D',
  positive: '#75D0A0', positiveTint: '#1D3C2C', negative: '#F0A064', negativeTint: '#432D20',
  warning: '#E7BD70', danger: '#F18A7E', onPrimary: '#FFFFFF', hero: '#0B5A3E', dark: true,
};
export const radius = { card: 18, hero: 22, field: 14, button: 14, chip: 999 };
export const shadow = {
  shadowColor: '#172820', shadowOpacity: 0.07, shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 }, elevation: 2,
} as const;
