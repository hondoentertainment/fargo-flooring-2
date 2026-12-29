import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import { DEFAULT_DATA } from './lib/product';
import { LIBRARY_KEY } from './lib/storage';

const exporter = vi.hoisted(() => ({ renderNode: vi.fn() }));
vi.mock('./lib/export', async (original) => ({ ...(await original()), ...exporter }));

beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true));

const renderApp = () => render(<HelmetProvider><MemoryRouter><App /></MemoryRouter></HelmetProvider>);
const preview = () => within(screen.getByRole('region', { name: 'Preview' }));

it('updates the preview as you type and restores it after a reload', async () => {
  const user = userEvent.setup();
  const { unmount } = renderApp();
  await user.clear(screen.getByLabelText('Product Name'));
  await user.type(screen.getByLabelText('Product Name'), 'Slate Tile');
  expect(preview().getByRole('heading', { name: 'Slate Tile' })).toBeInTheDocument();
  unmount();
  renderApp();
  expect(screen.getByLabelText('Product Name')).toHaveValue('Slate Tile');
});

it('drops a specification when its field is cleared', async () => {
  const user = userEvent.setup();
  renderApp();
  expect(preview().getByText('Finish:')).toBeInTheDocument();
  await user.clear(screen.getByLabelText('Finish'));
  expect(preview().queryByText('Finish:')).not.toBeInTheDocument();
});

it('saves, switches between and deletes products', async () => {
  const user = userEvent.setup();
  renderApp();
  const library = within(screen.getByRole('region', { name: 'Saved products' }));
  await user.click(library.getByRole('button', { name: 'Save product' }));
  await user.clear(screen.getByLabelText('Price'));
  await user.type(screen.getByLabelText('Price'), '$9');
  await user.click(library.getByRole('button', { name: 'Save as new' }));
  expect(library.getAllByRole('listitem')).toHaveLength(2);

  await user.click(library.getByRole('button', { name: /Natural Oak.*\$4\.99/ }));
  expect(screen.getByLabelText('Price')).toHaveValue('$4.99 / sq ft');

  await user.click(library.getAllByRole('button', { name: /^Delete/ })[0]);
  expect(library.getAllByRole('listitem')).toHaveLength(1);
});

it('asks before unsaved edits are replaced', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(screen.getByRole('button', { name: 'Save product' }));
  await user.type(screen.getByLabelText('Price'), '!');
  window.confirm.mockReturnValue(false);
  await user.click(screen.getByRole('button', { name: /^Natural Oak/ }));
  expect(screen.getByLabelText('Price')).toHaveValue('$4.99 / sq ft!');
});

it('warns about sample details before export', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(screen.getByRole('button', { name: /Export All/ }));
  expect(screen.getByText(/still the sample email/)).toBeInTheDocument();
});

it('offers AI drafts for copy but never for facts, and reports a failure', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ error: 'AI drafting is not set up yet.' }), { status: 503 }),
  );
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const user = userEvent.setup();
  renderApp();
  expect(screen.getAllByRole('button', { name: /with AI/ })).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: 'Draft product name with AI' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('AI drafting is not set up yet.');
  expect(screen.getByLabelText('Product Name')).toHaveValue('Natural Oak Engineered Hardwood');
});

it('drops an AI draft that arrives after another product was opened', async () => {
  let answer;
  vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  const user = userEvent.setup();
  renderApp();
  await user.click(screen.getByRole('button', { name: 'Save product' }));
  await user.click(screen.getByRole('button', { name: 'Draft product name with AI' }));
  await user.click(screen.getByRole('button', { name: /^Natural Oak/ }));
  answer(new Response(JSON.stringify({ text: 'Wrong Name' }), { status: 200 }));
  expect(await screen.findByText(/draft was dropped/)).toBeInTheDocument();
  expect(screen.getByLabelText('Product Name')).toHaveValue('Natural Oak Engineered Hardwood');
});

it('keeps products that another tab saved', async () => {
  const user = userEvent.setup();
  renderApp();
  const other = { id: 'other', product: { ...DEFAULT_DATA, productName: 'From Another Tab' } };
  localStorage.setItem(LIBRARY_KEY, JSON.stringify([other]));
  await user.click(screen.getByRole('button', { name: 'Save product' }));
  const library = within(screen.getByRole('region', { name: 'Saved products' }));
  expect(library.getAllByRole('listitem')).toHaveLength(2);
  expect(library.getByRole('button', { name: /^From Another Tab/ })).toBeInTheDocument();
});

it('keeps the review open when the export fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  exporter.renderNode.mockRejectedValue(new Error('no canvas'));
  const user = userEvent.setup();
  renderApp();
  await user.click(screen.getByRole('button', { name: /Export All/ }));
  await user.click(screen.getByRole('button', { name: /Confirm/, hidden: true }));
  expect((await screen.findByText(/export failed/)).closest('dialog')).not.toBeNull();
  expect(screen.getByText(/still the sample email/)).toBeInTheDocument();
});
