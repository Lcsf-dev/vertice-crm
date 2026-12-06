import configuracaoJavaScript from '@eslint/js';
import configuracaoTypeScript from 'typescript-eslint';

export default configuracaoTypeScript.config(
  {
    ignores: ['dist/**', '.wrangler/**', '.tanstack/**'],
  },
  configuracaoJavaScript.configs.recommended,
  ...configuracaoTypeScript.configs.recommended,
);
