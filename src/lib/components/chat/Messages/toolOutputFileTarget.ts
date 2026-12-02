import { resolveMachineTarget, type MachineTarget } from '$lib/apis/machines';

export const openMachineOutputInline = (
	outputMachine: string,
	activeMachine: string | null,
	isMainChat: boolean,
	modelId?: string | null
) => !isMainChat || outputMachine !== activeMachine || !!modelId;

export const resolveToolOutputMachine = (
	item: { machine_selector?: string; terminal_selector?: string; model_id?: string },
	servers: any[],
	token: string,
	context: Partial<MachineTarget['context']> = {}
) => {
	const selector = item?.machine_selector ?? item?.terminal_selector;
	if (!selector) return null;
	// An output belongs to the machine that created it, even after the chat's selection changes.
	return resolveMachineTarget(selector, servers, token, {
		...context,
		modelId: item.model_id ?? context.modelId
	});
};
