const chatFeatures = [
	'web_search',
	'image_generation',
	'code_interpreter',
	'video_generation'
] as const;

type ChatFeature = (typeof chatFeatures)[number];
type FeatureFlags = Record<ChatFeature, boolean>;
type DefaultsModel = {
	info?: {
		meta?: {
			capabilities?: Partial<FeatureFlags> | null;
			defaultFeatureIds?: string[];
		};
	};
};

export const getChatFeatureDefaults = ({
	newChat,
	features,
	user,
	models,
	webSearchAlways = false
}: {
	newChat: boolean;
	features?: Record<string, unknown>;
	user?: { role?: string; permissions?: { features?: Partial<FeatureFlags> } } | null;
	models: DefaultsModel[];
	webSearchAlways?: boolean;
}): { available: FeatureFlags; defaults: FeatureFlags } => {
	const available = {} as FeatureFlags;
	const defaults = {} as FeatureFlags;
	for (const feature of chatFeatures) {
		available[feature] = Boolean(
			models.length &&
			features?.[`enable_${feature}`] &&
			(user?.role === 'admin' || user?.permissions?.features?.[feature]) &&
			models.every((model) => model.info?.meta?.capabilities?.[feature] ?? true)
		);
		defaults[feature] =
			available[feature] &&
			((newChat && feature !== 'video_generation') ||
				(feature === 'web_search' && webSearchAlways) ||
				models.every((model) => model.info?.meta?.defaultFeatureIds?.includes(feature)));
	}
	return { available, defaults };
};

export const getFirstChatMachineId = (
	machines: { id?: string; scope?: string; enabled?: boolean }[] | null | undefined,
	{ enabled, temporary }: { enabled: boolean; temporary: boolean }
): string | null => {
	if (!enabled) return null;
	const available = (machines ?? []).filter(
		(machine) => machine.id && machine.enabled !== false && !(temporary && machine.scope === 'chat')
	);
	// The picker lists servers first, then paired devices, preserving each group's order.
	return (
		(available.find((machine) => !machine.id!.startsWith('tether:')) ?? available[0])?.id ?? null
	);
};

export const getEmbeddedChatInitialization = (
	draft?: {
		controls?: object;
		history?: { currentId?: string | null };
		submit?: boolean;
		machineId?: string | null;
		folderMachineId?: string;
	} | null
) => {
	const newChat = !draft?.history?.currentId;
	// Submitting a folder composer transfers a choice already made by the user.
	const preserveSelections = Boolean(draft?.controls && (draft.submit || !newChat));
	return {
		newChat,
		preserveSelections,
		machineId: preserveSelections ? (draft?.machineId ?? null) : draft?.folderMachineId
	};
};

export const loadInitialChatMachines = async <T>({
	get,
	load,
	set,
	isCurrent
}: {
	get: () => T[] | null;
	load: () => Promise<T[]>;
	set: (machines: T[]) => void;
	isCurrent: () => boolean;
}): Promise<T[] | undefined> => {
	if (!isCurrent()) return;
	const current = get();
	if (current !== null) return current;
	const fetched = await load();
	if (!isCurrent()) return;
	// The layout may have finished its own refresh while this request was pending.
	const available = get() ?? fetched;
	if (get() === null) set(available);
	return available;
};
