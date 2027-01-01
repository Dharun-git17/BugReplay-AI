import { test, expect } from '@playwright/test';

test('cart total follows quantity', async ({page}) => {
  const base = process.env.APP_URL || 'http://127.0.0.1:8000';
  await page.goto(base + '/cart.html' + (process.env.FIXED === '1' ? '?fixed=1' : ''));
  const plus = page.getByRole('button', {name: 'Increase quantity'});
  const total = page.getByTestId('total');
  for (let i = 1; i < 3; i++) await plus.click();
  await expect(total).toHaveText('$240');
});
