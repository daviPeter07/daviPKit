// The browser only talks to this origin, so the session cookie just works. In
// production, the server that delivers the files has to do the same.
export default { '/api': { target: process.env.API_URL ?? 'http://localhost:3001' } };
