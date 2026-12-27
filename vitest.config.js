import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    fileParallelism: false,
    sequence: {
      files: [
        'tests/auth.test.js',
        'tests/products.test.js',
        'tests/cart.test.js',
        'tests/orders.test.js',
        'tests/adminProducts.test.js',
        'tests/adminOrders.test.js',
        'tests/shipping.test.js',
        'tests/cartMerge.test.js',
        'tests/ecpayNotify.test.js',
        'tests/layout.test.js',
      ],
    },
    hookTimeout: 10000,
    include: ['tests/**/*.test.js'],
  },
});
