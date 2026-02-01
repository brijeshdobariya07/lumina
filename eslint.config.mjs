import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactPlugin from 'eslint-plugin-react'
import reactHooksPlugin from 'eslint-plugin-react-hooks'
import nextPlugin from '@next/eslint-plugin-next'

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      '@next/next': nextPlugin,
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // React rules
      ...reactPlugin.configs.recommended.rules,
      ...reactPlugin.configs['jsx-runtime'].rules,
      ...reactHooksPlugin.configs.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      // Allow React Three Fiber's custom JSX properties
      'react/no-unknown-property': [
        'error',
        {
          ignore: [
            // R3F Canvas props
            'args',
            'attach',
            'object',
            'dispose',
            // Geometry props
            'wireframe',
            'flatShading',
            // Material props
            'transparent',
            'opacity',
            'side',
            'depthTest',
            'depthWrite',
            // Mesh props
            'castShadow',
            'receiveShadow',
            'frustumCulled',
            'renderOrder',
            // Light props
            'intensity',
            'decay',
            'distance',
            'angle',
            'penumbra',
            // Camera props
            'fov',
            'near',
            'far',
            'position',
            'rotation',
            'scale',
            'lookAt',
            // Animation
            'morphTargetInfluences',
            'morphTargetDictionary',
          ],
        },
      ],

      // Next.js rules
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,

      // TypeScript rules
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],

      // General rules
      'prefer-const': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'public/**'],
  }
)
