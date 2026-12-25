package compiler

import (
	"fmt"
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/outputpaths"
	"github.com/microsoft/TypeScript/tsc/internal/transformers/tstransforms"
	"github.com/microsoft/TypeScript/tsc/internal/tspath"
)

// Each class of a ts-static program extends a hidden class, and a test for the class is `instanceof` with the hidden one. For
// `email.ts`, the hidden classes are in `email.classes.mjs`. This file imports only the runtime. So a file that tests for a class
// doesn't have to import the file that declares it, which could close a circle of files that crashes when the program starts.

const staticClassesExtension = ".classes.mjs"

// getStaticClasses returns the names of the classes of a file that extend a hidden class.
func getStaticClasses(file *ast.SourceFile) []string {
	if file.IsDeclarationFile {
		return nil
	}
	var names []string
	for _, statement := range file.Statements.Nodes {
		// A name that is declared twice is an error.
		if tstransforms.HasHiddenBase(statement) && !slices.Contains(names, statement.Name().Text()) {
			names = append(names, statement.Name().Text())
		}
	}
	return names
}

// getStaticClassesPath returns the path of the hidden classes of the file that is emitted to a path.
func getStaticClassesPath(jsFilePath tspath.RootedFilePath) tspath.RootedFilePath {
	return jsFilePath.ChangeExtension(staticClassesExtension)
}

// getStaticClassesSpecifier returns the module specifier with which the emitted file imports the hidden classes of a file.
func (e *emitter) getStaticClassesSpecifier(file *ast.SourceFile) string {
	paths := outputpaths.GetOutputPathsFor(file, e.host.Options(), e.host, outputpaths.ForceEmitPaths{Js: true})
	return e.getSpecifierOfOutput(getStaticClassesPath(paths.JsFilePath()))
}

// emitStaticClasses writes the hidden classes of a file.
func (e *emitter) emitStaticClasses(names []string, path tspath.RootedFilePath) {
	if !e.forceEmit && e.host.IsEmitBlocked(path) {
		e.emitResult.EmitSkipped = true
		return
	}
	base := "__Class"
	for slices.Contains(names, base) {
		base = "_" + base
	}
	declarations := core.Map(names, func(name string) string {
		return fmt.Sprintf("export class %s extends %s {}\n", name, base)
	})
	text := fmt.Sprintf("import { Class as %s } from \"%s\";\n%s", base, e.useStaticRuntime(), strings.Join(declarations, ""))
	if diagnostic := e.writeStaticFile(path, text); diagnostic != nil {
		e.emitterDiagnostics.Add(diagnostic)
		return
	}
	e.emitResult.EmittedFiles = append(e.emitResult.EmittedFiles, path)
}
