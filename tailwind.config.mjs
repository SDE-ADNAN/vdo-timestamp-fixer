/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	darkMode: 'class',
	theme: {
		extend: {
			fontFamily: {
				sans: ['Geist', 'Arial', 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'],
				primary: ['Geist', 'Arial', 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'],
				mono: ['Geist Mono', 'Menlo', 'monospace'],
			},
			fontSize: {
				xs: '13px',
				sm: '13.33px',
				base: ['14px', { lineHeight: '24px' }],
				md: '14px',
				lg: '16px',
				// Defined headers to avoid "one-off" exceptions
				h1: ['40px', { lineHeight: '48px', fontWeight: '700' }],
				h2: ['24px', { lineHeight: '32px', fontWeight: '600' }],
				h3: ['16px', { lineHeight: '24px', fontWeight: '500' }],
			},
			colors: {
				surface: {
					base: 'var(--surface-base)',
					muted: 'var(--surface-muted)',
					accent: '#111111',
				},
				text: {
					primary: 'var(--text-primary)',
					secondary: 'var(--text-secondary)',
					tertiary: '#ffffff',
				},
				border: {
					default: 'var(--border-default)',
				},
			},
			spacing: {
				// Semantic spacing tokens
				'ds-1': '1px',
				'ds-2': '2px',
				'ds-3': '4px',
				'ds-4': '6px',
				'ds-5': '8px',
				'ds-6': '10px',
				'ds-7': '12px',
				'ds-8': '16px',
			},
			borderRadius: {
				xs: '4px',
				sm: '6px',
				md: '40px',
				lg: '100px',
				xl: '9999px',
			},
			boxShadow: {
				1: 'rgb(46, 46, 46) 0px 0px 0px 1px',
				2: 'rgb(0, 0, 0) 0px 0px 0px 2px, oklch(0.717 0.1648 250.794) 0px 0px 0px 4px',
			},
			transitionDuration: {
				instant: '150ms',
				fast: '200ms',
			},
		},
	},
	plugins: [],
}
