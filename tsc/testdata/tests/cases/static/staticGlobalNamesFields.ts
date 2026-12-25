// @target: es2020
// @useDefineForClassFields: true

// Older versions of JavaScript need `Object` to define the fields of a class.
const Object = "Object";
class Point {
    y: double;
    constructor(public x: double) {
        this.y = x * 2;
    }
}
const { x, y } = new Point(1.5);
console.log(Object, x, y);
