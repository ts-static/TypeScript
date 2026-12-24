// The playground's introduction shows this program.

const page = (path: string) => match(path,
    ([user, post]: `/users/${string}/posts/${bigint}`) => `${user}: post ${post}, next is ${post + 1}`,
    ([user]: `/users/${string}`) => `all posts of ${user}`,
    other => `no page: ${other}`);

console.log(page("/users/ada/posts/7"));
console.log(page("/users/ada"));
console.log(page("/about"));
