import tseslint from 'typescript-eslint';
export default [...tseslint.configs.recommended, { ignores: ['dist/**','site/**','node_modules/**','tests/browser/.generated/**'] }];
