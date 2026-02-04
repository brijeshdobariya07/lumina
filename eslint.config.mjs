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
            'shadows',
            'frameloop',
            'dpr',
            'gl',
            // Object3D props
            'name',
            'position',
            'rotation',
            'scale',
            // Geometry props
            'wireframe',
            'flatShading',
            // Material props
            'transparent',
            'opacity',
            'side',
            'depthTest',
            'depthWrite',
            'color',
            'groundColor',
            'envMapIntensity',
            'roughness',
            'metalness',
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
            // Shadow props
            'shadow-mapSize-width',
            'shadow-mapSize-height',
            'shadow-camera-near',
            'shadow-camera-far',
            'shadow-camera-left',
            'shadow-camera-right',
            'shadow-camera-top',
            'shadow-camera-bottom',
            'shadow-bias',
            // Camera props
            'fov',
            'near',
            'far',
            'lookAt',
            // Animation
            'morphTargetInfluences',
            'morphTargetDictionary',
            // Drei Grid props
            'cellSize',
            'cellThickness',
            'cellColor',
            'sectionSize',
            'sectionThickness',
            'sectionColor',
            'fadeDistance',
            'fadeStrength',
            'infiniteGrid',
            // Drei GizmoHelper props
            'alignment',
            'margin',
            'axisColors',
            'labelColor',
            // Drei Environment props
            'preset',
            'environmentIntensity',
            'backgroundBlurriness',
            // Canvas additional props
            'flat',
            'linear',
            // Object3D userData
            'userData',
            // Instanced mesh props
            'count',
            'instanceMatrix',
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
