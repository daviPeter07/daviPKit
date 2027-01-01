// The browser only talks to this origin: cookies just work, with no CORS. In
// production, the server that delivers the files has to do the same.
export default { '/api': { target: process.env.API_URL ?? 'http://localhost:3001' } };
