import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import boundaries from 'eslint-plugin-boundaries';
import checkFile from 'eslint-plugin-check-file';
import importX from 'eslint-plugin-import-x';
import tseslint from 'typescript-eslint';

const tsFiles = ['**/*.{ts,tsx}'];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'dist/**',
    'next-env.d.ts',
  ]),
  {
    files: tsFiles,
    extends: [
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      boundaries,
      'check-file': checkFile,
      'import-x': importX,
    },
    settings: {
      'import-x/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'providers', pattern: 'src/providers' },
        { type: 'views', pattern: 'src/views' },
        { type: 'components', pattern: 'src/components' },
        { type: 'hooks', pattern: 'src/hooks' },
        { type: 'context', pattern: 'src/context' },
        { type: 'store', pattern: 'src/store' },
        { type: 'services', pattern: 'src/services' },
        { type: 'lib', pattern: 'src/lib' },
        { type: 'utils', pattern: 'src/utils' },
        { type: 'types', pattern: 'src/types' },
      ],
    },
    rules: {
      // Type safety: disallow any and unsafe operations
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-confusing-void-expression': [
        'error',
        { ignoreArrowShorthand: true },
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],

      // Disallow explicit `unknown` unless strictly necessary at runtime boundaries
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSUnknownKeyword',
          message:
            'Avoid `unknown` unless strictly required at a runtime trust boundary (use concrete interfaces or src/utils/errors.ts).',
        },
      ],

      // Strict unidirectional folder architecture
      'boundaries/no-unknown-files': 'error',
      'boundaries/no-unknown-dependencies': 'off',
      'boundaries/no-ignored-dependencies': 'off',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'app',
                      'providers',
                      'views',
                      'components',
                      'context',
                      'store',
                      'types',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'providers' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'providers',
                      'store',
                      'context',
                      'hooks',
                      'utils',
                      'types',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'views' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'components',
                      'hooks',
                      'context',
                      'store',
                      'services',
                      'lib',
                      'utils',
                      'types',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'components' } },
              allow: {
                to: {
                  element: {
                    type: ['components', 'hooks', 'utils', 'types'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'hooks' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'hooks',
                      'context',
                      'store',
                      'services',
                      'lib',
                      'utils',
                      'types',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'context' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'context',
                      'store',
                      'services',
                      'lib',
                      'utils',
                      'types',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'store' } },
              allow: {
                to: {
                  element: {
                    type: ['store', 'services', 'lib', 'utils', 'types'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'services' } },
              allow: {
                to: {
                  element: { type: ['services', 'lib', 'utils', 'types'] },
                },
              },
            },
            {
              from: { element: { type: 'lib' } },
              allow: {
                to: { element: { type: ['lib', 'utils', 'types'] } },
              },
            },
            {
              from: { element: { type: 'utils' } },
              allow: {
                to: { element: { type: ['utils', 'types'] } },
              },
            },
            {
              from: { element: { type: 'types' } },
              allow: {
                to: { element: { type: ['types'] } },
              },
            },
          ],
        },
      ],

      // Strict file and folder naming conventions
      'check-file/folder-naming-convention': [
        'error',
        {
          'src/app/**/': 'NEXT_JS_APP_ROUTER_CASE',
          'src/!(app)/**/': 'KEBAB_CASE',
        },
      ],
      'check-file/filename-naming-convention': [
        'error',
        {
          'src/types/**/*.ts': 'CAMEL_CASE',
          'src/utils/**/*.ts': 'CAMEL_CASE',
          'src/lib/**/*.ts': 'CAMEL_CASE',
          'src/services/**/*.ts': 'CAMEL_CASE',
          'src/store/**/*.ts': 'CAMEL_CASE',
          'src/hooks/**/*.ts': 'CAMEL_CASE',
          'src/context/**/*.tsx': 'PASCAL_CASE',
          'src/providers/**/*.tsx': 'PASCAL_CASE',
          'src/components/**/*.tsx': 'PASCAL_CASE',
          'src/views/**/*.tsx': 'PASCAL_CASE',
          'src/app/**/*.{ts,tsx}': 'KEBAB_CASE',
        },
        { ignoreMiddleExtensions: true },
      ],

      // Import hygiene & cycle prevention
      'import-x/no-cycle': 'error',
      'import-x/no-self-import': 'error',
      'import-x/no-useless-path-segments': 'error',
      'import-x/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            ['parent', 'sibling'],
            'index',
          ],
          'newlines-between': 'always',
        },
      ],
    },
  },
  // Allow `unknown` ONLY in runtime-boundary parsing & error-narrowing modules
  {
    files: ['src/services/api.ts', 'src/utils/errors.ts'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  {
    files: ['tests/**/*.test.ts'],
    rules: {
      'boundaries/no-unknown-files': 'off',
    },
  },
]);
