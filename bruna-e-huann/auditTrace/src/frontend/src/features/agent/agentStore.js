import { useIdentityStore } from '@/shared/stores/identityStore'
import { createAgentStore } from './storeFactory.js'

const useAgentStore = createAgentStore({ identityStore: useIdentityStore })

export { useAgentStore }
