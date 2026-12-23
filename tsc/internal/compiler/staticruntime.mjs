// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error {
    constructor(message) {
        this.message = message;
    }
}
