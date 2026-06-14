/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--c-bg)',
        surface: 'var(--c-surface)',
        surface2: 'var(--c-surface-2)',
        surface3: 'var(--c-surface-3)',
        sidebar: 'var(--c-sidebar)',
        fg: 'var(--c-fg)',
        muted: 'var(--c-muted)',
        subtle: 'var(--c-subtle)',
        border: 'var(--c-border)',
        'border-strong': 'var(--c-border-strong)',
        primary: 'var(--c-primary)',
        'primary-weak': 'var(--c-primary-weak)',
        'on-tint': 'var(--c-on-tint)',
        success: 'var(--c-success)',
        'success-weak': 'var(--c-success-weak)',
        warning: 'var(--c-warning)',
        'warning-weak': 'var(--c-warning-weak)',
        danger: 'var(--c-danger)',
        'danger-weak': 'var(--c-danger-weak)',
        info: 'var(--c-info)',
        'info-weak': 'var(--c-info-weak)',
      },
    },
  },
  plugins: [],
};
