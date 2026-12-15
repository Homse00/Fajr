import React from 'react';
// react-native-web exponerar en funktion för att skapa vanliga HTML-element.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { unstable_createElement: createElement } = require('react-native-web') as {
  unstable_createElement: (type: string, props: Record<string, unknown>) => React.ReactElement;
};

/** Webbläsarens egen tidsväljare (<input type="time">), 24-timmarsformat. */
export function WebTimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return createElement('input', {
    type: 'time',
    value,
    step: 60,
    onChange: (e: { target: { value: string } }) => e.target.value && onChange(e.target.value),
    style: {
      fontSize: 40,
      padding: 12,
      borderRadius: 14,
      border: '1px solid rgba(232,197,138,0.3)',
      background: 'rgba(255,255,255,0.06)',
      color: '#EEEAF6',
      colorScheme: 'dark',
      textAlign: 'center',
      fontFamily: 'inherit',
    },
  });
}
