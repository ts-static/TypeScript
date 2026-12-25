package compiler

import (
	_ "embed"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/outputpaths"
	"github.com/microsoft/TypeScript/tsc/internal/tspath"
)

// The JavaScript of the ts-static library, for everything that JavaScript doesn't have itself. It is written next to the
// output if a file needs it. It is always an ES module, which files that are emitted as CommonJS can load as well.
//
//go:embed staticruntime.mjs
var staticRuntime string

const staticRuntimeFileName = "ts-static-runtime.mjs"

type staticRuntimeHost interface {
	Options() *core.CompilerOptions
	CommonSourceDirectory() tspath.RootedDirectoryPath
}

func getStaticRuntimePath(host staticRuntimeHost) tspath.RootedFilePath {
	directory := host.Options().OutDir
	if directory == "" {
		directory = host.CommonSourceDirectory()
	}
	return directory.ResolveFile(staticRuntimeFileName)
}

// useStaticRuntime returns the module specifier with which the emitted file imports the runtime.
func (e *emitter) useStaticRuntime() string {
	e.usesStaticRuntime = true
	return e.getSpecifierOfOutput(getStaticRuntimePath(e.host))
}

// getModuleSpecifier returns the module specifier with which the emitted file imports another one.
func (e *emitter) getModuleSpecifier(file *ast.SourceFile) string {
	return e.getSpecifierOfOutput(outputpaths.GetOutputPathsFor(file, e.host.Options(), e.host, outputpaths.ForceEmitPaths{Js: true}).JsFilePath())
}

func (e *emitter) getSpecifierOfOutput(path tspath.RootedFilePath) string {
	return tspath.EnsurePathIsNonModuleName(tspath.GetRelativePathFromDirectory(
		e.paths.JsFilePath().Directory().AsString(),
		path.AsString(),
		e.host.CaseSensitivity(),
	))
}

func (e *emitter) emitStaticRuntime(path tspath.RootedFilePath) *EmitResult {
	if !e.forceEmit && e.host.IsEmitBlocked(path) {
		return &EmitResult{EmitSkipped: true}
	}
	if diagnostic := e.writeStaticFile(path, staticRuntime); diagnostic != nil {
		return &EmitResult{Diagnostics: []*ast.Diagnostic{diagnostic}}
	}
	return &EmitResult{EmittedFiles: []tspath.RootedFilePath{path}}
}

func (e *emitter) writeStaticFile(path tspath.RootedFilePath, text string) *ast.Diagnostic {
	text = strings.ReplaceAll(text, "\n", e.host.Options().NewLine.GetNewLineCharacter())
	if err := e.writeText(path, text, &WriteFileData{}); err != nil {
		return ast.NewCompilerDiagnostic(diagnostics.Could_not_write_file_0_Colon_1, path, err.Error())
	}
	return nil
}
