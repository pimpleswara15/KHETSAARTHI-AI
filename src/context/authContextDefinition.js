import { createContext } from 'react';

// The context object lives in its own module on purpose.
//
// Vite/React Fast Refresh re-evaluates the module that exports a component when
// that component file changes. If `createContext()` ran inside AuthContext.jsx,
// a hot update could create a second context object while already-mounted
// consumers (for example AppDataProvider) still read the first one. useAuth()
// would then see `null` and throw even though <AuthProvider> is mounted.
//
// Keeping the context in a module that exports no component makes it stable
// across provider edits, so the provider and every consumer always share the
// exact same context instance.
const AuthContext = createContext(null);

export default AuthContext;
