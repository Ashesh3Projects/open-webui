import { expect, test, vi } from 'vitest';
import { writable } from 'svelte/store';

vi.mock('$lib/constants', () => ({ WEBUI_API_BASE_URL: 'https://chat.test/api/v1' }));
vi.mock('$lib/stores', () => ({ config: writable({ features: { enable_tool_servers: true } }) }));

import { openMachineOutputInline, resolveToolOutputMachine } from './toolOutputFileTarget';

test('Open never sends an output path to another machine or another chat pane', () => {
	expect(openMachineOutputInline('general', 'flybox', true)).toBe(true);
	expect(openMachineOutputInline('general', null, true)).toBe(true);
	expect(openMachineOutputInline('general', 'general', false)).toBe(true);
	expect(openMachineOutputInline('general', 'general', true)).toBe(false);
	expect(openMachineOutputInline('scoped', 'scoped', true, 'original-model')).toBe(true);
});

test('a saved output stays on its original machine after the active selection changes or clears', () => {
	for (const activeMachineId of [null, 'flybox', 'general']) {
		const context = { chatId: 'original-chat', activeMachineId };
		const target = resolveToolOutputMachine(
			{ machine_selector: 'general' },
			[{ id: 'general' }, { id: 'flybox' }],
			'user-token',
			context
		);
		expect(target?.selector).toBe('general');
		expect(target?.baseUrl).toBe('https://chat.test/api/v1/machines/general');
		expect(target?.context.chatId).toBe('original-chat');
	}
});

test('an output never falls back to another machine when its original machine is inaccessible', () => {
	expect(
		resolveToolOutputMachine({ machine_selector: 'removed' }, [{ id: 'general' }], 'user-token', {
			chatId: 'original-chat'
		})
	).toBeNull();
});

test('legacy selectors retain the output model scope and the original chat', () => {
	const target = resolveToolOutputMachine(
		{ terminal_selector: 'scoped', model_id: 'original-model' },
		[{ id: 'scoped', scope: 'model' }],
		'user-token',
		{ chatId: 'original-chat', modelId: 'other-model' }
	);
	expect(target?.context).toEqual({
		userId: null,
		chatId: 'original-chat',
		modelId: 'original-model'
	});
	expect(
		resolveToolOutputMachine(
			{ machine_selector: 'scoped' },
			[{ id: 'scoped', scope: 'model' }],
			'user-token',
			{ chatId: 'original-chat' }
		)
	).toBeNull();
});
