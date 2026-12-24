//// [tests/cases/static/staticProgramMiddleware.ts] ////

//// [staticProgramMiddleware.ts]
// Functions as values: a web application without the web. Each middleware wraps a handler.

interface Request {
    path: string;
    user?: string;
}
interface Response {
    status: bigint;
    body: string;
}
type Handler = (request: Request) => Response;
type Middleware = (next: Handler) => Handler;

const authenticated: Middleware = next => request => request.user === undefined ? { status: 401, body: "Who are you?" } : next(request);
const logged: Middleware = next => request => {
    const response = next(request);
    console.log(`${request.path}: ${response.status}`);
    return response;
};

const routes: { [path: string]: Handler; } = {
    "/": _ => ({ status: 200, body: "Welcome" }),
    "/me": authenticated(({ user }) => ({ status: 200, body: `You are ${user ?? "nobody"}` })),
};
const app = logged(request => {
    const route = routes[request.path];
    return route === undefined ? { status: 404, body: "Not found" } : route(request);
});

for (const request of [{ path: "/" }, { path: "/me" }, { path: "/me", user: "Ann" }, { path: "/constructor" }]) {
    console.log(app(request).body);
}


//// [staticProgramMiddleware.js]
// Functions as values: a web application without the web. Each middleware wraps a handler.
const authenticated = next => request => request.user === undefined ? { status: 401n, body: "Who are you?" } : next(request);
const logged = next => request => {
    const response = next(request);
    console.log(`${request.path}: ${response.status}`);
    return response;
};
const routes = {
    "/": _ => ({ status: 200n, body: "Welcome" }),
    "/me": authenticated(({ user }) => ({ status: 200n, body: `You are ${user ?? "nobody"}` })),
};
const app = logged(request => {
    const route = __get_1(routes, request.path);
    return route === undefined ? { status: 404n, body: "Not found" } : route(request);
});
for (const request of [{ path: "/" }, { path: "/me" }, { path: "/me", user: "Ann" }, { path: "/constructor" }]) {
    console.log(app(request).body);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};
