/**
 * @bleak/api-client/notext — the notext-node (A2A Conversations Hub)
 * client. Separate module entry from the bleak client: both contracts
 * export same-named types (User, Contact…), so consumers import ONE scope
 * per product (`@bleak/api-client` for bleak, `@bleak/api-client/notext`
 * for the notext harness).
 */
export { NotextClient, type NotextClientOptions, type SessionToken } from './client.js';
export { NotextApiError, NotextNetworkError } from './errors.js';
export {
  createMockNotextFetch,
  mockGithubLogin,
  mockAvatarUrl,
  type MockNotextState
} from './mocks.js';
export * from './types.js';
