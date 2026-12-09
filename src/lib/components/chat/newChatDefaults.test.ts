import { describe, expect, test } from 'vitest';
import {
	getChatFeatureDefaults,
	getEmbeddedChatInitialization,
	getFirstChatMachineId,
	loadInitialChatMachines
} from './newChatDefaults';

const features = {
	enable_web_search: true,
	enable_image_generation: true,
	enable_code_interpreter: true,
	enable_video_generation: true
};
const user = {
	role: 'user',
	permissions: {
		features: {
			web_search: true,
			image_generation: true,
			code_interpreter: true,
			video_generation: true
		}
	}
};
const models = [{ info: { meta: { defaultFeatureIds: [] } } }];

describe('getChatFeatureDefaults', () => {
	test('starts each fresh chat with search, images, and Python even without model defaults', () => {
		const options = { features, user, models, newChat: true };
		const expected = {
			web_search: true,
			image_generation: true,
			code_interpreter: true,
			video_generation: false
		};
		expect(getChatFeatureDefaults(options).defaults).toEqual(expected);
	});

	test('keeps saved chats on their existing model defaults', () => {
		expect(getChatFeatureDefaults({ features, user, models, newChat: false }).defaults).toEqual({
			web_search: false,
			image_generation: false,
			code_interpreter: false,
			video_generation: false
		});
		expect(
			getChatFeatureDefaults({
				features,
				user,
				newChat: false,
				models: [{ info: { meta: { defaultFeatureIds: ['web_search', 'video_generation'] } } }]
			}).defaults
		).toMatchObject({ web_search: true, video_generation: true, code_interpreter: false });
	});

	test('respects disabled services, user permissions, and every selected model capability', () => {
		const result = getChatFeatureDefaults({
			newChat: true,
			features: { ...features, enable_image_generation: false },
			user: {
				...user,
				permissions: { features: { ...user.permissions.features, web_search: false } }
			},
			models: [...models, { info: { meta: { capabilities: { code_interpreter: false } } } }]
		});
		expect(result.available).toMatchObject({
			web_search: false,
			image_generation: false,
			code_interpreter: false
		});
		expect(result.defaults).toMatchObject({
			web_search: false,
			image_generation: false,
			code_interpreter: false
		});
	});

	test('admins can use enabled features without individual grants, but need a selected model', () => {
		expect(
			getChatFeatureDefaults({ features, user: { role: 'admin' }, models, newChat: true }).defaults
		).toMatchObject({ web_search: true, image_generation: true, code_interpreter: true });
		expect(
			Object.values(
				getChatFeatureDefaults({ features, user: { role: 'admin' }, models: [], newChat: true })
					.defaults
			)
		).toEqual([false, false, false, false]);
	});

	test('treats the legacy always-search preference as a selectable default', () => {
		expect(
			getChatFeatureDefaults({ features, user, models, newChat: false, webSearchAlways: true })
				.defaults.web_search
		).toBe(true);
		expect(
			getChatFeatureDefaults({
				features: { ...features, enable_web_search: false },
				user,
				models,
				newChat: false,
				webSearchAlways: true
			}).defaults.web_search
		).toBe(false);
	});
});

describe('getFirstChatMachineId', () => {
	test('uses the top server in the picker before paired devices, preserving server order', () => {
		expect(
			getFirstChatMachineId([{ id: 'tether:device' }, { id: 'general' }, { id: 'another' }], {
				enabled: true,
				temporary: false
			})
		).toBe('general');
	});

	test('skips unavailable entries and saved-chat machines in temporary chats', () => {
		const machines = [
			{ id: '' },
			{ id: 'disabled', enabled: false },
			{ id: 'per-chat', scope: 'chat' },
			{ id: 'general' }
		];
		expect(getFirstChatMachineId(machines, { enabled: true, temporary: true })).toBe('general');
		expect(getFirstChatMachineId(machines, { enabled: true, temporary: false })).toBe('per-chat');
	});

	test('handles no machines, disabled integrations, and a device-only list', () => {
		expect(getFirstChatMachineId(null, { enabled: true, temporary: false })).toBeNull();
		expect(getFirstChatMachineId([], { enabled: true, temporary: false })).toBeNull();
		expect(
			getFirstChatMachineId([{ id: 'general' }], { enabled: false, temporary: false })
		).toBeNull();
		expect(
			getFirstChatMachineId([{ id: 'tether:device' }], { enabled: true, temporary: false })
		).toBe('tether:device');
	});
});

describe('getEmbeddedChatInitialization', () => {
	test('preserves explicit opt-outs and an unselected machine when submitting the folder composer', () => {
		expect(
			getEmbeddedChatInitialization({
				controls: { webSearchEnabled: false, codeInterpreterEnabled: false },
				history: { currentId: null },
				submit: true,
				machineId: null
			})
		).toEqual({ newChat: true, preserveSelections: true, machineId: null });
	});

	test('resets tools in a fresh folder tab while keeping the folder machine', () => {
		expect(
			getEmbeddedChatInitialization({
				controls: { webSearchEnabled: false },
				history: { currentId: null },
				machineId: 'old-pick',
				folderMachineId: 'folder-machine'
			})
		).toEqual({ newChat: true, preserveSelections: false, machineId: 'folder-machine' });
		expect(getEmbeddedChatInitialization()).toEqual({
			newChat: true,
			preserveSelections: false,
			machineId: undefined
		});
	});

	test('keeps the original controls and machine when forking a conversation', () => {
		expect(
			getEmbeddedChatInitialization({
				controls: { imageGenerationEnabled: false },
				history: { currentId: 'message' },
				machineId: 'chosen'
			})
		).toEqual({ newChat: false, preserveSelections: true, machineId: 'chosen' });
	});
});

describe('loadInitialChatMachines', () => {
	test('publishes the fetched catalog before selecting a default or validating a model machine', async () => {
		let catalog: { id: string }[] | null = null;
		const result = await loadInitialChatMachines({
			get: () => catalog,
			load: async () => [{ id: 'first' }, { id: 'model-machine' }],
			set: (value) => {
				catalog = value;
			},
			isCurrent: () => true
		});
		expect(catalog).toEqual([{ id: 'first' }, { id: 'model-machine' }]);
		expect(result).toBe(catalog);
	});

	test('uses a catalog that arrives from the layout during the request', async () => {
		let catalog: { id: string }[] | null = null;
		let finish!: (value: { id: string }[]) => void;
		const response = new Promise<{ id: string }[]>((resolve) => {
			finish = resolve;
		});
		const pending = loadInitialChatMachines({
			get: () => catalog,
			load: () => response,
			set: (value) => {
				catalog = value;
			},
			isCurrent: () => true
		});
		catalog = [{ id: 'fresh-layout-machine' }];
		finish([{ id: 'stale-result' }]);
		expect(await pending).toBe(catalog);
		expect(catalog).toEqual([{ id: 'fresh-layout-machine' }]);
	});

	test('discards a pending response after navigation or account changes', async () => {
		let catalog: { id: string }[] | null = null;
		let current = true;
		const pending = loadInitialChatMachines({
			get: () => catalog,
			load: async () => {
				current = false;
				return [{ id: 'old-account-machine' }];
			},
			set: (value) => {
				catalog = value;
			},
			isCurrent: () => current
		});
		expect(await pending).toBeUndefined();
		expect(catalog).toBeNull();
	});
});
