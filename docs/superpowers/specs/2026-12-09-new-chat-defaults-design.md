# New chat defaults

Every fresh chat starts with Web Search, Image Generation, and Code Interpreter enabled when the global settings, user permissions, and selected models allow them. The user can turn each off for that chat; starting another chat enables them again. Video generation keeps its existing defaults.

Fresh chats select the first machine shown in the picker instead of the previous browser selection. Explicit folder/model machine configurations remain authoritative. Temporary chats skip machines scoped to a saved chat. An empty machine list leaves the selection empty. Existing chats and transferred/forked conversations retain their recorded selections.

Python remains available and visible alongside a selected machine. These are separate execution environments, with existing upload and output routing retained.

## Approach

Apply the defaults once through the existing chat initialization and model-default reconciliation. Keep permission checks and manual selection tracking. A reactive force-on rule would undo user choices; changing model records would not reliably reset each new chat.

## Delivery

Test feature availability, machine picker order, reset behavior and manual opt-out. Build the frontend, push the verified change to the fork's main branch, and update Horizon in place without production backups or retained rollback containers.
