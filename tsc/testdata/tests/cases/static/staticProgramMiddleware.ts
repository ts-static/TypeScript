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
