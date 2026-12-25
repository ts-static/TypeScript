package checker

// A call can pass any number of arguments to a rest parameter, also none. So when a function converts to a type with a rest
// parameter, a parameter of its own that takes its value from there can be missing, and has to accept `undefined`:
// `(...r: string[]) => string` takes `(x?: string) => …`, but not `(x: string) => …`.

// getTypeOfArgumentFor returns the type of the value that a parameter of a function gets if the function is called with the
// arguments of another signature, or nil if it never gets one.
func (c *Checker) getTypeOfArgumentFor(function *Signature, called *Signature, pos int) *Type {
	t := c.tryGetTypeAtPosition(called, pos)
	if t == nil || !c.static || !c.isRestPosition(called, pos) || c.isRestPosition(function, pos) {
		return t
	}
	return c.getOptionalType(t, false /*isProperty*/)
}

// isRestPosition reports whether the parameter at a position stands for any number of arguments.
func (c *Checker) isRestPosition(signature *Signature, pos int) bool {
	if !signatureHasRestParameter(signature) {
		return false
	}
	index := pos - (len(signature.parameters) - 1)
	return index >= 0 && someType(c.getTypeOfSymbol(signature.parameters[len(signature.parameters)-1]), func(t *Type) bool {
		return !isTupleType(t) || index >= t.TargetTupleType().fixedLength && t.TargetTupleType().combinedFlags&ElementFlagsVariable != 0
	})
}
